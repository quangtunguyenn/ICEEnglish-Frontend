import { useEffect, useRef, useState } from 'react'
import { useFocusMode } from '../components/climb/ClimbGame'
import { IceBurst, ShareButton, SoundToggle } from '../components/climb/ClimbBits'
import { CourseStrip } from '../components/CourseStrip'
import { Icon } from '../components/Icon'
import { TrapQuestion, TrapVerdict } from '../components/reading/TrapCard'
import { BackLink, Button } from '../components/ui'
import { TRAP_CARDS } from '../content/reading/traps'
import { useGuestMode } from '../hooks/useGuestMode'
import { useStudy } from '../hooks/useStudy'
import { getPicks, readDare, readingPath, TRAPS } from '../study/reading'
import { recordTrapCards } from '../study/store'
import { playSound } from '../utils/sound'

const SECONDS = 90

function dareNote(score, dare) {
  if (score > dare) return `Em vượt mốc ${dare} câu của bạn rồi!`
  return score === dare ? `Em bằng đúng mốc ${dare} câu của bạn.` : `Mốc bạn gửi là ${dare} câu, thêm ${dare - score} câu nữa là bằng.`
}

/** Đồng hồ dừng trong lúc đọc lời giải, để sai cũng kịp hiểu vì sao sai. */
function Race({ from, onDone, onExit }) {
  useFocusMode()
  const [left, setLeft] = useState(SECONDS)
  const [turn, setTurn] = useState(0)
  const [answer, setAnswer] = useState(null)
  const [results, setResults] = useState([])
  const card = TRAP_CARDS[(from + turn) % TRAP_CARDS.length]
  const paused = Boolean(answer)
  const score = results.filter((item) => item.right).length
  const doneRef = useRef(false)

  useEffect(() => {
    if (paused) return undefined
    const timer = setInterval(() => { if (!document.hidden) setLeft((value) => Math.max(0, value - 1)) }, 1000)
    return () => clearInterval(timer)
  }, [paused])
  useEffect(() => {
    if ((left > 0 && turn < TRAP_CARDS.length) || doneRef.current) return
    doneRef.current = true
    onDone(results)
  }, [left, onDone, results, turn])
  // Đúng thì tự sang câu sau, khỏi mất giây bấm nút.
  useEffect(() => {
    if (!answer?.right) return undefined
    const timer = setTimeout(() => { setAnswer(null); setTurn((value) => value + 1) }, 650)
    return () => clearTimeout(timer)
  }, [answer])

  function pick(isTrap) {
    const right = isTrap === Boolean(card.trap)
    playSound(right ? 'right' : 'wrong', score + 1)
    setAnswer({ isTrap, right })
    setResults([...results, { card, right }])
  }

  return (
    <div className="mx-auto min-h-[calc(100dvh-4rem)] max-w-xl pb-16 pt-3 sm:pt-6">
      <h1 className="sr-only">Soi bẫy 90 giây</h1>
      <div className="flex items-center gap-3">
        <button aria-label="Dừng lại" className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-ice-muted hover:bg-ice-sky hover:text-ice-navy" onClick={onExit} type="button"><Icon name="close" size="1.5rem" /></button>
        <div aria-hidden="true" className="h-3.5 flex-1 overflow-hidden rounded-full bg-ice-line/70"><div className={`h-full rounded-full transition-[width] duration-1000 ease-linear ${left <= 10 ? 'bg-ice-wrong' : 'bg-ice-gold'}`} style={{ width: `${(left / SECONDS) * 100}%` }} /></div>
        <p className="min-w-16 text-right font-extrabold tabular-nums text-ice-navy" role="timer">{left} giây</p>
        <SoundToggle />
      </div>
      <p className="mt-3 text-center font-semibold text-ice-muted">Soi đúng <strong className="text-xl tabular-nums text-ice-navy">{score}</strong> câu{paused && !answer.right && ', đồng hồ đang dừng'}</p>
      <section aria-label={`Câu ${turn + 1}`} className="card-from-right mt-3 rounded-3xl bg-ice-paper p-5 shadow-panel sm:p-7" key={turn}>
        <TrapQuestion answer={answer} card={card} onAnswer={pick} />
        <div aria-live="polite">
          {answer && !answer.right && (
            <>
              <TrapVerdict card={card} right={false} />
              <Button className="mt-4 w-full" onClick={() => { setAnswer(null); setTurn(turn + 1) }} size="lg">Chạy tiếp <Icon name="arrowRight" /></Button>
            </>
          )}
        </div>
      </section>
    </div>
  )
}

