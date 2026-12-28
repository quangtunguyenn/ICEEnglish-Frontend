import { ScoreRail, StudentAvatar } from '../../components/ScoreRail'
import { Button } from '../../components/ui'
import { formatScore } from '../../config/site'
import { averageGain, improvedStudents, RESULTS_PERIOD, shortName, students } from '../../config/students'

const quotes = ['Nguyễn Viết Trung Nguyên', 'Tô Hoàng Ngọc Trâm', 'Nguyễn Kim Bảo Ngọc']
  .map((name) => students.find((student) => student.name === name))

const byGain = [...improvedStudents].sort((a, b) => (b.after - b.before) - (a.after - a.before))

export function Results() {
  return (
    <section aria-labelledby="results-title" className="bg-white py-16 sm:py-28" id="ket-qua">
      <div className="shell">
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end" data-reveal>
          <div className="max-w-2xl">
            <h2 className="display-2" id="results-title">Các bạn này làm được rồi</h2>
            <p className="lead mt-4">
              Tên thật, điểm thật của {students.length} bạn. Chấm trắng là điểm trước khi học ICE, chấm xanh là điểm {RESULTS_PERIOD}.
            </p>
          </div>
          <p className="flex items-center gap-4 lg:text-right">
            <span className="text-6xl font-extrabold tracking-tight text-ice-navy">+{formatScore(Math.round(averageGain * 10) / 10)}</span>
            <span className="max-w-44 text-left leading-snug">điểm, trung bình {improvedStudents.length} bạn có điểm trước và sau</span>
          </p>
        </div>

        <ul className="mt-8 grid gap-x-16 gap-y-2 sm:mt-10 lg:grid-cols-2">
          {byGain.map((student) => (
            <li className="flex items-center gap-3 max-sm:nth-[n+7]:hidden sm:gap-4 sm:py-1.5" key={student.name}>
              <StudentAvatar className="size-13 text-lg" student={student} />
              <div className="w-23 shrink-0 sm:w-28">
                <p className="font-bold leading-tight text-ice-navy">{shortName(student.name)}</p>
                <p className="text-sm font-semibold text-ice-right">+{formatScore(student.after - student.before)} điểm</p>
              </div>
              <div className="min-w-0 flex-1 px-3 sm:px-4">
                <ScoreRail student={student} />
                <span className="sr-only">Từ {formatScore(student.before)} lên {formatScore(student.after)}</span>
              </div>
            </li>
          ))}
        </ul>

        <div aria-label="Lời các bạn kể lại" className="-mx-5 mt-9 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-6 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-3 lg:overflow-visible" role="group" tabIndex={0}>
          {quotes.map((student, index) => (
            <figure className="sheet flex w-[82vw] max-w-sm shrink-0 snap-center flex-col p-6 lg:w-auto lg:max-w-none" data-reveal={index * 0.08} key={student.name}>
              <blockquote className="flex-1 text-lg font-medium leading-relaxed text-ice-navy">“{student.excerpt}”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <StudentAvatar student={student} />
                <span>
                  <span className="block font-bold text-ice-navy">{student.name}</span>
                  <span className="text-ice-muted">{formatScore(student.before)} lên {formatScore(student.after)} điểm</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="mt-6">
          <Button to="/vinh-danh" variant="white">Xem đủ {students.length} bạn và chia sẻ</Button>
        </div>
      </div>
    </section>
  )
}
