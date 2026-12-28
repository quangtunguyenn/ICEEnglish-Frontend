import { Icon } from '../../components/Icon'
import { Bubble } from '../../components/ui'
import { EXAM } from '../../config/site'

// Bốn màn hình thu nhỏ dựng lại đúng giao diện thật; số liệu bên trong chỉ để minh họa.
const QUESTIONS = Array.from({ length: EXAM.questions }, (_, index) => index + 1)
const TIMES = [
  { label: 'Điền từ', spent: '08:20', width: 42 },
  { label: 'Sắp xếp câu', spent: '05:45', width: 29 },
  { label: 'Đọc hiểu', spent: '26:10', width: 100, slow: true },
]
const SCORES = [5.25, 5.75, 5.5, 6.5, 7, 7.75]

function Window({ bar, children }) {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl bg-white text-ice-text shadow-[0_2.5rem_5rem_-1.5rem_rgb(0_0_0/0.6)]">
      <div className="flex items-center justify-between gap-3 bg-[#0d2f78] px-4 py-2.5 text-sm font-bold text-white sm:px-5 sm:text-base">{bar}</div>
      {children}
    </div>
  )
}

export function ExamScreen() {
  return (
    <Window bar={<><span>Đề minh họa</span><span className="flex items-center gap-1.5 tabular-nums"><Icon className="text-ice-gold" name="clock" /> 31:42</span></>}>
      <div className="grid min-h-0 flex-1 grid-cols-[1fr_1.05fr] divide-x divide-ice-line">
        <div className="overflow-hidden p-3.5 font-paper text-[0.82rem] leading-relaxed text-[#17171c] sm:p-5 sm:text-[1.02rem]" lang="en">
          <p className="mb-2 text-center font-bold uppercase">Night markets</p>
          <p>Night markets are often busiest after 8 p.m. Many students work there part-time, <mark className="bg-ice-gold-200">not only for the money but also to practise speaking English</mark> with tourists.</p>
          <p className="mt-2 max-sm:hidden">Shop owners say these young workers learn to listen carefully and answer politely.</p>
        </div>
        <div className="overflow-hidden p-3.5 font-paper text-[0.82rem] leading-snug text-[#17171c] sm:p-5 sm:text-[1.02rem]" lang="en">
          <p className="font-bold">Question 23. Why do many students work at night markets?</p>
          <ul className="mt-3 grid gap-2">
            {['To meet their classmates', 'To earn money and practise English', 'To avoid their homework', 'To learn how to cook'].map((option, index) => (
              <li className="flex items-center gap-2" key={option}>
                <Bubble className="font-sans" on={index === 1 ? 'navy' : undefined} size="1.45rem">{'ABCD'[index]}</Bubble> {option}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-1 border-t border-ice-line px-3 py-2.5 sm:gap-1.5">
        {QUESTIONS.map((number) => (
          <Bubble className={`not-data-on:text-ice-navy/70 ${number > 24 ? 'max-sm:hidden' : ''}`} key={number} on={number === 23 ? 'gold' : number < 23 ? 'navy' : undefined} size="1.38rem">{number}</Bubble>
        ))}
      </div>
    </Window>
  )
}

export function ResultScreen() {
  return (
    <Window bar={<><span>Kết quả</span><span className="font-medium text-white/80">Nộp lúc 20:47</span></>}>
      <div className="grid flex-1 content-center items-center gap-6 p-5 sm:grid-cols-[auto_1fr] sm:gap-9 sm:p-8">
        <div className="relative mx-auto size-36 sm:size-56">
          <svg className="size-full -rotate-90" viewBox="0 0 120 120">
            <circle cx="60" cy="60" fill="none" r="52" stroke="var(--color-ice-sky)" strokeWidth="13" />
            <circle cx="60" cy="60" fill="none" pathLength="100" r="52" stroke="var(--color-ice-gold)" strokeDasharray="77.5 100" strokeWidth="13" />
          </svg>
          <p className="absolute inset-0 grid place-content-center text-center">
            <span className="text-4xl font-extrabold tracking-tight text-ice-navy sm:text-6xl">7,75</span>
            <span className="text-sm font-semibold sm:text-lg">31/40 câu</span>
          </p>
        </div>
        <div>
          <p className="font-bold text-ice-navy sm:text-xl">Thời gian từng phần</p>
          <ul className="mt-3 grid gap-3 sm:mt-5 sm:gap-5">
            {TIMES.map((part) => (
              <li key={part.label}>
                <p className="flex justify-between text-sm font-semibold sm:text-lg"><span>{part.label}</span><span className="tabular-nums">{part.spent}</span></p>
                <span className="mt-1.5 block h-2.5 rounded-full bg-ice-sky sm:h-3.5"><span className={`block h-full rounded-full ${part.slow ? 'bg-ice-wrong-bright' : 'bg-ice-blue'}`} style={{ width: `${part.width}%` }} /></span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Window>
  )
}

export function ExplainScreen() {
  return (
    <Window bar={<><span>Xem lại câu 17</span><span className="font-medium text-white/80">Rút gọn mệnh đề</span></>}>
      <div className="flex-1 content-center p-5 sm:p-8">
        <p className="font-paper text-[1.02rem] font-bold leading-relaxed text-[#17171c] sm:text-[1.6rem]" lang="en">The workshop, ______ by two former students, will take place this Sunday.</p>
        <ul className="mt-4 grid gap-2 font-paper text-[0.98rem] sm:mt-6 sm:grid-cols-2 sm:gap-4 sm:text-[1.4rem]" lang="en">
          <li className="flex items-center gap-2.5 rounded-lg bg-ice-right-soft px-3 py-2 text-[#17171c]"><Bubble className="font-sans" on="right" size="1.7rem">B</Bubble> led</li>
          <li className="flex items-center gap-2.5 rounded-lg bg-ice-wrong-soft px-3 py-2 text-[#17171c]"><Bubble className="font-sans" on="wrong" size="1.7rem">C</Bubble> leading</li>
        </ul>
        <div className="mt-5 border-l-4 border-ice-gold pl-4 sm:mt-8 sm:border-l-8 sm:pl-6">
          <p className="font-bold text-ice-navy sm:text-2xl">Vì sao là B?</p>
          <p className="mt-1 text-[0.95rem] leading-relaxed sm:mt-2 sm:text-xl">Buổi học được dẫn dắt nên dùng thể bị động: which is led rút gọn thành led.</p>
        </div>
      </div>
    </Window>
  )
}

export function ProgressScreen() {
  const x = (index) => 24 + index * 70.4
  const y = (score) => 176 - ((score - 4.5) / 4) * 150
  const points = SCORES.map((score, index) => `${x(index)},${y(score)}`)
  return (
    <Window bar={<><span>Góc học tập</span><span className="font-medium text-white/80">Tuần này: 2/2 đề</span></>}>
      <div className="flex-1 content-center p-5 sm:px-7 sm:py-4">
        <p className="font-bold text-ice-navy">Điểm 6 đề gần nhất</p>
        <svg className="mt-2 h-auto max-h-[17rem] w-full" viewBox="0 0 400 200">
          <path d="M8 176H392M8 126H392M8 76H392M8 26H392" stroke="var(--color-ice-line)" strokeWidth="1" />
          <polygon fill="var(--color-ice-gold)" opacity="0.22" points={`${x(0)},176 ${points.join(' ')} ${x(5)},176`} />
          <polyline fill="none" points={points.join(' ')} stroke="var(--color-ice-navy)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" />
          {SCORES.map((score, index) => (
            <g key={index}>
              <circle cx={x(index)} cy={y(score)} fill={index === 5 ? 'var(--color-ice-gold)' : '#fff'} r={index === 5 ? 9 : 6} stroke="var(--color-ice-navy)" strokeWidth="3" />
              <text fill="var(--color-ice-navy)" fontSize="15" fontWeight="700" textAnchor="middle" x={x(index)} y={y(score) - 16}>{String(score).replace('.', ',')}</text>
            </g>
          ))}
        </svg>
        <p className="mt-2 flex items-center gap-3 rounded-xl bg-ice-gold-50 px-4 py-3 font-semibold text-ice-navy"><Icon className="text-ice-gold-700" name="target" /> Nên ôn tiếp: Sắp xếp câu</p>
      </div>
    </Window>
  )
}
