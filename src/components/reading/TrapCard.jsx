import { useEffect, useRef, useState } from 'react'
import { TRAP_CARDS } from '../../content/reading/traps'
import { useQuietChat } from '../../hooks/useQuietChat'
import { readingPath, TRAPS } from '../../study/reading'
import { recordTrapCards } from '../../study/store'
import { playSound } from '../../utils/sound'
import { Icon } from '../Icon'
import { Button } from '../ui'

const ROUND = 5

/** Đoạn văn cực ngắn và một nhận định. Dùng chung cho trang chủ đọc hiểu và trò chơi tính giờ. */
export function TrapQuestion({ card, answer, onAnswer }) {
  const tone = (isTrap) => {
    if (!answer) return 'bg-white text-ice-navy shadow-[inset_0_0_0_0.1rem_var(--color-ice-line),0_0.22rem_0_var(--color-ice-line)] hover:bg-ice-gold-50'
    if (isTrap === Boolean(card.trap)) return 'bg-ice-right text-white'
    return answer.isTrap === isTrap ? 'bg-ice-wrong text-white' : 'bg-white text-ice-muted opacity-60'
  }
  return (
    <>
      <p className="font-paper text-[1.12rem] leading-[1.6] text-[#17171c]" lang="en">{card.text}</p>
      <p className="mt-3 border-l-4 border-ice-gold pl-3 font-semibold leading-snug text-ice-navy" lang="en">{card.claim}</p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {[[false, 'check', 'Đúng ý bài'], [true, 'flag', 'Có bẫy']].map(([isTrap, icon, label]) => (
          <button className={`flex min-h-14 items-center justify-center gap-2 rounded-2xl px-2 font-bold max-[24rem]:gap-1 max-[24rem]:px-1 transition-colors disabled:cursor-default ${tone(isTrap)}`} disabled={Boolean(answer)} key={label} onClick={() => onAnswer(isTrap)} type="button">
            <Icon name={!answer ? icon : isTrap === Boolean(card.trap) ? 'check' : answer.isTrap === isTrap ? 'close' : icon} /> {label}
          </button>
        ))}
      </div>
    </>
  )
}

export function TrapVerdict({ card, right }) {
  const trap = TRAPS[card.trap]
  return (
    <div className={`animate-rise mt-3 rounded-2xl px-4 py-3 ${right ? 'bg-ice-right-soft' : 'bg-ice-wrong-soft'}`}>
      <p className={`font-extrabold ${right ? 'text-ice-right' : 'text-ice-wrong'}`}>
        {right ? (trap ? `Chuẩn! Bẫy “${trap.name}”` : 'Chuẩn! Câu này không có bẫy') : trap ? `Dính bẫy “${trap.name}” rồi` : 'Câu này không có bẫy đâu'}
      </p>
      <p className="mt-1 leading-relaxed">{card.why}</p>
    </div>
  )
}

/**
 * Trò "Soi bẫy" đặt ngay đầu trang: chưa cần đăng nhập, chưa cần đọc cả bài, chạm một cái là đang chơi.
 * `start` là số câu đã chơi từ trước, để mỗi lần quay lại gặp câu mới.
 */
export function TrapCard({ start = 0, onRight, firstReading, className = '' }) {
  const ref = useRef(null)
  const [turn, setTurn] = useState(0)
  const [base, setBase] = useState(null)
  const [answer, setAnswer] = useState(null)
  const [results, setResults] = useState([])
  const verdictRef = useRef(null)
  useQuietChat(ref)
  // Lời giải hiện dưới hai nút, trên điện thoại dễ bị thanh tab che mất.
  useEffect(() => { if (answer) verdictRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [answer])
  const from = base ?? start
  const card = TRAP_CARDS[(from + turn) % TRAP_CARDS.length]
  const finished = results.length === ROUND && !answer
  const score = results.filter(Boolean).length

  function pick(isTrap) {
    const right = isTrap === Boolean(card.trap)
    // Chốt điểm bắt đầu ngay câu đầu, kẻo số câu đã chơi tăng lên thì câu đang làm bị đổi giữa chừng.
    setBase(from)
    setAnswer({ isTrap, right })
    const next = [...results, right]
    setResults(next)
    playSound(right ? 'right' : 'wrong', next.length)
    if (right) onRight?.()
    recordTrapCards({ cards: 1, traps: right || !card.trap ? [] : [card.trap], done: next.length === ROUND })
  }

  function next() {
    setAnswer(null)
    setTurn(turn + 1)
  }

  return (
    <section aria-labelledby="trap-title" className={`rounded-3xl bg-ice-paper p-4 text-ice-text shadow-panel sm:p-6 ${className}`} ref={ref}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="whitespace-nowrap text-lg font-extrabold max-[24rem]:text-base" id="trap-title">{finished ? 'Soi bẫy' : 'Đúng ý bài hay bẫy?'}</h2>
        <span className="flex shrink-0 gap-1.5">
          {Array.from({ length: ROUND }, (_, index) => <span className={`size-2.5 rounded-full ${results[index] === undefined ? 'bg-ice-line' : results[index] ? 'bg-ice-right' : 'bg-ice-wrong'}`} key={index} />)}
          <span className="sr-only">Đã soi {results.length} trên {ROUND} câu</span>
        </span>
      </div>
      {finished ? (
        <div className="animate-pop mt-3">
          <p className="display-3 text-ice-navy">Soi đúng {score}/{ROUND}</p>
          <p className="mt-2 leading-relaxed">{score >= 4 ? 'Mắt tinh đấy! Trong đề thật, bẫy nằm lẫn giữa cả một bài dài. Thử một bài xem sao.' : 'Mấy bẫy này trong đề thi nào cũng có. Vào một bài thật, ICE chỉ em thấy từng cái.'}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button to={readingPath(firstReading)}>Vào bài đọc <Icon name="arrowRight" /></Button>
            <Button to="/doc-hieu/soi-bay" variant="white"><Icon name="clock" /> Soi 90 giây</Button>
          </div>
        </div>
      ) : (
        <div className={turn ? 'card-from-right mt-3' : 'mt-3'} key={card.id}>
          <TrapQuestion answer={answer} card={card} onAnswer={pick} />
          <div aria-live="polite" className="scroll-mb-24 lg:scroll-mb-6" ref={verdictRef}>
            {answer && (
              <>
                <TrapVerdict card={card} right={answer.right} />
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                  <Button onClick={next}>{results.length === ROUND ? 'Xem kết quả' : 'Câu tiếp'} <Icon name="arrowRight" /></Button>
                  <Button className="px-3!" to={readingPath(card.reading)} variant="white">Đọc cả bài này</Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
