import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Mascot } from '../components/Brand'
import { getMilestone, IceBurst, inText, metres, ShareButton, SoundToggle, Stars } from '../components/climb/ClimbBits'
import { ClimbGame, QuizRun, useFocusMode } from '../components/climb/ClimbGame'
import { stageTitle } from '../components/climb/ClimbHome'
import { PeakArt } from '../components/climb/ClimbScene'
import { Icon } from '../components/Icon'
import { SpeakButton } from '../components/study/ReviewSession'
import { KeepProgress } from '../components/study/StudyBits'
import { BackLink, Bubble, Button, ErrorNote, PageHeader, PageLoading, StateNote } from '../components/ui'
import { loadCamp } from '../content/vocabulary'
import { useNow } from '../hooks/useNow'
import { useStudy } from '../hooks/useStudy'
import { fillBook } from '../study/book'
import { pickChoices } from '../study/cards'
import { CAMP_COUNT, getCampOf, getCamps, getClimb, getMountain, getStage, isStageOpen, MOUNTAINS, SUMMIT } from '../study/climb'
import { buildClimbSteps, buildTest, estimate, PLACEMENT, TEST_PASS, TEST_SIZE } from '../study/climbSession'
import { toDay } from '../study/dates'
import { getStreak } from '../study/progress'
import { finishStage, getStudy, passMountain, recordRace, recordWords, savePlacement, saveWords, wordKey } from '../study/store'
import { playSound } from '../utils/sound'
import { canListen } from '../utils/speech'
import { shuffleItems } from '../utils/wordDeck'

const HOME = '/tu-vung'
const MAX_CAMPS = 4

function useClimb() {
  const { words, progress } = useStudy()
  return useMemo(() => getClimb(words, progress.climb), [words, progress.climb])
}

/** Tải dữ liệu, có nút thử lại. */
function useLoad(load, key) {
  const [state, setState] = useState({ key: null, data: null, error: false })
  const [attempt, setAttempt] = useState(0)
  const loadRef = useRef(load)
  useEffect(() => { loadRef.current = load })
  useEffect(() => {
    let active = true
    loadRef.current()
      .then((data) => { if (active) setState({ key, data, error: false }) })
      .catch(() => { if (active) setState({ key, data: null, error: true }) })
    return () => { active = false }
  }, [attempt, key])
  const ready = state.key === key
  return { data: ready ? state.data : null, error: ready && state.error, retry: () => { setState({ key: null, data: null, error: false }); setAttempt(attempt + 1) } }
}

const LoadError = ({ retry }) => <div className="shell py-10"><ErrorNote message="Mạng hơi yếu nên chưa tải được từ. Phần em đã học vẫn còn nguyên." onRetry={retry} /></div>

/** Lấy từ của vài trại ngẫu nhiên trong núi, đủ để ra đề mà không phải tải cả núi. */
async function loadSample(mountainId, count) {
  const camps = shuffleItems(getCamps(mountainId)).slice(0, MAX_CAMPS)
  const pool = (await Promise.all(camps.map((camp) => loadCamp(camp.id)))).flat()
  return { pool, cards: shuffleItems(pool).slice(0, count) }
}

/* ── Một ngọn núi ── */

const SWAY = [0, 3.4, 5, 3.4, 0, -3.4, -5, -3.4]

function StageNode({ stage, state, open, current, index }) {
  const label = `Màn ${stage.no}, ${stageTitle(stage)}${state.done ? `, ${state.stars} sao` : open ? '' : ', còn khóa'}`
  const look = current
    ? 'bg-ice-gold text-ice-navy animate-next-stage'
    : state.done
      ? state.due ? 'bg-[#cfe2ff] text-ice-navy shadow-[0_0.3rem_0_#9fbdf0]' : 'bg-ice-navy text-white shadow-[0_0.3rem_0_var(--color-ice-ink)]'
      : open ? 'bg-white text-ice-navy shadow-[inset_0_0_0_0.15rem_var(--color-ice-line),0_0.3rem_0_var(--color-ice-line)]' : 'bg-ice-sky text-ice-muted'
  return (
    <li className="flex items-center" style={{ paddingLeft: `calc(50% - 8.5rem + ${SWAY[index % SWAY.length] * 0.5}rem)` }}>
      <Link aria-label={label} className="group flex min-w-0 items-center gap-4 rounded-2xl py-1 pr-3" to={`/tu-vung/man/${stage.id}`}>
        <span className={`relative grid size-[4.25rem] shrink-0 place-items-center rounded-full text-2xl font-extrabold tabular-nums transition-transform group-hover:-translate-y-0.5 ${look}`}>
          {open ? stage.no : <Icon name="lock" size="1.5rem" />}
          {state.done && state.due > 0 && <span className="absolute -right-1 -top-1 grid size-7 place-items-center rounded-full bg-white text-ice-blue shadow-sm"><Icon name="refresh" size="1rem" strokeWidth={2.6} /></span>}
        </span>
        <span className="min-w-0 max-w-48">
          <span className={`line-clamp-2 font-bold leading-snug ${open ? 'text-ice-navy' : 'text-ice-muted'}`}>{stageTitle(stage)}</span>
          {state.done
            ? <span className="mt-0.5 flex items-center gap-2"><Stars count={state.stars} />{state.due > 0 && <span className="text-sm font-semibold text-ice-blue">{state.due} từ sắp quên</span>}</span>
            : <span className="text-sm text-ice-muted">{current ? 'Học tiếp ở đây' : state.learned ? `${state.learned}/${stage.words.length} từ` : `${stage.words.length} từ`}</span>}
        </span>
      </Link>
    </li>
  )
}

