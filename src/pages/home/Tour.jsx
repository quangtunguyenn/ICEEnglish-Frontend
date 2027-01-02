import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../../components/Icon'
import { Button, FoldEdge } from '../../components/ui'
import { EXAM } from '../../config/site'
import { TOTAL_WORDS } from '../../content/vocabulary/topics'
import { ExamScreen, ExplainScreen, ProgressScreen, ResultScreen } from './TourScreens'

const STEPS = [
  {
    title: 'Vào phòng thi',
    text: `Đủ ${EXAM.questions} câu trong ${EXAM.minutes} phút, bài đọc một bên, câu hỏi một bên. Làm vài đề là quen tay, vào phòng thi thật bớt run.`,
    Screen: ExamScreen,
  },
  {
    title: 'Nộp là có điểm',
    text: 'Biết ngay đúng mấy câu và phần nào ngốn nhiều giờ nhất, để đề sau chia thời gian khôn hơn.',
    Screen: ResultScreen,
  },
  {
    title: 'Sai câu nào, hiểu câu đó',
    text: 'Đề luyện tập có đáp án, bản dịch bài đọc và lý do chọn. Đọc xong là biết mình dính bẫy gì.',
    Screen: ExplainScreen,
  },
  {
    title: 'Thấy mình tiến bộ',
    text: 'Điểm từng đề được lưu lại, kèm dạng bài em nên ôn tiếp. Từ mới và câu sai tự quay lại hỏi em đúng lúc sắp quên.',
    Screen: ProgressScreen,
  },
]

const TOOLS = [
  { to: '/tu-vung', icon: 'cards', label: `${TOTAL_WORDS.toLocaleString('vi-VN')} từ, chia màn như leo núi` },
  { to: '/doc-hieu', icon: 'book', label: '40 chuyện thật, soi bẫy đọc hiểu' },
  { to: '/cach-lam-bai', icon: 'target', label: 'Cách làm từng dạng' },
  { to: '/lo-trinh', icon: 'flag', label: 'Lộ trình tới ngày thi' },
]

export function Tour() {
  const [active, setActive] = useState(0)
  const listRef = useRef(null)

  useEffect(() => {
    const steps = listRef.current?.children
    if (!steps) return undefined
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) setActive([...steps].indexOf(entry.target))
      }),
      { rootMargin: '-48% 0px -48% 0px' },
    )
    for (const step of steps) observer.observe(step)
    return () => observer.disconnect()
  }, [])

  return (
    <section aria-labelledby="tour-title" className="on-navy relative bg-ice-navy pb-[clamp(5rem,10vw,9rem)] pt-16 text-white sm:pt-28">
      <div className="shell">
        <div className="max-w-2xl" data-reveal>
          <h2 className="display-2 text-white" id="tour-title">Tự luyện ở nhà,<br />miễn phí hết</h2>
          <p className="lead mt-4 text-white/85">Bốn điều diễn ra trong một lần làm đề trên website. Số liệu trong hình là minh họa.</p>
        </div>
        <div className="mt-9 grid lg:mt-0 lg:grid-cols-[0.72fr_1.28fr] lg:gap-16">
          <ol aria-label="Một lần làm đề" className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-10 [scrollbar-width:none] lg:mx-0 lg:block lg:overflow-visible lg:p-0" ref={listRef} tabIndex={0}>
            {STEPS.map(({ title, text, Screen }, index) => (
              <li
                className={`flex w-[86vw] max-w-md shrink-0 snap-start flex-col transition-opacity duration-500 lg:min-h-[64vh] lg:w-auto lg:justify-center ${index === active ? '' : 'lg:opacity-65'}`}
                key={title}
              >
                <h3 className="display-3 text-white">{title}</h3>
                <p className="lead mt-3 text-white/85">{text}</p>
                <div aria-hidden="true" className="mt-auto h-[21.5rem] pt-6 lg:hidden"><Screen /></div>
              </li>
            ))}
          </ol>
          <div aria-hidden="true" className="hidden lg:block">
            <div className="sticky top-[calc(50vh-12rem)] h-[28rem] [perspective:90rem]">
              <div className="relative h-full" data-tour-device>
                {STEPS.map(({ title, Screen }, index) => (
                  <div
                    className={`absolute inset-0 transition duration-500 ease-out ${
                      index === active ? '' : index < active ? '-translate-y-10 scale-95 opacity-0' : 'translate-y-16 opacity-0'
                    }`}
                    key={title}
                  >
                    <Screen />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-6 lg:mt-4 lg:flex-row lg:items-center lg:gap-10">
          <Button className="shrink-0" size="lg" to="/luyen-de">Vào làm đề miễn phí</Button>
          <ul className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
            {TOOLS.map((tool) => (
              <li key={tool.to}><Link className="inline-flex min-h-11 items-center gap-2.5 font-semibold text-white/85 hover:text-ice-gold" to={tool.to}><Icon className="text-ice-gold" name={tool.icon} /> {tool.label}</Link></li>
            ))}
          </ul>
        </div>
      </div>
      <FoldEdge className="text-ice-mist" />
    </section>
  )
}
