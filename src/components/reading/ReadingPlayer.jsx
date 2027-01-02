import { useEffect, useRef, useState } from 'react'
import { getUnit } from '../../content/reading'
import { getCover } from '../../content/reading/stops'
import { useNow } from '../../hooks/useNow'
import { useQuietChat } from '../../hooks/useQuietChat'
import { useSaveWords } from '../../hooks/useSaveWords'
import { useStudy } from '../../hooks/useStudy'
import { useWordCard } from '../../hooks/useWordCard'
import { getJourney, getMinutes, getQuote, getStars, LEVELS, loadRun, saveRun, toPlain, TRAPS } from '../../study/reading'
import { SKILLS } from '../../study/skills'
import { track } from '../../services/analytics'
import { finishReading } from '../../study/store'
import { playSound } from '../../utils/sound'
import { canListen, speakLines, stopSpeaking } from '../../utils/speech'
import { ExplainMore } from '../chat/ExplainMore'
import { Stars, SoundToggle } from '../climb/ClimbBits'
import { GameBar, useChoiceKeys, useFocusMode } from '../climb/ClimbGame'
import { Icon } from '../Icon'
import { Choices } from '../study/ReviewSession'
import { BackLink, Button } from '../ui'
import { Line, ParagraphText, PassagePaper } from './Passage'
import { Cover, Credit } from './ReadingBits'
import { ReadingResult } from './ReadingResult'

const START = { stage: 'guess', guess: null, part: 0, gists: [], at: 0, answers: [], proof: null }
const PRAISE = ['Chính xác!', 'Đúng rồi!', 'Chuẩn luôn!', 'Mắt tinh đấy!']
const toOptions = (texts, right, lang) => texts.map((text, index) => ({ id: String(index), text, right: index === right, lang }))

/** Nút chính luôn nằm sát mép dưới trên điện thoại, ngón cái với tới được. */
function BottomBar({ children }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ice-line bg-white/95 px-5 pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-3 lg:static lg:mt-6 lg:border-0 lg:bg-transparent lg:p-0">
      <div className="mx-auto flex max-w-2xl gap-3 *:flex-1 lg:mx-0 lg:*:flex-none">{children}</div>
    </div>
  )
}

/* ───────────── 1. Đoán trước khi đọc ───────────── */