function Camp({ camp, climb, open: startOpen }) {
  const [open, setOpen] = useState(startOpen)
  const states = camp.stages.map((stage) => climb.states.get(stage.id))
  const done = states.filter((state) => state.done).length
  const due = states.reduce((sum, state) => sum + state.due, 0)
  return (
    <section className="panel overflow-hidden">
      <h2>
        <button aria-expanded={open} className="flex min-h-16 w-full items-center gap-4 px-5 py-3 text-left hover:bg-ice-gold-50 sm:px-7" onClick={() => setOpen(!open)} type="button">
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-bold text-ice-navy">Trại {camp.no}</span>
            <span className="text-ice-muted">Màn {camp.stages[0].no} đến {camp.stages.at(-1).no}{done > 0 && `, xong ${done}/${camp.stages.length}`}{due > 0 && `, ${due} từ sắp quên`}</span>
          </span>
          {done === camp.stages.length && <Bubble on="right" size="2rem"><Icon name="check" size="1rem" strokeWidth={3.2} /></Bubble>}
          <Icon className={`text-ice-muted transition-transform ${open ? 'rotate-180' : ''}`} name="chevronDown" />
        </button>
      </h2>
      {open && (
        <ol className="grid gap-4 border-t border-ice-line px-2 py-6">
          {camp.stages.map((stage, index) => (
            <StageNode current={climb.next?.id === stage.id} index={index} key={stage.id} open={isStageOpen(stage, climb)} stage={stage} state={climb.states.get(stage.id)} />
          ))}
        </ol>
      )}
    </section>
  )
}

export function MountainPage() {
  const { mountainId } = useParams()
  const climb = useClimb()
  const mountain = climb.mountains.find((item) => item.id === Number(mountainId))
  if (!mountain) return <Navigate replace to={HOME} />
  const camps = getCamps(mountain.id)
  const here = climb.next?.mountain === mountain.id ? climb.next.camp : camps[0].id
  const share = mountain.metres / mountain.size
  const canClimb = climb.mountains.slice(0, mountain.id - 1).every((item) => item.skipped || item.cleared)
  return (
    <div className="shell pb-16">
      <div className="pt-4 sm:pt-6"><BackLink to={HOME}>Bản đồ leo núi</BackLink></div>
      <div className="mt-3 grid items-start gap-5 *:min-w-0 lg:grid-cols-[22rem_1fr] lg:gap-8">
        <aside className="panel p-6 lg:sticky lg:top-24">
          <PeakArt className="mx-auto w-full max-w-56" mountain={mountain} share={share} tight />
          <h1 className="display-3 mt-3">{mountain.name}</h1>
          <p className="text-ice-muted">{mountain.place}, cao {metres(mountain.top)}</p>
          <p className="mt-3 leading-relaxed">{mountain.text}</p>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-ice-mist p-3"><dt className="text-sm text-ice-muted">Từ đã học</dt><dd className="text-xl font-extrabold tabular-nums text-ice-navy">{mountain.learned}/{mountain.size}</dd></div>
            <div className="rounded-2xl bg-ice-mist p-3"><dt className="text-sm text-ice-muted">Sao</dt><dd className="text-xl font-extrabold tabular-nums text-ice-navy">{mountain.stars}/{mountain.stages.length * 3}</dd></div>
          </dl>
          {climb.next?.mountain === mountain.id && <Button className="mt-4 w-full" size="lg" to={`/tu-vung/man/${climb.next.id}`}>Học màn {climb.next.no} <Icon name="arrowRight" /></Button>}
          {mountain.flag ? (
            <p className="mt-4 flex items-center gap-3 rounded-2xl bg-ice-gold-100 p-4 font-semibold text-ice-navy"><Icon name="flag" size="1.5rem" /> Em đã cắm cờ ở đây.</p>
          ) : canClimb ? (
            <div className="mt-4 rounded-2xl bg-ice-gold-100 p-4">
              <p className="font-bold text-ice-navy">{mountain.cleared ? 'Học hết rồi, lên đỉnh thôi!' : 'Biết nhiều từ ở đây rồi?'}</p>
              <p className="mt-1 leading-snug">{TEST_SIZE} câu, đúng {TEST_PASS} câu là {mountain.cleared ? 'được cắm cờ' : 'vượt cấp, khỏi học lại từ đầu'}.</p>
              <Button className="mt-3 w-full" to={`/tu-vung/len-dinh/${mountain.id}`} variant={mountain.cleared ? 'gold' : 'navy'}><Icon name="flag" /> {mountain.cleared ? 'Thi lên đỉnh' : 'Thi vượt cấp'}</Button>
            </div>
          ) : (
            <p className="mt-4 rounded-2xl bg-ice-mist p-4 leading-snug">Qua {inText(getMountain(mountain.id - 1).name)} trước rồi tới đây. Muốn nhanh thì <Link className="link" to="/tu-vung/do-do-cao">đo độ cao</Link>.</p>
          )}
        </aside>
        <div className="grid gap-4">
          {camps.map((camp) => <Camp camp={camp} climb={climb} key={camp.id} open={camp.id === here} />)}
        </div>
      </div>
    </div>
  )
}

