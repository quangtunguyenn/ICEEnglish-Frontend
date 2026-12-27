import { formatScore } from '../config/site'
import { shortName } from '../config/students'

const MIN = 4
const MAX = 10
const toPercent = (score) => ((score - MIN) / (MAX - MIN)) * 100

export function StudentAvatar({ student, className = 'size-12 text-lg' }) {
  return student.photo ? (
    <img alt="" className={`rounded-full object-cover ${className}`} decoding="async" height="320" loading="lazy" src={student.photo} width="320" />
  ) : (
    <span aria-hidden="true" className={`grid place-items-center rounded-full bg-ice-navy font-bold text-white ${className}`}>
      {shortName(student.name).split(' ').at(-1).charAt(0)}
    </span>
  )
}

/** Thanh điểm trước và sau trên cùng một thước 4 đến 10, cuộn tới thì điểm chạy từ trước sang sau. */
export function ScoreRail({ student }) {
  const from = toPercent(student.before)
  const to = toPercent(student.after)
  return (
    <div className="relative h-16 select-none text-base" data-rail>
      <div className="absolute inset-x-0 top-7 h-1.5 rounded-full bg-ice-sky" />
      <div
        className="absolute top-7 h-1.5 origin-left rounded-full bg-ice-gold"
        data-rail-gain
        style={{ left: `${from}%`, width: `${to - from}%` }}
      />
      <span className="absolute top-7.75 size-4 -translate-1/2 rounded-full border-3 border-ice-navy bg-white" style={{ left: `${from}%` }} />
      <span className="absolute top-11 -translate-x-1/2 font-semibold leading-none tabular-nums text-ice-muted" style={{ left: `${from}%` }}>
        {formatScore(student.before)}
      </span>
      <span className="absolute top-7.75 size-5 -translate-1/2 rounded-full bg-ice-navy" data-rail-after style={{ left: `${to}%` }} />
      <span className="absolute top-0 -translate-x-1/2 text-xl font-extrabold leading-none tabular-nums text-ice-navy" data-rail-after style={{ left: `${to}%` }}>
        {formatScore(student.after)}
      </span>
    </div>
  )
}

/** Hiệu ứng GSAP cho các thanh điểm; gọi trong `useMotion`. */
export function animateScoreRails(gsap, scope) {
  scope.querySelectorAll('[data-rail]').forEach((rail) => {
    if (rail.getBoundingClientRect().top < window.innerHeight * 0.92) return
    const gain = rail.querySelector('[data-rail-gain]')
    const distance = gain.offsetWidth
    const timeline = gsap.timeline({ scrollTrigger: { trigger: rail, start: 'top 88%', once: true } })
    timeline
      .from(gain, { scaleX: 0, duration: 0.9, ease: 'power2.inOut' })
      .from(rail.querySelectorAll('[data-rail-after]'), { x: -distance, duration: 0.9, ease: 'power2.inOut' }, 0)
  })
}
