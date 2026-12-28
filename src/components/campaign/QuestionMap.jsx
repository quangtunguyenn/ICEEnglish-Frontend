import { useState } from 'react'
import { Icon } from '../Icon'

/** Bảng câu của bài dài: thấy câu nào đã làm, còn trống hay đang phân vân, chạm là tới. */
export function QuestionMap({ answers, flags, index, onFlag, onJump }) {
  const [open, setOpen] = useState(false)
  const done = answers.filter(Boolean).length
  const isFlagged = flags.includes(index)
  // Câu 1 là câu trong video, làm xong câu đó mới mở các câu khác.
  const ready = Boolean(answers[0])
  return (
    <div>
      <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-ice-sky">
        <span className="block h-full rounded-full bg-ice-gold transition-[width]" style={{ width: `${(done / answers.length) * 100}%` }} />
      </div>
      {ready && (
        <div className="mt-1 flex items-center justify-between gap-3">
          <button aria-expanded={open} className="link flex min-h-11 items-center gap-1.5" onClick={() => setOpen(!open)} type="button">
            Đã làm {done}/{answers.length} câu <Icon className={`transition-transform ${open ? 'rotate-180' : ''}`} name="chevronDown" size="1rem" />
          </button>
          <button aria-pressed={isFlagged} className="flex min-h-11 items-center gap-1.5 font-semibold text-ice-muted aria-pressed:text-ice-navy" onClick={onFlag} type="button">
            <Icon name="flag" size="1.1rem" /> {isFlagged ? 'Đã đánh dấu' : 'Xem lại sau'}
          </button>
        </div>
      )}
      {ready && open && (
        <div className="animate-fade mb-2 rounded-2xl bg-ice-mist p-3">
          <ol className="grid grid-cols-8 gap-1.5 @xl:grid-cols-10 @3xl:grid-cols-[repeat(20,minmax(0,1fr))]">
            {answers.map((answer, position) => {
              const flagged = flags.includes(position)
              return (
                <li key={position}>
                  <button
                    aria-current={position === index ? 'step' : undefined}
                    aria-label={`Câu ${position + 1}, ${answer ? 'đã chọn' : 'chưa làm'}${flagged ? ', xem lại sau' : ''}`}
                    className={`relative grid h-10 w-full place-items-center rounded-lg border-2 text-[0.95rem] font-bold tabular-nums ${position === index ? 'border-ice-gold bg-ice-gold text-ice-navy' : answer ? 'border-ice-navy bg-ice-navy text-white' : 'border-ice-line bg-white text-ice-navy'}`}
                    onClick={() => { setOpen(false); onJump(position) }}
                    type="button"
                  >
                    {position + 1}
                    {flagged && <span aria-hidden="true" className="absolute -right-1 -top-1 size-3 rounded-full bg-ice-wrong ring-2 ring-white" />}
                  </button>
                </li>
              )
            })}
          </ol>
          <p className="mt-2.5 text-sm text-ice-muted">Ô xanh là đã làm, ô trắng là còn trống, chấm đỏ là câu em muốn xem lại.</p>
        </div>
      )}
    </div>
  )
}