/* ── Một màn ── */

/** Mức nhớ của từng từ trong màn. */
function WordList({ cards, words, missed = [] }) {
  return (
    <ul className="grid gap-px overflow-hidden rounded-2xl bg-ice-line shadow-panel">
      {cards.map((card) => {
        const item = words[wordKey(card.word)]
        const stage = item && !item.del ? item.s ?? 0 : 0
        return (
          <li className="flex items-center gap-3 bg-white py-2.5 pl-2 pr-4" key={card.id}>
            <SpeakButton className="shadow-none!" size="size-11" word={card.word} />
            <p className="min-w-0 flex-1 break-words leading-snug"><strong className="text-lg text-ice-navy" lang="en">{card.word}</strong> <span className="text-sm text-ice-muted">{card.phonetic}</span><br />{card.meaning}</p>
            {missed.includes(card.id)
              ? <span className="shrink-0 rounded-lg bg-ice-wrong-soft px-2 py-1 text-sm font-semibold text-ice-wrong">Mai gặp lại</span>
              : item?.n > 0 && <span aria-label={`Mức nhớ ${stage} trên 6`} className="flex shrink-0 gap-0.5" role="img">{Array.from({ length: 6 }, (_, index) => <span className={`h-4 w-1.5 rounded-full ${index < stage ? 'bg-ice-gold' : 'bg-ice-line'}`} key={index} />)}</span>}
          </li>
        )
      })}
    </ul>
  )
}

