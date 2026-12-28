import { CourseStrip } from '../components/CourseStrip'
import { Icon } from '../components/Icon'
import { Bubble, Button, PageHeader } from '../components/ui'
import { EXAM } from '../config/site'
import { EXAM_MINUTES_SPARE, STRATEGIES } from '../config/strategies'
import { useGuestMode } from '../hooks/useGuestMode'

const LETTERS = ['A', 'B', 'C', 'D']
const TONES = ['bg-ice-navy text-white', 'bg-ice-gold text-ice-navy', 'bg-ice-blue text-white', 'bg-ice-gold-200 text-ice-navy', 'bg-ice-navy text-white']

/** 50 phút chia cho từng dạng, độ dài mỗi đoạn đúng tỉ lệ số phút. */
function TimeBudget() {
  return (
    <section aria-labelledby="time-title" className="panel p-5 sm:p-8">
      <h2 className="text-xl font-bold" id="time-title">Chia {EXAM.minutes} phút thế nào?</h2>
      <p className="mt-1 leading-relaxed text-ice-muted">Đây là mốc gợi ý. Phần dễ làm nhanh để dành thời gian cho bài đọc dài, chừa {EXAM_MINUTES_SPARE} phút soát lại.</p>
      <ol className="mt-5 grid gap-2 sm:flex sm:gap-1">
        {STRATEGIES.map((item, index) => (
          <li className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 sm:flex-col sm:items-start sm:justify-start sm:gap-0 sm:px-3 ${TONES[index]}`} key={item.id} style={{ flexGrow: item.minutes, flexBasis: 0 }}>
            <strong className="whitespace-nowrap text-lg tabular-nums sm:order-first">{item.minutes} phút</strong>
            <a className="py-1 leading-snug underline decoration-transparent underline-offset-4 hover:decoration-current" href={`#${item.id}`}>{item.title}</a>
            <span className="shrink-0 whitespace-nowrap text-sm opacity-85 sm:mt-1">{item.questions} câu</span>
          </li>
        ))}
        <li className="flex items-center justify-between gap-3 rounded-xl bg-ice-sky px-4 py-3 text-ice-navy sm:flex-col sm:items-start sm:justify-start sm:gap-0 sm:px-3" style={{ flexGrow: EXAM_MINUTES_SPARE, flexBasis: 0 }}>
          <strong className="text-lg tabular-nums">{EXAM_MINUTES_SPARE} phút</strong><span className="leading-snug">Soát lại</span>
        </li>
      </ol>
    </section>
  )
}

function Strategy({ item, index }) {
  return (
    <section aria-labelledby={`${item.id}-title`} className="panel scroll-mt-24 p-5 sm:p-9" id={item.id}>
      <p className="font-semibold text-ice-gold-700">{item.questions} câu, {(item.questions * 0.25).toLocaleString('vi-VN')} điểm, khoảng {item.minutes} phút</p>
      <h2 className="display-3 mt-1" id={`${item.id}-title`}>{index + 1}. {item.title}</h2>
      <p className="mt-2 max-w-3xl leading-relaxed">{item.goal}</p>
      <div className="mt-6 grid gap-x-12 gap-y-8 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <h3 className="text-lg font-bold">Làm theo thứ tự này</h3>
          <ol className="mt-3 grid gap-3.5">
            {item.steps.map((step, position) => (
              <li className="flex gap-3 leading-relaxed" key={step}><Bubble on="gold" size="1.9rem">{position + 1}</Bubble><span className="min-w-0 flex-1 pt-0.5">{step}</span></li>
            ))}
          </ol>
          <h3 className="mt-7 text-lg font-bold">Bẫy hay gặp</h3>
          <ul className="mt-3 grid gap-3">
            {item.traps.map((trap) => (
              <li className="flex gap-3 leading-relaxed" key={trap}><Icon className="mt-1 text-ice-wrong" name="flag" /><span className="min-w-0 flex-1">{trap}</span></li>
            ))}
          </ul>
        </div>
        <div className="sheet self-start px-5 py-6 sm:px-7">
          <p className="font-bold">Thử một câu</p>
          <p className="mt-2 font-paper text-[1.12rem] font-bold leading-relaxed text-[#17171c]">{item.example.question}</p>
          <ul className="mt-3 grid gap-2">
            {item.example.options.map((option, position) => (
              <li className="flex items-center gap-3 font-paper text-[1.08rem] text-[#17171c]" key={option}><Bubble className="font-sans" size="1.8rem">{LETTERS[position]}</Bubble>{option}</li>
            ))}
          </ul>
          <details className="group mt-4 border-t-2 border-dashed border-ice-line pt-3">
            <summary className="flex min-h-11 list-none items-center gap-2 font-bold text-ice-blue [&::-webkit-details-marker]:hidden">Xem đáp án <Icon className="transition-transform group-open:rotate-180" name="chevronDown" /></summary>
            <p className="leading-relaxed text-ice-text"><strong className="text-ice-right">{LETTERS[item.example.answer]}.</strong> {item.example.why}</p>
          </details>
        </div>
      </div>
    </section>
  )
}

export function StrategiesPage() {
  const guest = useGuestMode()
  return (
    <div className="shell pb-16">
      <PageHeader
        description={`Đề ${EXAM.questions} câu chỉ có năm dạng. Biết dạng nào hỏi gì, làm theo thứ tự nào thì đỡ mất điểm oan.`}
        title={`Cách làm từng phần đề tiếng Anh THPT ${EXAM.year}`}
      />
      <TimeBudget />
      <div className="mt-5 grid gap-5">
        {STRATEGIES.map((item, index) => <Strategy index={index} item={item} key={item.id} />)}
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button to="/luyen-de">Áp dụng ngay vào một đề</Button>
        <Button to="/lo-trinh" variant="white">Lập lộ trình của mình</Button>
      </div>
      {guest && <CourseStrip title="Đọc cách làm mới là một nửa. Nửa còn lại là có người sửa." />}
    </div>
  )
}