export function TrapRacePage() {
  const guest = useGuestMode()
  const { progress } = useStudy()
  const { read } = progress
  const [stage, setStage] = useState('ready')
  const [from, setFrom] = useState(0)
  const [result, setResult] = useState(null)
  const next = getPicks(read)[0].reading
  // Trang dựng sẵn không biết phần đuôi của link, nên đọc mốc sau khi trang đã hiện.
  const [dare, setDare] = useState(0)
  useEffect(() => setDare(readDare(window.location.search, TRAP_CARDS.length)), [])

  function start() {
    playSound('tap')
    setFrom(read?.cards ?? 0)
    setStage('play')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function finish(results) {
    const score = results.filter((item) => item.right).length
    const missed = results.filter((item) => !item.right)
    const record = results.length > 0 && recordTrapCards({ cards: results.length, traps: missed.map(({ card }) => card.trap).filter(Boolean), score })
    playSound('done')
    setResult({ score, missed, record, count: results.length })
    setStage('done')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  if (stage === 'play') return <div className="shell"><Race from={from} onDone={finish} onExit={() => setStage('ready')} /></div>

  return (
    <div className="shell pb-16">
      <div className="pt-4 sm:pt-6"><BackLink to="/doc-hieu">Chuyến tàu đọc hiểu</BackLink></div>
      {stage === 'ready' ? (
        <section className="mt-4 grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:items-start lg:gap-12">
          <div>
            <h1 className="display-2">Soi bẫy 90 giây</h1>
            {dare > 0 && <p className="mt-4 inline-block rounded-2xl bg-ice-gold px-4 py-2.5 text-lg font-bold leading-snug text-ice-navy">Bạn của em soi đúng {dare} câu. Em vượt được không?</p>}
            <p className="lead mt-3">Đọc hai dòng tiếng Anh, xem câu bên dưới đúng ý bài hay có bẫy. Soi được càng nhiều càng tốt.</p>
            <p className="mt-3 leading-relaxed">Sai thì đồng hồ dừng lại để em đọc vì sao. Không cần đăng nhập, kết quả chỉ mình em thấy.</p>
            {(read?.best ?? 0) > 0 && <p className="mt-4 text-lg font-bold text-ice-navy">Kỷ lục của em: {read.best} câu</p>}
            <Button className="mt-6 max-sm:w-full" onClick={start} size="lg">Bắt đầu <Icon name="arrowRight" /></Button>
          </div>
          <section aria-labelledby="kinds" className="panel p-5 sm:p-7">
            <h2 className="text-xl font-bold" id="kinds">Tám kiểu bẫy em sẽ gặp</h2>
            <dl className="mt-4 grid gap-3.5">
              {Object.values(TRAPS).map((trap) => <div className="border-l-4 border-ice-gold pl-4" key={trap.name}><dt className="font-bold text-ice-navy">{trap.name}</dt><dd className="leading-snug">{trap.text}</dd></div>)}
            </dl>
          </section>
        </section>
      ) : (
        <div className="mx-auto mt-4 max-w-2xl">
          <section className="relative overflow-hidden rounded-3xl bg-ice-navy p-7 text-center text-white sm:p-10">
            {result.record && <IceBurst />}
            <h1 className="text-lg font-semibold text-white">{result.record ? 'Kỷ lục mới của em!' : 'Hết giờ!'}</h1>
            <p className="display-1 tabular-nums text-ice-gold">{result.score} câu</p>
            <p className="leading-relaxed text-white/85">{result.count ? `Soi ${result.count} câu, đúng ${result.score}.` : 'Em chưa soi câu nào.'}{!result.record && (read?.best ?? 0) > result.score && ` Kỷ lục của em vẫn là ${read.best} câu.`}</p>
            {dare > 0 && <p className="mt-3 text-lg font-bold text-white">{dareNote(result.score, dare)}</p>}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={start}><Icon name="refresh" /> Chơi lại</Button>
              <ShareButton path={`/doc-hieu/soi-bay${result.score ? `?thach=${result.score}` : ''}`} text={result.score ? `Mình soi đúng ${result.score} câu đọc hiểu trong 90 giây. Cậu vượt được không?` : 'Soi bẫy đọc hiểu trong 90 giây, cậu thử xem được mấy câu?'} title="Soi bẫy đọc hiểu 90 giây, ICE English">Đố bạn cùng lớp</ShareButton>
            </div>
          </section>
          {result.missed.length > 0 && (
            <section aria-labelledby="missed" className="mt-8">
              <h2 className="display-3" id="missed">Xem lại câu em vừa sai</h2>
              <ul className="mt-4 grid gap-4">
                {result.missed.map(({ card }) => (
                  <li className="sheet p-5 sm:p-6" key={card.id}>
                    <p className="font-paper text-[1.1rem] leading-relaxed text-[#17171c]" lang="en">{card.text}</p>
                    <p className="mt-2 border-l-4 border-ice-gold pl-3 font-semibold leading-snug text-ice-navy" lang="en">{card.claim}</p>
                    <p className="mt-3 leading-relaxed"><strong className={card.trap ? 'text-ice-wrong' : 'text-ice-right'}>{card.trap ? `Bẫy “${TRAPS[card.trap].name}”.` : 'Đúng ý bài.'}</strong> {card.why}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-ice-sky p-5 sm:p-7">
            <p className="max-w-sm text-lg font-bold leading-snug text-ice-navy">Trong đề thật, bẫy nằm giữa cả một bài. Soi thử trong “{next.title}” nhé.</p>
            <Button to={readingPath(next.id)}>Vào bài đọc <Icon name="arrowRight" /></Button>
          </section>
        </div>
      )}
      {guest && <CourseStrip title="Bẫy nào cũng có cách gỡ. Thầy cô chỉ em từng cái." />}
    </div>
  )
}
