import { useState } from 'react'
import { formatScore } from '../config/site'
import { formatDate } from '../utils/mockScoreFormat'

/**
 * Đường điểm theo thời gian (một chuỗi dữ liệu, thang 0 đến 10).
 * `points`: [{ id, score, title, at }] xếp từ cũ tới mới.
 */
export function ScoreChart({ points, label }) {
  const [active, setActive] = useState(null)
  if (!points.length) return null

  const lowest = Math.min(...points.map((point) => point.score))
  const floor = Math.max(0, Math.min(4, Math.floor(lowest) - 1))
  const last = points.length - 1
  const best = points.reduce((top, point, index) => (point.score > points[top].score ? index : top), 0)
  const x = (index) => (last === 0 ? 50 : 4 + (index / last) * 92)
  const y = (score) => 8 + (1 - (score - floor) / (10 - floor)) * 84
  const line = points.map((point, index) => `${x(index)},${y(point.score)}`).join(' ')
  const shown = active === null ? null : points[active]

  return (
    <figure>
      <div className="relative ml-6 h-52 sm:h-60" onPointerLeave={() => setActive(null)}>
        {[5, 8, 10].filter((tick) => tick > floor).map((tick) => (
          <div aria-hidden="true" className="absolute inset-x-0 border-t border-ice-line" key={tick} style={{ top: `${y(tick)}%` }}>
            <span className="absolute -left-6 -translate-y-1/2 text-sm tabular-nums text-ice-muted">{tick}</span>
          </div>
        ))}
        <svg aria-hidden="true" className="absolute inset-0 size-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 100 100">
          {last > 0 && <polygon fill="var(--color-ice-gold)" opacity="0.18" points={`${x(0)},100 ${line} ${x(last)},100`} />}
          <polyline fill="none" points={line} stroke="var(--color-ice-navy)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        </svg>
        <ul aria-label={label}>
          {points.map((point, index) => (
            <li className="contents" key={point.id ?? index}>
              <button
                aria-label={`${point.title}: ${formatScore(point.score)} điểm, ngày ${formatDate(point.at, true)}`}
                className="group absolute grid size-9 -translate-1/2 cursor-default place-items-center rounded-full"
                onBlur={() => setActive(null)}
                onFocus={() => setActive(index)}
                onPointerEnter={() => setActive(index)}
                style={{ left: `${x(index)}%`, top: `${y(point.score)}%` }}
                type="button"
              >
                <span className={`block rounded-full border-3 border-ice-navy transition-transform group-hover:scale-125 ${index === last ? 'size-4.5 bg-ice-gold' : 'size-3 bg-white'}`} />
              </button>
              {active === null && (index === last || index === best) && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-[1.95rem] text-sm font-bold tabular-nums text-ice-navy"
                  style={{ left: `${x(index)}%`, top: `${y(point.score)}%` }}
                >
                  {formatScore(point.score)}
                </span>
              )}
            </li>
          ))}
        </ul>
        {shown && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-10 w-max max-w-56 -translate-y-[calc(100%+1rem)] rounded-xl bg-ice-navy px-3.5 py-2.5 text-sm text-white"
            style={{
              left: `${x(active)}%`,
              top: `${y(shown.score)}%`,
              transform: `translateX(${x(active) > 70 ? '-88%' : x(active) < 30 ? '-12%' : '-50%'})`,
            }}
          >
            <strong className="text-lg tabular-nums">{formatScore(shown.score)}</strong> điểm
            <span className="block leading-snug text-white/85">{shown.title}</span>
            <span className="block text-white/70">{formatDate(shown.at, true)}</span>
          </div>
        )}
      </div>
      <div aria-hidden="true" className="ml-6 mt-2 flex justify-between text-sm tabular-nums text-ice-muted">
        <span>{formatDate(points[0].at)}</span>
        {last > 0 && <span>{formatDate(points[last].at)}</span>}
      </div>
    </figure>
  )
}
