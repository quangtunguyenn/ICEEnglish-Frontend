import { estimateScore, formatScore } from '../../campaign/score'

const toTop = (score) => `${100 - score * 10}%`

/** Điểm giả sử của em qua các tuần, đọc từ bài lưu trên máy. Vạch mờ là khoảng dao động, chấm là điểm ước lượng. */
export function WeekScores({ scores }) {
  if (scores.length < 2) return null
  const points = scores.map((item) => {
    const estimate = estimateScore(item.correct, item.answered)
    const score = estimate.atLeast ? estimate.low : estimate.score
    return { ...item, score, low: estimate.low ?? score, high: estimate.atLeast ? 10 : estimate.high ?? score, atLeast: estimate.atLeast }
  })
  const first = points[0]
  const last = points.at(-1)
  return (
    <section aria-labelledby="scores-title" className="bg-white py-14 sm:py-24">
      <div className="shell">
        <h2 className="display-2" data-reveal id="scores-title">Điểm của em qua các tuần</h2>
        <p className="lead mt-4 max-w-2xl">Tuần {first.week} khoảng <strong className="text-ice-navy">{formatScore(first.score)}</strong>, tuần {last.week} {last.atLeast ? 'từ' : 'khoảng'} <strong className="text-ice-navy">{formatScore(last.score)}</strong>{last.atLeast && ' trở lên'}. Bài ngắn nên lên xuống một chút là bình thường, em nhìn cả đường chứ đừng nhìn một tuần.</p>
        <div className="mt-8 overflow-x-auto pb-2">
          <ol className="relative flex h-64 min-w-full border-b border-ice-line pt-6" style={{ width: `${points.length * 3.6}rem` }}>
            {points.map((point) => (
              <li className="relative min-w-14 flex-1" key={point.week}>
                <span className="absolute inset-x-0 bottom-8 top-0">
                  <span aria-hidden="true" className="absolute left-1/2 w-2.5 -translate-x-1/2 rounded-full bg-ice-sky" style={{ top: toTop(point.high), bottom: `${point.low * 10}%` }} />
                  <span aria-hidden="true" className={`absolute left-1/2 size-4 -translate-1/2 rounded-full ring-2 ring-white ${point === last ? 'bg-ice-gold' : 'bg-ice-navy'}`} style={{ top: toTop(point.score) }} />
                  <span className="absolute left-1/2 ml-3.5 -translate-y-1/2 font-bold tabular-nums text-ice-navy" style={{ top: toTop(point.score) }}>{formatScore(point.score)}{point.atLeast && '+'}</span>
                </span>
                <span className="absolute inset-x-0 bottom-1 text-center text-sm font-semibold text-ice-muted">Tuần {point.week}</span>
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-ice-muted">Chấm là điểm ước lượng, vạch mờ là khoảng có thể rơi vào. Chỉ em thấy, điểm nằm trên máy này.</p>
      </div>
    </section>
  )
}
