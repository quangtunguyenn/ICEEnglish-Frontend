import { formatScore } from '../config/site'
import { getScoreTone } from '../utils/scoreTone'
import { Mascot } from './Brand'
import { QUESTION_STATUS } from './exam/QuestionReview'
import { BackLink, Bubble } from './ui'

function getMessage(score, total) {
  if (score === null) return { pose: 'chao', text: '' }
  if (score >= 9) return { pose: 'anmung', text: 'Quá đỉnh! Giữ phong độ này tới ngày thi nhé.' }
  const pointsPerQuestion = total > 0 ? 10 / total : 0.25
  if (score >= 8) return { pose: 'anmung', text: `Rất tốt! Thêm ${Math.ceil((9 - score) / pointsPerQuestion)} câu đúng nữa là chạm điểm 9.` }
  if (score >= 5) return { pose: 'chao', text: `Đạt rồi. Cứ thêm ${Math.ceil(1 / pointsPerQuestion)} câu đúng là lên 1 điểm.` }
  return { pose: 'suynghi', text: 'Chưa sao cả. Biết mình hổng chỗ nào là bước đầu tiên.' }
}

/**
 * Phần đầu trang kết quả: điểm số bên trái, phiếu trả lời đã chấm bên phải.
 * `dots`: [{ id, number, status }] với status là right | wrong | blank | done (chưa công bố đáp án).
 */
export function ResultOverview({ backTo, backState, backLabel, title, subtitle, score, total, correct, incorrect, blank = 0, dots = [], onSelect, children }) {
  const value = score === null || score === undefined || score === '' || !Number.isFinite(Number(score)) ? null : Number(score)
  const { pose, text } = getMessage(value, total)
  const wrong = Math.max(0, Number(incorrect ?? 0) - blank)

  return (
    <>
      <div className="pt-4 sm:pt-6"><BackLink state={backState} to={backTo}>{backLabel}</BackLink></div>
      <section
        aria-label="Tổng quan kết quả"
        className={`on-navy relative mt-2 grid gap-8 overflow-hidden rounded-3xl bg-ice-navy p-5 text-white *:min-w-0 sm:p-9 ${dots.length ? 'lg:grid-cols-[1fr_1.05fr] lg:gap-12' : ''}`}
      >
        <div className="relative flex flex-col">
          <h1 className="text-xl font-bold text-white sm:text-2xl">{title}</h1>
          <p className="mt-1 leading-relaxed text-white/80">{subtitle}</p>
          <div className="mt-5 flex items-end justify-between gap-3">
            <div className="shrink-0">
              <p aria-label={value === null ? 'Chưa có điểm' : `${formatScore(value)} trên 10 điểm`} className="flex items-baseline gap-2 font-extrabold tabular-nums">
                <span className="text-[clamp(4.5rem,3.4rem+5vw,7.5rem)] leading-[0.95] tracking-[-0.05em] text-ice-gold">{value === null ? '—' : formatScore(value)}</span>
                {value !== null && <span className="text-2xl text-white/70">/10</span>}
              </p>
              {value !== null && <span className="sticker mt-4 px-3 py-1 font-bold">{getScoreTone(value).label}</span>}
            </div>
            <Mascot className="-mb-2 h-auto min-w-0 max-w-36 shrink sm:max-w-60" eager pose={pose} sizes="15rem" />
          </div>
          {text && <p className="mt-5 text-lg leading-relaxed">{text}</p>}
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
            {[
              ['Câu đúng', `${correct ?? 0}/${total ?? 0}`],
              ['Câu sai', wrong],
              ['Bỏ trống', blank],
            ].map(([label, stat]) => (
              <div key={label}>
                <dt className="text-white/75">{label}</dt>
                <dd className="text-2xl font-extrabold tabular-nums">{stat}</dd>
              </div>
            ))}
          </dl>
          {children && <div className="mt-7 flex flex-wrap gap-3">{children}</div>}
        </div>
        {dots.length > 0 && (
          <div className="sheet sheet-marks self-center py-5 pl-9 pr-4 sm:py-7 sm:pl-12 sm:pr-7">
            <p className="font-bold">Phiếu trả lời của bạn</p>
            <p className="mt-0.5 text-ice-muted">Bấm vào số câu để xem lại câu đó.</p>
            <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(2.6rem,1fr))] gap-y-2.5">
              {dots.map((dot) => (
                <button
                  aria-label={`Câu ${dot.number}: ${dot.status === 'done' ? 'đã trả lời' : QUESTION_STATUS[dot.status].label.toLocaleLowerCase('vi-VN')}`}
                  className="bubble justify-self-center hover:outline-3 hover:outline-ice-gold"
                  data-on={dot.status === 'done' ? 'navy' : QUESTION_STATUS[dot.status].bubble}
                  key={dot.id}
                  onClick={() => onSelect?.(dot)}
                  style={{ '--bubble': '2.3rem' }}
                  type="button"
                >
                  {dot.number}
                </button>
              ))}
            </div>
            <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
              {(dots.some((dot) => dot.status === 'done')
                ? [['navy', 'Đã trả lời'], [undefined, 'Bỏ trống']]
                : [['right', 'Đúng'], ['wrong', 'Sai'], [undefined, 'Bỏ trống']]
              ).map(([tone, label]) => (
                <span className="flex items-center gap-2" key={label}><Bubble on={tone} size="1rem" /> {label}</span>
              ))}
            </p>
          </div>
        )}
      </section>
    </>
  )
}
