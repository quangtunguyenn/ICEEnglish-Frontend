import { useState } from 'react'
import { Button } from '../../components/ui'
import { COURSE, countExamsLeft } from '../../config/site'
import { useNow } from '../../hooks/useNow'

const LATER_STARTS = [
  { label: 'Qua Tết', phrase: 'qua Tết', at: Date.parse('2027-02-15T00:00:00+07:00') },
  { label: 'Tháng 4', phrase: 'tới tháng 4', at: Date.parse('2027-04-01T00:00:00+07:00') },
  { label: 'Tháng 5', phrase: 'tới tháng 5', at: Date.parse('2027-05-01T00:00:00+07:00') },
]

function ExamPaper({ lost, index }) {
  return (
    <span
      className={`block aspect-[3/4] w-full rounded-[0.18rem] bg-ice-paper bg-[linear-gradient(var(--color-ice-navy)_0_0),repeating-linear-gradient(rgb(9_35_92/0.28)_0_0.1rem,transparent_0.1rem_0.42rem)] bg-[length:55%_0.18rem,68%_52%] bg-[position:22%_16%,45%_72%] bg-no-repeat shadow-[0_0.2rem_0.5rem_-0.15rem_rgb(9_35_92/0.45)] transition duration-500 ease-in ${
        lost ? 'translate-y-24 rotate-[28deg] opacity-0' : ''
      }`}
      style={{ transitionDelay: `${(index % 12) * 28}ms` }}
    />
  )
}

/** Trì hoãn nhìn thấy được: chọn ngày bắt đầu, những đề không còn kịp luyện sẽ rơi khỏi chồng giấy. */
export function StartDate() {
  const now = useNow()
  const [choice, setChoice] = useState(null)
  if (now === null) return <section aria-hidden="true" className="min-h-[34rem] bg-ice-gold" />

  const total = countExamsLeft(now)
  const later = LATER_STARTS.filter((start) => start.at - now > 7 * 86400000)
  if (total < 8 || !later.length) return null

  const active = choice ?? 0
  const start = active === -1 ? null : later[active] ?? later[0]
  const left = start ? countExamsLeft(start.at) : total
  const lost = total - left

  return (
    <section aria-labelledby="start-title" className="overflow-hidden bg-ice-gold pb-16 pt-14 text-ice-navy sm:py-28">
      <div className="shell grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div data-reveal>
          <h2 className="display-2" id="start-title">Để {later[0].phrase} hẵng học?</h2>
          <p className="lead mt-4 max-w-md">Chọn lúc bắt đầu và nhìn chồng đề còn lại, tính theo nhịp {COURSE.examsPerWeek} đề mỗi tuần tới ngày thi.</p>
          <div aria-label="Lúc bắt đầu học" className="mt-7 flex flex-wrap gap-2 sm:gap-3" role="group">
            {[{ label: 'Tuần này' }, ...later].map((option, index) => {
              const value = index - 1
              return (
                <button
                  aria-pressed={active === value}
                  className={`min-h-12 rounded-xl px-3.5 font-bold sm:px-5 transition-colors ${active === value ? 'bg-ice-navy text-white' : 'bg-white/45 hover:bg-white/75'}`}
                  key={option.label}
                  onClick={() => setChoice(value)}
                  type="button"
                >
                  {option.label}
                </button>
              )
            })}
          </div>
          <p aria-live="polite" className="mt-8 text-2xl font-extrabold leading-snug sm:text-3xl">
            {start
              ? <>Chờ {start.phrase} là mất {lost} đề,<br />chỉ còn {left} đề để luyện.</>
              : <>Bắt đầu tuần này,<br />em kịp luyện đủ {total} đề.</>}
          </p>
          <Button className="mt-8" size="lg" to="/ghi-danh" variant="navy">Bắt đầu từ tuần này</Button>
        </div>
        <div aria-hidden="true" className="grid grid-cols-8 gap-2 sm:grid-cols-10 sm:gap-3 lg:grid-cols-8" data-reveal="0.1">
          {Array.from({ length: total }, (_, index) => (
            <span className="relative rounded-[0.18rem] outline-2 outline-dashed outline-ice-navy/20" key={index}>
              <ExamPaper index={index} lost={index >= left} />
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