/** Con số chạy lên, cho thấy mình vừa cao thêm bao nhiêu. */
function CountUp({ from, to }) {
  const [value, setValue] = useState(from)
  useEffect(() => {
    if (from === to) return undefined
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(time) {
      const share = Math.min(1, Math.max(0, time - start) / 900)
      setValue(from + (to - from) * (1 - (1 - share) ** 3))
      if (share < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [from, to])
  return <>{metres(value)}</>
}

function StageResult({ stage, result, cards, climb, onAgain }) {
  const { words, progress } = useStudy()
  const missed = result.results.filter(([, right]) => !right).map(([card]) => card.id)
  const right = cards.length - missed.length
  const streak = getStreak(progress.days)
  const milestone = getMilestone(result.streak, streak.streak)
  const mountain = climb.mountains[stage.mountain - 1]
  const toSummit = mountain.cleared && !mountain.flag
  return (
    <div className="mx-auto max-w-3xl pb-16 pt-6">
      <section className="panel animate-rise relative px-6 py-8 text-center sm:py-10">
        <IceBurst />
        <Mascot className="mx-auto h-32 w-auto" eager pose="anmung" sizes="14rem" />
        <h1 className="mt-4 text-2xl font-extrabold">{result.again ? `Ôn xong màn ${stage.no}` : `Xong màn ${stage.no}!`}</h1>
        <p className="display-2 mt-1 tabular-nums text-ice-navy"><CountUp from={result.altitude} to={climb.altitude} /></p>
        {climb.altitude > result.altitude && <p className="font-bold text-ice-right">Cao thêm {metres(climb.altitude - result.altitude)}</p>}
        <dl className="mx-auto mt-6 grid max-w-lg grid-cols-3 gap-2 sm:gap-3">
          {[['Nhớ ngay lần đầu', `${right}/${cards.length}`], ['Đúng liền mạch', result.best], ['Chuỗi ngày', streak.streak]].map(([label, value]) => (
            <div className="rounded-2xl bg-ice-mist px-2 py-3" key={label}><dd className="text-2xl font-extrabold tabular-nums text-ice-navy">{value}</dd><dt className="text-sm leading-snug text-ice-muted">{label}</dt></div>
          ))}
        </dl>
        {milestone && <p className="mx-auto mt-4 max-w-md rounded-2xl bg-ice-gold-100 px-4 py-3 font-semibold text-ice-navy">{milestone} ngày học liền! {streak.coats > 0 && `Em đang có ${streak.coats} áo ấm giữ chuỗi.`}</p>}
        <p className="mx-auto mt-5 max-w-md leading-relaxed">
          {climb.states.get(stage.id).stars < 2 ? 'Mai quay lại ôn, còn nhớ thì màn này lên hai sao.' : 'Còn nhớ tốt. Lần ôn tới ICE hẹn xa hơn.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {toSummit
            ? <Button size="lg" to={`/tu-vung/len-dinh/${mountain.id}`}><Icon name="flag" /> Lên đỉnh {mountain.name.replace(/^(Núi|Đỉnh) /, '')}</Button>
            : climb.next && climb.next.id !== stage.id && <Button size="lg" to={`/tu-vung/man/${climb.next.id}`}>Màn tiếp theo <Icon name="arrowRight" /></Button>}
          <Button className="sm:min-h-15" to={HOME} variant="white">Về bản đồ</Button>
        </div>
      </section>
      <div className="mt-5"><KeepProgress title={`Giữ ${metres(climb.altitude)} em đã leo`} /></div>
      <h2 className="mt-8 text-xl font-bold">Từ trong màn này</h2>
      <div className="mt-3"><WordList cards={cards} missed={missed} words={words} /></div>
      <button className="link mt-4 min-h-11" onClick={onAgain} type="button">Chơi lại màn này</button>
    </div>
  )
}

function StageIntro({ stage, state, cards, words, onStart }) {
  return (
    <div className="mx-auto max-w-3xl pb-16">
      <div className="pt-4 sm:pt-6"><BackLink to={`/tu-vung/nui/${stage.mountain}`}>{getMountain(stage.mountain).name}</BackLink></div>
      <section className="panel mt-3 flex flex-wrap items-center gap-x-8 gap-y-5 p-6 sm:p-8">
        <div className="min-w-60 flex-1">
          <p className="font-semibold text-ice-muted">Màn {stage.no}</p>
          <h1 className="display-3">{stageTitle(stage)}</h1>
          <p className="mt-2 leading-relaxed">{state.done ? (state.due ? `${state.due} từ sắp quên. Ôn lại để giữ sao.` : 'Em đã học màn này. Chơi lại lúc nào cũng được.') : `${cards.length} từ, khoảng 5 phút. Đoán nghĩa trong câu trước, rồi nhớ lại nhiều kiểu.`}</p>
          {state.done && <Stars className="mt-2" count={state.stars} size="1.5rem" />}
        </div>
        <Button className="w-full sm:w-auto" onClick={onStart} size="lg">{state.done ? 'Ôn màn này' : 'Bắt đầu'} <Icon name="arrowRight" /></Button>
      </section>
      <h2 className="mt-8 text-xl font-bold">{state.done ? 'Từ trong màn' : 'Sắp gặp các từ này'}</h2>
      <div className="mt-3">{state.done
        ? <WordList cards={cards} words={words} />
        : <ul className="flex flex-wrap gap-2">{cards.map((card) => <li className="rounded-xl bg-white px-3.5 py-2 font-semibold text-ice-navy shadow-panel" key={card.id} lang="en">{card.word}</li>)}</ul>}
      </div>
    </div>
  )
}

function Stage({ stage }) {
  const climb = useClimb()
  const { words, progress } = useStudy()
  const { data: pool, error, retry } = useLoad(() => loadCamp(stage.camp), stage.camp)
  const [run, setRun] = useState(null)
  const [result, setResult] = useState(null)
  const cards = useMemo(() => pool && stage.words.map((word) => pool.find((item) => item.word === word)).filter(Boolean), [pool, stage])

  if (error) return <LoadError retry={retry} />
  if (!cards) return <PageLoading />

  const state = climb.states.get(stage.id)
  if (!isStageOpen(stage, climb) && !run && !result) {
    return (
      <div className="shell py-10">
        <StateNote
          action={<>{climb.next && <Button to={`/tu-vung/man/${climb.next.id}`}>Tới màn đang học</Button>}<Button to="/tu-vung/do-do-cao" variant="white">Đo độ cao để vượt cấp</Button></>}
          heading="h1" pose="chitay" title={`Màn ${stage.no} còn khóa`}
        >
          Học xong các màn phía trước là tới. Biết sẵn nhiều từ rồi thì đo độ cao để vào thẳng chỗ vừa sức.
        </StateNote>
      </div>
    )
  }

  function start() {
    setResult(null)
    setRun({ id: Date.now(), steps: buildClimbSteps(cards, pool, { listening: canListen() }) })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  function finish({ results, best }) {
    setResult({ results, best, again: state.done, altitude: climb.altitude, streak: getStreak(progress.days).streak })
    finishStage(results, { again: state.done })
    playSound('done')
    setRun(null)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return (
    <div className="shell">
      {run
        ? <ClimbGame cards={cards} key={run.id} onExit={() => setRun(null)} onFinish={finish} steps={run.steps} />
        : result
          ? <StageResult cards={cards} climb={climb} onAgain={start} result={result} stage={stage} />
          : <StageIntro cards={cards} onStart={start} stage={stage} state={state} words={words} />}
    </div>
  )
}

export function StagePage() {
  const { stageId } = useParams()
  const stage = getStage(stageId)
  return stage ? <Stage key={stage.id} stage={stage} /> : <Navigate replace to={HOME} />
}

/* ── Thi lên đỉnh ── */

function Summit({ mountain, skip }) {
  const navigate = useNavigate()
  const [attempt, setAttempt] = useState(0)
  const { data, error, retry } = useLoad(() => loadSample(mountain.id, TEST_SIZE), `${mountain.id}:${attempt}`)
  const steps = useMemo(() => data && buildTest(data.cards, data.pool, TEST_SIZE), [data])
  const [answers, setAnswers] = useState(null)
  const [started, setStarted] = useState(false)
  // Giữ cách gọi lúc bắt đầu, vì qua bài xong thì trạng thái của núi đổi.
  const [skipping] = useState(skip)

  if (error) return <LoadError retry={retry} />
  if (!steps) return <PageLoading />
  const back = `/tu-vung/nui/${mountain.id}`

  if (!started) {
    return (
      <div className="shell py-6">
        <BackLink to={back}>{mountain.name}</BackLink>
        <section className="panel mx-auto mt-3 max-w-2xl px-6 py-9 text-center">
          <PeakArt className="mx-auto w-full max-w-56" mountain={mountain} share={mountain.metres / mountain.size} tight />
          <h1 className="display-3 mt-4">{skipping ? 'Thi vượt cấp' : 'Thi lên đỉnh'}: {inText(mountain.name)}</h1>
          <p className="mx-auto mt-3 max-w-md text-lg leading-relaxed">{TEST_SIZE} câu rút ngẫu nhiên từ {mountain.size} từ của núi này. Đúng từ {TEST_PASS} câu là {skipping ? 'qua núi, khỏi học lại từ đầu' : 'cắm cờ'}. Chưa qua thì thi lại bao nhiêu lần cũng được.</p>
          <Button className="mt-6" onClick={() => { setStarted(true); window.scrollTo({ top: 0, behavior: 'instant' }) }} size="lg">Bắt đầu thi</Button>
        </section>
      </div>
    )
  }

  function done(list) {
    const missed = list.filter((answer) => !answer.right).map((answer) => answer.card)
    if (list.length - missed.length >= TEST_PASS) {
      passMountain(mountain.id, { skip: skipping })
      // Từ còn sai thì vào sổ để ôn, dù đã qua núi.
      const { words } = getStudy()
      recordWords(missed.filter((card) => words[wordKey(card.word)]?.n > 0).map((card) => [card, false]))
      saveWords(missed)
      playSound('done')
    }
    setAnswers(list)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  if (!answers) return <div className="shell"><QuizRun key={attempt} label={`${skipping ? 'Vượt cấp' : 'Lên đỉnh'} ${inText(mountain.name)}`} onDone={done} onExit={() => navigate(back)} steps={steps} /></div>

  const right = answers.filter((answer) => answer.right).length
  const passed = right >= TEST_PASS
  const missed = answers.filter((answer) => !answer.right).map((answer) => answer.card)
  const following = getMountain(mountain.id + 1)
  return (
    <div className="shell mx-auto max-w-3xl pb-16 pt-6">
      <section className="panel animate-rise relative px-6 py-9 text-center">
        {passed && <IceBurst />}
        {passed ? <PeakArt className="mx-auto w-full max-w-64" mountain={{ ...mountain, flag: 1 }} share={1} tight /> : <Mascot className="mx-auto h-32 w-auto" eager pose="suynghi" sizes="12rem" />}
        <h1 className="display-3 mt-4">{passed ? `Em đã lên đỉnh ${mountain.name.replace(/^(Núi|Đỉnh) /, '')}!` : `Đúng ${right}/${answers.length}, thiếu ${TEST_PASS - right} câu nữa`}</h1>
        <p className="mx-auto mt-2 max-w-md text-lg leading-relaxed">
          {passed ? `Đúng ${right}/${answers.length} câu, cao ${metres(mountain.top)}.${missed.length ? ` ${missed.length} từ còn sai đã vào sổ để ôn.` : ''}` : skipping ? 'Học theo màn sẽ chắc hơn. Từ nào biết rồi thì đi qua rất nhanh.' : 'Ôn lại mấy từ dưới đây rồi thi lại nhé.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {passed
            ? <>{following && <Button size="lg" to={`/tu-vung/nui/${following.id}`}>Tới {inText(following.name)} <Icon name="arrowRight" /></Button>}<ShareButton className="sm:min-h-15" path={HOME} text={`Mình vừa lên đỉnh ${mountain.name.replace(/^(Núi|Đỉnh) /, '')}: ${mountain.top.toLocaleString('vi-VN')} trên ${SUMMIT.toLocaleString('vi-VN')} từ thi THPT. Leo chung không?`}>Khoe với bạn</ShareButton></>
            : <><Button onClick={() => { setAnswers(null); setAttempt(attempt + 1) }} size="lg">Thi lại</Button><Button className="sm:min-h-15" to={back} variant="white">Học theo màn</Button></>}
        </div>
      </section>
      {missed.length > 0 && <><h2 className="mt-8 text-xl font-bold">Từ em còn sai</h2><div className="mt-3"><WordList cards={missed} words={{}} /></div></>}
    </div>
  )
}

export function SummitPage() {
  const { mountainId } = useParams()
  const climb = useClimb()
  const mountain = climb.mountains.find((item) => item.id === Number(mountainId))
  const open = mountain && climb.mountains.slice(0, mountain.id - 1).every((item) => item.skipped || item.cleared)
  if (!open) return <Navigate replace to={mountain ? `/tu-vung/nui/${mountain.id}` : HOME} />
  return <Summit key={mountain.id} mountain={mountain} skip={!mountain.cleared} />
}

/* ── Đo độ cao ── */

const loadRound = async (index) => {
  const parts = await Promise.all(PLACEMENT[index].from.map(([id, count]) => loadSample(id, count)))
  return parts.flatMap(({ cards, pool }) => buildTest(cards, pool, cards.length))
}

export function PlacementPage() {
  const navigate = useNavigate()
  const [round, setRound] = useState(-1)
  const [steps, setSteps] = useState(null)
  const [error, setError] = useState(false)
  const [result, setResult] = useState(null)
  const rounds = useRef([])
  const upcoming = useRef(null)

  async function open(index) {
    setSteps(null)
    setError(false)
    setRound(index)
    try {
      const list = await (upcoming.current ?? loadRound(index))
      // Tải sẵn vòng sau trong lúc em đang làm vòng này.
      upcoming.current = PLACEMENT[index + 1] ? loadRound(index + 1).catch(() => null) : null
      setSteps(list ?? await loadRound(index))
    } catch {
      upcoming.current = null
      setError(true)
    }
  }

  function done(answers) {
    rounds.current = [...rounds.current, answers]
    const passed = answers.filter((answer) => answer.right).length >= PLACEMENT[round].need
    if (passed && PLACEMENT[round + 1]) {
      open(round + 1)
      return
    }
    const measured = estimate(rounds.current, MOUNTAINS)
    savePlacement(measured.ids, measured.passed)
    saveWords(rounds.current.slice(0, -1).flat().filter((answer) => !answer.right).map((answer) => answer.card))
    setResult(measured)
    setRound(-1)
    playSound('done')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  if (error) return <LoadError retry={() => open(round)} />
  if (round >= 0) {
    if (!steps) return <PageLoading />
    return <div className="shell"><QuizRun key={round} label={`Đo độ cao, chặng ${round + 1}`} onDone={done} onExit={() => navigate(HOME)} steps={steps} /></div>
  }
  if (result) {
    const exact = result.low === result.high
    const next = MOUNTAINS.find((mountain) => !result.ids.includes(mountain.id))
    const text = exact ? metres(result.low) : `${result.low.toLocaleString('vi-VN')} đến ${metres(result.high)}`
    return (
      <div className="shell mx-auto max-w-2xl pb-16 pt-6">
        <section className="panel animate-rise relative px-6 py-9 text-center">
          <IceBurst />
          <Mascot className="mx-auto h-36 w-auto" eager pose="anmung" sizes="15rem" />
          <p className="mt-4 text-lg font-semibold">Ước lượng em đang ở độ cao</p>
          <h1 className="display-2">{text}</h1>
          <p className="mx-auto mt-3 max-w-md text-lg leading-relaxed">Tức là em biết khoảng chừng đó trong {SUMMIT.toLocaleString('vi-VN')} từ hay gặp của đề thi. {next ? (result.ids.length ? `Em được vượt thẳng tới chân ${inText(next.name)}.` : 'Mình bắt đầu từ núi đầu tiên, vài màn là qua.') : 'Em biết gần hết rồi, chỉ cần ôn để giữ.'}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button size="lg" to={next ? `/tu-vung/nui/${next.id}` : '/on-tap'}>{next ? 'Bắt đầu leo' : 'Vào ôn tập'} <Icon name="arrowRight" /></Button>
            <ShareButton className="sm:min-h-15" path="/tu-vung/do-do-cao" text={`Vốn từ thi THPT của mình ước lượng ở độ cao ${text} trên đường lên Fansipan. Cậu ở đâu?`}>Đố bạn đo thử</ShareButton>
          </div>
          <p className="mt-5 text-sm text-ice-muted">Mỗi núi chỉ hỏi vài từ nên con số là ước lượng, không phải điểm thi.</p>
        </section>
      </div>
    )
  }
  return (
    <div className="shell pb-16 pt-4 sm:pt-6">
      <BackLink to={HOME}>Bản đồ leo núi</BackLink>
      <section className="panel mx-auto mt-3 max-w-2xl px-6 py-9 text-center">
        <Mascot className="mx-auto h-36 w-auto" eager pose="suynghi" sizes="12rem" />
        <h1 className="display-2 mt-4">Em đang ở độ cao nào?</h1>
        <p className="mx-auto mt-3 max-w-md text-lg leading-relaxed">Bài bắt đầu từ từ dễ, qua được thì lên từ khó hơn, tới chỗ vừa sức thì dừng. Khoảng 2 đến 5 phút. Từ nào không biết cứ bấm “Em chưa biết”, đoán mò sẽ bị xếp cao quá sức.</p>
        <Button className="mt-6" onClick={() => open(0)} size="lg">Bắt đầu đo</Button>
      </section>
    </div>
  )
}

/* ── Đua 60 giây ── */

const RACE_TIME = 60
const WRONG_PAUSE = 900
const MIN_KNOWN = 24

const toRaceSteps = (cards, pool) => shuffleItems(cards).map((card) => {
  const choices = pickChoices(card, pool, 'meaning').filter((item) => item.id !== card.id).slice(0, 2)
  return { card, choices: shuffleItems([card, ...choices]) }
})

function Race({ steps: list, onDone, onExit }) {
  const [steps, setSteps] = useState(list)
  const [index, setIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [left, setLeft] = useState(RACE_TIME)
  const [picked, setPicked] = useState(null)
  const log = useRef([])
  const finished = useRef(false)
  const onDoneRef = useRef(onDone)
  useEffect(() => { onDoneRef.current = onDone })
  useFocusMode()
  const step = steps[index]

  useEffect(() => {
    const end = performance.now() + RACE_TIME * 1000
    const timer = setInterval(() => {
      const rest = Math.max(0, (end - performance.now()) / 1000)
      setLeft(rest)
      if (rest === 0 && !finished.current) {
        finished.current = true
        clearInterval(timer)
        onDoneRef.current(log.current)
      }
    }, 100)
    return () => clearInterval(timer)
  }, [])

  const wait = useRef(0)
  useEffect(() => () => clearTimeout(wait.current), [])

  function next() {
    setPicked(null)
    if (index + 1 < steps.length) setIndex(index + 1)
    else {
      setSteps(shuffleItems(steps))
      setIndex(0)
    }
  }
  function pick(id) {
    if (picked || finished.current) return
    const right = id === step.card.id
    log.current.push([step.card, right])
    setPicked(id)
    setStreak(right ? streak + 1 : 0)
    if (right) setScore(score + 1)
    playSound(right ? 'right' : 'wrong', streak)
    wait.current = setTimeout(next, right ? 160 : WRONG_PAUSE)
  }

  useEffect(() => {
    const onKeyDown = (event) => { if (/^[1-3]$/.test(event.key) && step.choices[Number(event.key) - 1]) pick(step.choices[Number(event.key) - 1].id) }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <div className="mx-auto max-w-xl pb-10 pt-4 max-lg:min-h-[calc(100dvh-4rem)] sm:pt-7">
      <div className="flex items-center gap-3">
        <button aria-label="Dừng lại" className="-ml-2 grid size-11 place-items-center rounded-full text-ice-muted hover:bg-ice-sky hover:text-ice-navy" onClick={onExit} type="button"><Icon name="close" size="1.5rem" /></button>
        <p className="flex-1 text-2xl font-extrabold tabular-nums text-ice-navy">{score} <span className="text-base font-semibold text-ice-muted">từ</span></p>
        {streak >= 3 && <p className="animate-pop inline-flex items-center font-extrabold text-ice-gold-700" key={streak}><Icon name="flame" /> {streak}</p>}
        <p className={`min-w-14 text-right text-2xl font-extrabold tabular-nums ${left <= 10 ? 'text-ice-wrong' : 'text-ice-navy'}`} role="timer">{Math.ceil(left)}s</p>
        <SoundToggle className="-mr-2" />
      </div>
      <div className="mt-2 h-3 overflow-hidden rounded-full bg-ice-line/70"><div className={`h-full rounded-full ${left <= 10 ? 'bg-ice-wrong-bright' : 'bg-ice-gold'}`} style={{ width: `${(left / RACE_TIME) * 100}%` }} /></div>
      <div className="sheet mt-5 px-5 py-8 text-center sm:px-8">
        <p className="break-words text-[clamp(2rem,1.6rem+2vw,3.2rem)] font-extrabold leading-tight tracking-tight" lang="en">{step.card.word}</p>
        <div className="mt-6 grid gap-3">
          {step.choices.map((choice) => {
            const right = choice.id === step.card.id
            return (
              <button
                className={`min-h-16 rounded-2xl px-4 py-3 text-lg font-semibold leading-snug text-ice-navy ${picked && right ? 'bg-ice-right-soft' : picked === choice.id ? 'animate-shake bg-ice-wrong-soft' : 'bg-white shadow-[inset_0_0_0_0.1rem_var(--color-ice-line),0_0.2rem_0_var(--color-ice-line)] hover:bg-ice-gold-50'}`}
                key={`${index}:${choice.id}`}
                onClick={() => pick(choice.id)}
                type="button"
              >
                {choice.meaning}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function RacePage() {
  const now = useNow()
  const [params] = useSearchParams()
  const { words, progress } = useStudy()
  const best = progress.climb?.best ?? 0
  const rival = Math.min(99, Math.max(0, Math.floor(Number(params.get('thach')) || 0)))
  const camp = Number(params.get('trai')) || 0
  const learned = useMemo(() => Object.entries(words).filter(([key, item]) => !item.del && item.n > 0 && getCampOf(key)), [words])
  const own = !rival && learned.length >= MIN_KNOWN
  const shareCamp = learned.length ? getCampOf(learned.reduce((latest, entry) => ((entry[1].add ?? 0) > (latest[1].add ?? 0) ? entry : latest))[0]) : 1
  const [run, setRun] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(false)

  async function start() {
    setError(false)
    try {
      let cards, pool
      if (own) {
        // Từ tới hạn ôn được hỏi trước, nên đua cũng là ôn.
        const today = toDay()
        const picked = [...shuffleItems(learned.filter(([, item]) => item.due <= today)), ...shuffleItems(learned.filter(([, item]) => item.due > today))].slice(0, 70)
        const book = await fillBook(words, picked)
        cards = Object.entries(book).map(([key, item]) => ({ id: key, word: item.w, meaning: item.m, pos: item.k ?? '', phonetic: item.p ?? '', topic: item.from ?? '' }))
        pool = cards
      } else {
        pool = await loadCamp(Number.isInteger(camp) && camp >= 1 && camp <= CAMP_COUNT ? camp : 1)
        cards = pool
      }
      setResult(null)
      setRun({ id: Date.now(), steps: toRaceSteps(cards, pool) })
      window.scrollTo({ top: 0, behavior: 'instant' })
    } catch { setError(true) }
  }

  function done(log) {
    const score = log.filter(([, right]) => right).length
    const today = toDay()
    // Nhớ ra từ đang tới hạn thì tính là một lần ôn. Bấm nhầm lúc vội thì không trừ.
    const seen = new Set()
    const reviewed = log.filter(([card, right]) => {
      const item = getStudy().words[wordKey(card.word)]
      if (!right || seen.has(card.id) || !(item?.n > 0) || item.due > today || (item.s ?? 0) > 2) return false
      seen.add(card.id)
      return true
    })
    recordWords(reviewed)
    const record = recordRace(score)
    setResult({ score, record: record && best > 0, missed: [...new Map(log.filter(([, right]) => !right).map(([card]) => [card.id, card])).values()], reviewed: reviewed.length })
    setRun(null)
    playSound('done')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  if (now === null) return <PageLoading />
  if (error) return <LoadError retry={start} />
  if (run) return <div className="shell"><Race key={run.id} onDone={done} onExit={() => setRun(null)} steps={run.steps} /></div>

  if (result) {
    const beat = rival > 0 && result.score > rival
    return (
      <div className="shell mx-auto max-w-2xl pb-16 pt-6">
        <section className="panel animate-rise relative px-6 py-9 text-center">
          {(result.record || beat) && <IceBurst />}
          <Mascot className="mx-auto h-32 w-auto" eager pose={rival && !beat ? 'suynghi' : 'anmung'} sizes="14rem" />
          <h1 className="display-2 mt-3">{result.score} từ</h1>
          <p className="mt-1 text-lg font-semibold">
            {rival ? (beat ? `Thắng rồi! Bạn em được ${rival}.` : result.score === rival ? `Hòa! Bạn em cũng ${rival}.` : `Bạn em được ${rival}. Thử lại xem?`) : result.record ? 'Kỷ lục mới của em!' : best > result.score ? `Kỷ lục của em là ${best} từ.` : 'Trong 60 giây.'}
          </p>
          {result.reviewed > 0 && <p className="mt-1 text-ice-muted">{result.reviewed} từ tới hạn cũng được tính là đã ôn.</p>}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button onClick={start} size="lg"><Icon name="refresh" /> Đua lại</Button>
            <ShareButton className="sm:min-h-15" path={`/tu-vung/dua?thach=${result.score}&trai=${rival ? camp || 1 : shareCamp}`} text={`60 giây mình nhớ ra ${result.score} từ thi THPT. Cậu được mấy?`}>Thách bạn</ShareButton>
            <Button className="sm:min-h-15" to={HOME} variant="white">Về bản đồ</Button>
          </div>
        </section>
        {result.missed.length > 0 && <><h2 className="mt-8 text-xl font-bold">Từ em vừa bấm sai</h2><div className="mt-3"><WordList cards={result.missed} words={{}} /></div></>}
      </div>
    )
  }
  return (
    <div className="shell pb-16">
      <PageHeader title={rival ? `Bạn em nhớ ra ${rival} từ. Em thì sao?` : 'Đua 60 giây'} description="Thấy từ, chọn nghĩa, càng nhanh càng tốt. Bấm sai thì mất gần một giây."><Link className="link self-start" to={HOME}>Bản đồ leo núi</Link></PageHeader>
      <section className="panel mx-auto max-w-2xl px-6 py-9 text-center">
        <p className="display-1 tabular-nums text-ice-navy">60s</p>
        <p className="mx-auto mt-2 max-w-md leading-relaxed">{own ? `Lấy từ ${learned.length} từ em đã học, từ sắp quên ra trước nên đua cũng là ôn.` : rival ? 'Em và bạn cùng làm một bộ từ.' : 'Lượt này dùng từ của núi đầu tiên. Học thêm vài màn thì đua bằng chính từ của em.'}</p>
        {best > 0 && <p className="mt-3 font-bold text-ice-navy">Kỷ lục của em: {best} từ</p>}
        <Button className="mt-6" onClick={start} size="lg">{rival ? 'Nhận lời thách' : 'Bắt đầu'}</Button>
      </section>
    </div>
  )
}
