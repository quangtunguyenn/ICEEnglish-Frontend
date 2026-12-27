import { useEffect, useRef, useState } from 'react'
import { Button, FoldEdge } from '../../components/ui'
import { EXAM } from '../../config/site'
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
    title: 'Thấy mình lên điểm',
    text: 'Điểm từng đề được lưu thành đường đi lên, kèm dạng bài bạn nên ôn tiếp.',
    Screen: ProgressScreen,
  },
]

export function Tour() {
  const [active, setActive] = useState(0)
  const listRef = useRef(null)

  useEffect(() => {
    const steps = listRef.current?.children
    if (!steps || !('IntersectionObserver' in window)) return undefined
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
          <h2 className="display-2 text-white" id="tour-title">Làm đề ở ICE thì khác gì làm đề giấy?</h2>
          <p className="lead mt-4 text-white/85">Bốn điều diễn ra trong một lần làm đề trên website. Số liệu trong hình là minh họa.</p>
        </div>
        <div className="mt-9 grid lg:mt-0 lg:grid-cols-[0.72fr_1.28fr] lg:gap-16">
          <ol className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-10 [scrollbar-width:none] lg:mx-0 lg:block lg:overflow-visible lg:p-0" ref={listRef}>
            {STEPS.map(({ title, text, Screen }, index) => (
              <li
                className={`flex w-[86vw] max-w-md shrink-0 snap-start flex-col transition-opacity duration-500 lg:min-h-[64vh] lg:w-auto lg:justify-center ${index === active ? '' : 'lg:opacity-35'}`}
                key={title}
              >
                <h3 className="display-3 text-white">{title}</h3>
                <p className="lead mt-3 text-white/85">{text}</p>
                <div aria-hidden="true" className="mt-auto h-[21.5rem] pt-6 lg:hidden"><Screen /></div>
              </li>
            ))}
          </ol>
          <div aria-hidden="true" className="hidden lg:block">
            <div className="sticky top-[calc(50vh-14rem)] h-[28rem] [perspective:90rem]">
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
        <div className="lg:mt-4">
          <Button size="lg" to="/luyen-de">Vào làm đề miễn phí</Button>
        </div>
      </div>
      <FoldEdge className="text-ice-gold" />
    </section>
  )
}