function GuessStage({ reading, run, saved, done, onGuess, onStart, onResume }) {
  const unit = getUnit(reading.unit)
  const level = LEVELS[reading.level]
  const guessed = run.guess !== null
  const guessRef = useRef(null)
  useQuietChat(guessRef)
  return (
    <div className="pb-16">
      <div className="pt-4 sm:pt-6"><BackLink to="/doc-hieu">Tất cả bài đọc</BackLink></div>
      <div className="mt-3 grid gap-6 lg:grid-cols-[1fr_1.05fr] lg:gap-10">
        <div className="relative -mx-5 sm:mx-0">
          <Cover className="aspect-[2/1] w-full sm:rounded-3xl sm:shadow-panel lg:aspect-[16/10]" eager id={reading.id} sizes="(min-width: 64rem) 34rem, 100vw" />
          <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-ice-ink/95 via-ice-ink/40 via-50% to-ice-ink/0 sm:rounded-3xl lg:hidden" />
        </div>
        <div className="flex flex-col">
          {/* Trên điện thoại tên bài nằm ngay trên ảnh, để câu đố lọt vào màn hình đầu. */}
          <div className="max-lg:relative max-lg:-mt-6 max-lg:mb-2 max-lg:flex max-lg:h-0 max-lg:flex-col max-lg:justify-end max-lg:pb-4 max-lg:[&_*]:text-white sm:max-lg:px-6">
            <p className="font-semibold text-ice-muted">Unit {unit.id}, {unit.title}</p>
            <h1 className="display-3 mt-1" lang="en">{reading.title}</h1>
          </div>
          <p className="flex flex-wrap lg:mt-2 flex-wrap items-center gap-x-3 font-semibold text-ice-navy">
            <span>{level.label}: {reading.words} từ, {reading.questions.length} câu, khoảng {getMinutes(reading)} phút</span>
            {done && <Stars count={done.s} />}
          </p>
          <p className="mt-3 leading-relaxed max-lg:order-last max-lg:mt-5">{reading.summary}</p>
          <section aria-labelledby="guess-title" className="mt-4 rounded-3xl bg-ice-gold-100 p-5 sm:p-6" ref={guessRef}>
            <h2 className="text-xl font-extrabold leading-snug" id="guess-title">{reading.hook.ask}</h2>
            <p className="mt-1 text-ice-muted">Đoán thử một cái. Đoán sai cũng giúp em nhớ bài lâu hơn.</p>
            <div className="mt-4 grid gap-2">
              {reading.hook.options.map((option, index) => (
                <button
                  aria-pressed={run.guess === index}
                  className={`flex min-h-13 items-center gap-3 rounded-2xl px-4 py-2.5 text-left font-semibold transition-colors ${run.guess === index ? 'bg-ice-navy text-white' : 'bg-white text-ice-navy hover:bg-ice-gold-200'}`}
                  key={option}
                  onClick={() => onGuess(index)}
                  type="button"
                >
                  <span className={`grid size-6 shrink-0 place-items-center rounded-full border-2 ${run.guess === index ? 'border-ice-gold bg-ice-gold text-ice-navy' : 'border-ice-line'}`}>{run.guess === index && <Icon name="check" size="0.9rem" strokeWidth={3.4} />}</span>
                  {option}
                </button>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
              {saved
                ? <><Button onClick={onResume} size="lg">Làm tiếp chỗ đang dở <Icon name="arrowRight" /></Button><button className="link min-h-11" onClick={onStart} type="button">Đọc lại từ đầu</button></>
                : <Button className="max-sm:w-full" onClick={onStart} size="lg">{guessed ? 'Đọc để biết đáp án' : 'Đọc bài này'} <Icon name="arrowRight" /></Button>}
            </div>
          </section>
        </div>
      </div>
      <details className="group mt-10 rounded-3xl bg-white p-5 shadow-panel sm:p-8">
        <summary className="flex min-h-11 list-none items-center justify-between gap-4 text-lg font-bold text-ice-navy [&::-webkit-details-marker]:hidden">Xem cả bài kèm bản dịch <Icon className="shrink-0 transition-transform group-open:rotate-180" name="chevronDown" size="1.4rem" /></summary>
        <div className="mt-4 grid gap-6">
          {reading.paragraphs.map((paragraph, index) => (
            <div className="grid gap-x-10 gap-y-2 lg:grid-cols-2" key={index}>
              <p className="font-paper text-[1.12rem] leading-[1.7] text-[#17171c]" lang="en">{paragraph.lines.map(([english]) => toPlain(english)).join(' ')}</p>
              <p className="leading-[1.75]">{paragraph.lines.map(([, vietnamese]) => vietnamese).join(' ')}</p>
            </div>
          ))}
        </div>
      </details>
      <p className="mt-5 text-sm leading-relaxed text-ice-muted">ICE viết lại bài này từ nguồn: {reading.sources.map(([name, url], index) => <span key={url}>{index > 0 && '; '}<a className="underline decoration-ice-line underline-offset-3 hover:text-ice-navy" href={url} rel="noreferrer" target="_blank">{name}</a></span>)}.</p>
      <Credit photo={getCover(reading.id)} />
    </div>
  )
}

/* ───────────── 2. Đọc từng đoạn, chốt ý từng đoạn ───────────── */

function StoryMap({ reading, count, className = '' }) {
  if (!count) return null
  return (
    <div className={`rounded-2xl bg-white/70 p-4 ${className}`}>
      <h3 className="font-bold text-ice-navy">Bản đồ bài</h3>
      <ol className="mt-2 grid gap-1.5">
        {reading.paragraphs.slice(0, count).map((paragraph, index) => <li className="flex gap-2 leading-snug" key={index}><span className="grid size-6 shrink-0 place-items-center rounded-full bg-ice-gold text-sm font-extrabold text-ice-navy">{index + 1}</span>{paragraph.gist[0]}</li>)}
      </ol>
    </div>
  )
}

function ReadStage({ reading, run, words, onGist, onNext }) {
  const { part } = run
  const paragraph = reading.paragraphs[part]
  const picked = run.gists[part]
  const answered = picked !== undefined
  const [translated, setTranslated] = useState(false)
  const [speaking, setSpeaking] = useState(-1)
  const endRef = useRef(null)
  useEffect(() => stopSpeaking, [])
  useEffect(() => { if (answered) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [answered])

  // Đảo chỗ hai lựa chọn theo từng đoạn, kẻo câu nào đáp án cũng nằm trên.
  const flip = (reading.words + part) % 2 === 1
  const order = flip ? [1, 0] : [0, 1]
  const options = order.map((index) => ({ id: String(index), text: paragraph.gist[index], right: index === 0 }))
  useChoiceKeys({ options, onPick: answered ? null : onGist, onNext: answered ? onNext : null })

  return (
    <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.25fr_1fr] lg:gap-8">
      <section aria-label={`Đoạn ${part + 1}`} className="sheet card-from-right px-5 py-5 sm:px-8 sm:py-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
          <p className="font-bold text-ice-blue">Đoạn {part + 1}/{reading.paragraphs.length}</p>
          <div className="flex items-center gap-1">
            {canListen() && (
              <button
                className="flex min-h-11 items-center gap-1.5 rounded-xl px-3 font-semibold text-ice-navy hover:bg-ice-sky"
                onClick={() => {
                  if (speaking >= 0) { stopSpeaking(); setSpeaking(-1) } else speakLines(paragraph.lines.map(([english]) => toPlain(english)), setSpeaking)
                }}
                type="button"
              >
                <Icon name={speaking >= 0 ? 'close' : 'sound'} /> {speaking >= 0 ? 'Dừng' : 'Nghe'}
              </button>
            )}
            <button aria-pressed={translated} className={`min-h-11 rounded-xl px-3 font-semibold ${translated ? 'bg-ice-navy text-white' : 'text-ice-navy hover:bg-ice-sky'}`} onClick={() => setTranslated(!translated)} type="button">Dịch</button>
          </div>
        </div>
        <ParagraphText index={part} onTap={words.onTap} paragraph={paragraph} speaking={speaking} translated={translated} />
        {part === 0 && <p className="mt-4 flex items-center gap-2 border-t border-ice-line pt-3 text-ice-muted"><Icon className="text-ice-gold-600" name="target" /> Chạm vào từ bất kỳ để xem nghĩa.</p>}
      </section>
      <div>
        <section aria-labelledby="gist-title" className="rounded-3xl bg-ice-sky p-5 sm:p-6">
          <h2 className="text-lg font-extrabold leading-snug" id="gist-title">Đoạn này nói gì?</h2>
          <div className="[&>div]:mt-3"><Choices onPick={onGist} options={options} picked={picked === undefined ? undefined : String(picked)} /></div>
          <p aria-live="polite" className={answered ? `animate-rise mt-3 font-semibold ${picked === 0 ? 'text-ice-right' : 'text-ice-wrong'}` : 'sr-only'} ref={endRef}>
            {answered && (picked === 0 ? 'Chuẩn. Ý này vào bản đồ bài.' : 'Chưa phải. Ý đúng đã vào bản đồ bài.')}
          </p>
        </section>
        <StoryMap className="mt-4" count={answered ? part + 1 : part} reading={reading} />
        {answered && <BottomBar><Button onClick={onNext} size="lg">{part + 1 < reading.paragraphs.length ? 'Đoạn tiếp' : `Vào ${reading.questions.length} câu hỏi`} <Icon name="arrowRight" /></Button></BottomBar>}
      </div>
    </div>
  )
}

/* ───────────── 3. Trả lời câu hỏi, chỉ ra bằng chứng ───────────── */

/** Cả bài mở lên từ mép dưới điện thoại, xem xong kéo lại đúng câu đang làm. */
function PassageSheet({ reading, lit, focus, saver, onClose }) {
  const ref = useRef(null)
  const words = useWordCard(reading, { isSaved: saver.isSaved, onToggle: saver.toggle })
  useEffect(() => { ref.current?.showModal?.() }, [])
  return (
    <dialog aria-label="Bài đọc" className="m-0 mt-auto h-[88dvh] max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-ice-ink/70" onClick={(event) => { if (event.target === ref.current) onClose() }} onClose={onClose} ref={ref}>
      <div className="animate-rise flex h-full flex-col rounded-t-3xl bg-ice-paper">
        <div className="flex items-center justify-between gap-3 border-b border-ice-line py-2 pl-5 pr-2">
          <h2 className="min-w-0 truncate font-bold" lang="en">{reading.title}</h2>
          <button aria-label="Đóng bài đọc" autoFocus className="grid size-11 shrink-0 place-items-center rounded-full text-ice-navy hover:bg-ice-sky" onClick={onClose} type="button"><Icon name="close" size="1.5rem" /></button>
        </div>
        <PassagePaper className="flex-1 px-5 py-4" focus={focus} lit={lit} onTap={words.onTap} reading={reading} />
        <div className="border-t border-ice-line p-3"><Button className="w-full" onClick={onClose} variant="navy">Quay lại câu hỏi</Button></div>
      </div>
      {words.card}
    </dialog>
  )
}

/** Câu hỏi của đề, chữ được hỏi tới in đậm gạch chân như đề thật. */
export function Stem({ text }) {
  const match = text.match(/^(The (?:word|phrase) )(.+?)(,? in .+)$/)
  if (!match) return text
  return <>{match[1]}<u className="decoration-ice-gold decoration-3 underline-offset-4">{match[2]}</u>{match[3]}</>
}

/** Đúng rồi thì chỉ thêm câu chứng minh. Trong phòng thi, chỉ được vào câu nào là chắc điểm câu đó. */
function ProofPick({ reading, question, onPick }) {
  const [p] = question.proof[0]
  return (
    <section aria-labelledby="proof-title" className="animate-rise mt-4 rounded-2xl bg-ice-gold-100 p-4 sm:p-5">
      <h3 className="text-lg font-extrabold leading-snug" id="proof-title">Đúng rồi! Câu nào trong đoạn {p + 1} chứng minh?</h3>
      <p className="mt-0.5 text-ice-muted">Chạm vào câu đó để lấy sao thứ ba.</p>
      <div className="mt-3 grid gap-2">
        {reading.paragraphs[p].lines.map(([english], s) => (
          <button className="rounded-xl bg-white px-4 py-3 text-left font-paper text-[1.08rem] leading-snug text-[#17171c] hover:bg-ice-gold-200" key={s} lang="en" onClick={() => onPick([p, s])} type="button">{toPlain(english)}</button>
        ))}
      </div>
    </section>
  )
}

export function Explain({ reading, question, picked, proof }) {
  const right = picked === question.right
  const trap = TRAPS[question.options[picked][1]]
  const rightWhy = question.options[question.right][2]
  const others = question.options.map((option, index) => [...option, index]).filter(([, , , index]) => index !== question.right && index !== picked)
  return (
    <div className="animate-rise mt-4 scroll-mb-28">
      <div className={`rounded-2xl px-4 py-4 sm:px-5 ${right ? 'bg-ice-right-soft' : 'bg-ice-wrong-soft'}`}>
        <p className={`text-lg font-extrabold ${right ? 'text-ice-right' : 'text-ice-wrong'}`}>
          {right ? (proof ? (proof.right ? 'Trúng câu chứng minh!' : 'Đáp án đúng, nhưng câu chứng minh ở chỗ khác') : PRAISE[(question.stem.length + picked) % PRAISE.length]) : trap ? `Dính bẫy “${trap.name}”` : 'Chưa đúng'}
        </p>
        {!right && <p className="mt-1 leading-relaxed">{question.options[picked][2]}{trap && <> {trap.tip}</>}</p>}
        <p className="mt-1.5 leading-relaxed">{!right && <strong className="text-ice-navy">Đáp án {'ABCD'[question.right]}: </strong>}{rightWhy}</p>
      </div>
      <div className="mt-3 rounded-2xl bg-white p-4 shadow-[inset_0_0_0_0.09rem_var(--color-ice-line)] sm:p-5">
        <h3 className="font-bold text-ice-navy">Bằng chứng trong bài</h3>
        <ul className="mt-2 grid gap-3">
          {question.proof.map(([p, s]) => {
            const [english, vietnamese] = reading.paragraphs[p].lines[s]
            return (
              <li className="border-l-4 border-ice-gold pl-3.5" key={`${p},${s}`}>
                <p className="font-paper text-[1.08rem] leading-snug text-[#17171c]" lang="en">{toPlain(english)}</p>
                <p className="mt-0.5 leading-snug text-ice-muted">{vietnamese}</p>
              </li>
            )
          })}
        </ul>
        <details className="group mt-3">
          <summary className="inline-flex min-h-11 list-none items-center gap-2 font-semibold text-ice-navy [&::-webkit-details-marker]:hidden">{right ? 'Vì sao ba đáp án kia sai' : 'Vì sao hai đáp án còn lại sai'} <Icon className="transition-transform group-open:rotate-180" name="chevronDown" /></summary>
          <ul className="grid gap-2">
            {others.map(([text, code, why, index]) => <li className="leading-snug" key={index}><strong className="text-ice-navy">{'ABCD'[index]}. </strong><span lang="en">{text}</span><span className="block text-ice-muted">{why} {TRAPS[code] && <>Kiểu bẫy: {TRAPS[code].name.toLowerCase()}.</>}</span></li>)}
          </ul>
        </details>
        <ExplainMore
          className="mt-3"
          correct={'ABCD'[question.right]}
          official={rightWhy}
          options={Object.fromEntries(question.options.map(([text], index) => ['ABCD'[index], text]))}
          passage={reading.paragraphs.map(({ lines }) => lines.map(([english]) => toPlain(english)).join(' ')).join('\n')}
          picked={'ABCD'[picked]}
          question={question.stem}
        />
      </div>
    </div>
  )
}

function AskStage({ reading, run, words, saver, onAnswer, onProof, onNext }) {
  const question = reading.questions[run.at]
  const picked = run.answers[run.at]
  const answered = picked !== undefined
  const proving = answered && Boolean(question.prove) && picked === question.right && !run.proof
  const settled = answered && !proving
  const [open, setOpen] = useState(false)
  const [hint, setHint] = useState(false)
  const endRef = useRef(null)
  const quote = getQuote(reading, question)
  const named = question.stem.match(/paragraph (\d)/)
  const focus = named ? named[1] - 1 : quote[0]?.[0] ?? null
  const lit = settled ? question.proof : []
  const options = toOptions(question.options.map(([text]) => text), question.right)
  const skill = SKILLS[question.kind]
  useChoiceKeys({ options, onPick: answered ? null : onAnswer, onNext: settled ? onNext : null })
  useEffect(() => { if (answered) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, [answered, proving])

  return (
    <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.1fr_1fr] lg:gap-8">
      <div className="sheet sticky top-24 hidden h-[calc(100dvh-10.5rem)] overflow-hidden lg:block">
        <PassagePaper className="h-full px-7 py-6" focus={focus} lit={lit} onTap={words.onTap} reading={reading} />
      </div>
      <div className="card-from-right pb-24 lg:pb-0">
        <section aria-labelledby="stem" className="panel p-5 sm:p-7">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="font-semibold leading-snug text-ice-blue">Câu {run.at + 1}/{reading.questions.length}: {skill.label}</p>
            {!answered && !hint && <button className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-2 font-semibold text-ice-navy hover:bg-ice-sky" onClick={() => setHint(true)} type="button"><Icon name="bulb" /> Mẹo</button>}
          </div>
          {hint && !answered && <p className="animate-fade mb-3 mt-1 rounded-xl bg-ice-gold-100 px-4 py-3 leading-relaxed">{skill.tip}</p>}
          <h2 className="font-paper text-[1.25rem] font-bold leading-snug text-[#17171c]" id="stem" lang="en"><Stem text={question.stem} /></h2>
          {quote.length > 0 && (
            // Chạm từ trong câu trích cũng xem được nghĩa, trừ chính từ đang bị hỏi.
            <p className="mt-3 rounded-xl bg-ice-mist px-4 py-3 font-paper text-[1.1rem] leading-relaxed text-[#17171c]" lang="en">
              {quote.map(([p, s]) => <Line key={`${p},${s}`} text={reading.paragraphs[p].lines[s][0]} />)}
            </p>
          )}
          <div className="[&>div]:mt-4"><Choices onPick={onAnswer} options={options} paper picked={answered ? String(picked) : undefined} /></div>
          <div aria-live="polite" className="scroll-mt-24" ref={endRef}>
            {proving && <ProofPick onPick={onProof} question={question} reading={reading} />}
            {settled && <Explain picked={picked} proof={question.prove ? run.proof : null} question={question} reading={reading} />}
          </div>
        </section>
        <div className={settled ? '' : 'lg:hidden'}>
          <BottomBar>
            <Button className="lg:hidden" onClick={() => setOpen(true)} variant={settled ? 'white' : 'navy'}><Icon name="book" /> {settled ? 'Xem bài' : 'Xem bài đọc'}</Button>
            {settled && <Button onClick={onNext}>{run.at + 1 < reading.questions.length ? 'Câu tiếp' : 'Xem kết quả'} <Icon name="arrowRight" /></Button>}
          </BottomBar>
        </div>
      </div>
      {open && <PassageSheet focus={focus} lit={lit} onClose={() => setOpen(false)} reading={reading} saver={saver} />}
    </div>
  )
}

/** Trong lúc đọc và làm bài: ẩn thanh tab, đếm giờ. Chuyển sang ứng dụng khác thì đồng hồ dừng. */
function Running({ clock, children }) {
  useFocusMode()
  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) clock.current += 1 }, 1000)
    return () => clearInterval(timer)
  }, [clock])
  return children
}

