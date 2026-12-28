import { animateScoreRails, ScoreRail, StudentAvatar } from '../components/ScoreRail'
import { Button } from '../components/ui'
import { COURSE, formatPrice, formatScore } from '../config/site'
import { averageGain, improvedStudents, RESULTS_PERIOD, students } from '../config/students'
import { useMotion } from '../hooks/useMotion'
import { Signup } from './home/Signup'

const gainOf = (student) => (student.before === undefined ? -1 : student.after - student.before)
const ranked = [...students].sort((a, b) => gainOf(b) - gainOf(a))
const stories = ranked.filter((student) => student.feedback)

function animateHonors({ gsap, scope }) {
  animateScoreRails(gsap, scope)
  // Bút dạ quang tô dần câu đáng nhớ nhất, chạy từ dòng này sang dòng kia.
  scope.querySelectorAll('[data-marker]').forEach((mark) => {
    gsap.from(mark, {
      backgroundSize: '0% 100%',
      duration: 1.4,
      ease: 'power1.inOut',
      scrollTrigger: { trigger: mark, start: 'top 78%', once: true },
    })
  })
}

function Feedback({ student }) {
  const start = student.feedback.toLocaleLowerCase('vi').indexOf(student.excerpt.toLocaleLowerCase('vi'))
  if (start < 0) return student.feedback
  const end = start + student.excerpt.length
  return (
    <>
      {student.feedback.slice(0, start)}
      <mark className="bg-[linear-gradient(var(--color-ice-gold-200)_0_0)] bg-[length:100%_100%] bg-transparent bg-no-repeat font-semibold text-ice-navy" data-marker>{student.feedback.slice(start, end)}</mark>
      {student.feedback.slice(end)}
    </>
  )
}

/** Tờ bảng điểm như dán ở bảng tin trường. */
function ScoreBoard() {
  return (
    <div className="relative">
      <div aria-hidden="true" className="sheet absolute inset-0 rotate-2 bg-ice-gold-200" />
      <div className="sheet px-3 pb-4 pt-6 sm:px-8 sm:pb-7 sm:pt-8">
        <table className="w-full border-collapse text-left">
          <caption className="border-b-2 border-ice-navy px-2 pb-4 text-left text-lg font-extrabold leading-tight sm:text-xl">Điểm tiếng Anh {RESULTS_PERIOD}</caption>
          <thead>
            <tr className="text-sm text-ice-muted">
              <th className="px-2 py-3 font-semibold" scope="col">Học sinh</th>
              <th className="px-1 py-3 text-center font-semibold" scope="col">Trước</th>
              <th className="px-1 py-3 text-center font-semibold" scope="col">Sau</th>
              <th className="px-2 py-3 text-right font-semibold" scope="col">Tăng</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((student) => (
              <tr className="border-t border-ice-line" key={student.name}>
                <th className="px-2 py-2.5 font-semibold leading-snug" scope="row">{student.name}</th>
                <td className="px-1 py-2.5 text-center tabular-nums text-ice-muted">
                  {student.before === undefined ? <span title="Chưa ghi lại điểm trước khi học">–<span className="sr-only">Chưa ghi lại</span></span> : formatScore(student.before)}
                </td>
                <td className="px-1 py-2.5 text-center text-lg font-extrabold tabular-nums">{formatScore(student.after)}</td>
                <td className="px-2 py-2.5 text-right font-bold tabular-nums text-ice-right">{student.before !== undefined && `+${formatScore(student.after - student.before)}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function HonorsPage() {
  const pageRef = useMotion(animateHonors)
  return (
    <div className="overflow-x-clip" ref={pageRef}>
      <section aria-labelledby="honors-title" className="shell grid items-start gap-12 pb-20 pt-8 sm:pb-28 sm:pt-14 lg:grid-cols-[0.92fr_1.08fr] lg:gap-20">
        <div className="lg:sticky lg:top-24">
          <h1 className="display-1" id="honors-title">Bảng điểm của học viên ICE</h1>
          <p className="lead mt-5 max-w-lg">
            {improvedStudents.length} bạn có điểm trước và sau khi học, cả {improvedStudents.length} đều tăng. Điểm sau là điểm {RESULTS_PERIOD} ở trường.
          </p>
          <p className="mt-8 flex items-center gap-5">
            <span className="text-7xl font-extrabold tracking-tight text-ice-navy sm:text-8xl">+{formatScore(Math.round(averageGain * 10) / 10)}</span>
            <span className="max-w-40 text-lg leading-snug">điểm, mức tăng trung bình</span>
          </p>
          <div className="mt-8 flex flex-col gap-3.5 sm:flex-row">
            <Button size="lg" to="/giu-cho">Học thử miễn phí</Button>
            <Button className="sm:min-h-15 sm:px-7" to={COURSE.path} variant="white">Xem lớp {formatPrice(COURSE.price)}</Button>
          </div>
        </div>
        <ScoreBoard />
      </section>

      <section aria-labelledby="stories-title" className="bg-white py-16 sm:py-28">
        <div className="shell">
          <h2 className="display-2 max-w-2xl" data-reveal id="stories-title">Các bạn kể lại, nguyên văn</h2>
          <div className="mt-8 divide-y divide-ice-line sm:mt-12">
            {stories.map((student) => (
              <figure className="grid gap-6 py-10 sm:py-14 lg:grid-cols-[22rem_1fr] lg:gap-16" data-story key={student.name}>
                <figcaption data-reveal>
                  <div className="flex items-center gap-5">
                    <StudentAvatar className="size-24 text-3xl" student={student} />
                    <p className="text-xl font-bold leading-snug text-ice-navy">{student.name}</p>
                  </div>
                  <div className="mt-6 px-4">
                    <ScoreRail student={student} />
                    <span className="sr-only">Từ {formatScore(student.before)} lên {formatScore(student.after)}</span>
                  </div>
                </figcaption>
                <blockquote className="text-lg leading-[1.8] sm:text-xl sm:leading-[1.8]">“<Feedback student={student} />”</blockquote>
              </figure>
            ))}
          </div>
        </div>
      </section>
      <Signup />
    </div>
  )
}