/* ───────────── Khung chính ───────────── */

export function ReadingPlayer({ reading }) {
  const [run, setRun] = useState(START)
  const [result, setResult] = useState(null)
  const clock = useRef(0)
  const now = useNow()
  const { progress } = useStudy()
  const saver = useSaveWords(`Bài đọc: ${reading.title}`)
  const words = useWordCard(reading, { isSaved: saver.isSaved, onToggle: saver.toggle })
  const { read } = progress
  const { stage, part, at } = run
  const playing = stage === 'read' || stage === 'ask'
  const saved = now && stage === 'guess' ? loadRun(reading.id, now) : null

  const change = (patch) => {
    const next = { ...run, ...patch }
    setRun(next)
    if (next.stage === 'read' || next.stage === 'ask') saveRun({ ...next, id: reading.id, seconds: clock.current })
  }
  const place = `${stage}-${part}-${at}`
  const placeRef = useRef(place)
  useEffect(() => {
    if (placeRef.current === place) return
    placeRef.current = place
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [place])

  function pickGist(id) {
    const right = id === '0'
    playSound(right ? 'right' : 'wrong', 1)
    change({ gists: [...run.gists, Number(id)] })
  }

  let streak = 0
  for (let index = run.answers.length - 1; index >= 0 && run.answers[index] === reading.questions[index].right; index -= 1) streak += 1

  function pickAnswer(id) {
    const right = Number(id) === reading.questions[at].right
    playSound(right ? 'right' : 'wrong', streak + 1)
    change({ answers: [...run.answers, Number(id)] })
  }

  function pickProof([p, s]) {
    const right = reading.questions[at].proof.some(([a, b]) => a === p && b === s)
    playSound(right ? 'right' : 'wrong', streak + 1)
    change({ proof: { p, s, right } })
  }

  function finish() {
    const wrong = run.answers.map((answer, index) => [answer, reading.questions[index]]).filter(([answer, question]) => answer !== question.right)
    const total = reading.questions.length
    const right = total - wrong.length
    const proofs = reading.questions.filter((question) => question.prove).length
    const stars = getStars({ right, total, proofs, proven: run.proof?.right ? 1 : 0 })
    const traps = wrong.map(([answer, question]) => question.options[answer][1]).filter(Boolean)
    const before = getJourney(read)
    finishReading(reading.id, { stars, right, total, words: reading.words, seconds: clock.current, traps })
    const after = getJourney({ done: { ...read?.done, [reading.id]: { w: reading.words } } })
    saveRun(null)
    playSound('done')
    setResult({ right, total, stars, traps, before, after, again: Boolean(read?.done?.[reading.id]), seconds: clock.current, guess: run.guess, proven: run.proof?.right === true })
    setRun({ ...run, stage: 'result' })
  }

  function next() {
    words.close()
    if (stage === 'read') change(part + 1 < reading.paragraphs.length ? { part: part + 1 } : { stage: 'ask' })
    else if (at + 1 < reading.questions.length) change({ at: at + 1 })
    else finish()
  }

  function start() {
    clock.current = 0
    playSound('tap')
    track('reading_started', { id: reading.id })
    change({ ...START, guess: run.guess, stage: 'read' })
  }

  function restart() {
    setResult(null)
    setRun(START)
  }

  return (
    <div className="shell">
      {stage === 'guess' && (
        <GuessStage
          done={read?.done?.[reading.id]}
          onGuess={(guess) => { playSound('tap'); setRun({ ...run, guess }) }}
          onResume={() => { clock.current = saved.seconds ?? 0; setRun({ ...START, ...saved }) }}
          onStart={start}
          reading={reading}
          run={run}
          saved={saved}
        />
      )}
      {playing && (
        <Running clock={clock}>
          <div className="min-h-[calc(100dvh-4rem)] pb-28 pt-3 sm:pt-5 lg:pb-14">
            <h1 className="sr-only" lang="en">{reading.title}</h1>
            <GameBar label="Đã xong" onExit={() => { words.close(); setRun({ ...START, guess: run.guess }) }} streak={streak} total={reading.paragraphs.length + reading.questions.length} value={run.gists.length + run.answers.length}><SoundToggle /></GameBar>
            {stage === 'read'
              ? <ReadStage key={part} onGist={pickGist} onNext={next} reading={reading} run={run} words={words} />
              : <AskStage key={at} onAnswer={pickAnswer} onNext={next} onProof={pickProof} reading={reading} run={run} saver={saver} words={words} />}
          </div>
          {words.card}
        </Running>
      )}
      {stage === 'result' && <ReadingResult onRestart={restart} reading={reading} result={result} saver={saver} />}
    </div>
  )
}

