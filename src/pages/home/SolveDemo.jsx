import { useEffect, useRef, useState } from 'react'
import { Mascot } from '../../components/Brand'
import { Icon } from '../../components/Icon'
import { Bubble, Button } from '../../components/ui'

const STEP_MS = 4200

// Mỗi bước tô một phần của câu và gạch bớt những đáp án đã loại được.
const STEPS = [
  { title: 'Tìm động từ chính', mark: 'verb', out: ['A'], text: 'Câu đã có “will take place”. Chỗ trống không thể thêm một động từ chia thì nữa, nên loại “is led”.' },
  { title: 'Nhìn hai dấu phẩy', mark: 'clause', out: ['A'], text: 'Phần nằm giữa hai dấu phẩy chỉ nói thêm về “The workshop”. Đây là mệnh đề quan hệ rút gọn.' },
  { title: 'Nhìn chữ “by”', mark: 'by', out: ['A', 'C', 'D'], text: 'Buổi học được dẫn dắt bởi hai cựu học sinh, nghĩa bị động. “Leading” và “to lead” mang nghĩa chủ động, loại cả hai.' },
  { title: 'Chọn, rồi nhớ dấu hiệu', mark: 'answer', out: ['A', 'C', 'D'], text: '“Which is led by” rút gọn thành “led by”. Lần sau gặp danh từ, dấu phẩy, chỗ trống rồi tới “by”, em nghĩ tới V3 trước.' },
]
const OPTIONS = [['A', 'is led'], ['B', 'led'], ['C', 'leading'], ['D', 'to lead']]

const Mark = ({ on, children }) => <span className={`rounded-sm box-decoration-clone transition-colors duration-500 ${on ? 'bg-ice-gold-300' : ''}`}>{children}</span>

/** Gỡ một câu từng bước ngay trên trang, để em thấy kiểu chữa bài trước khi quyết định học thử. */
export function SolveDemo() {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const boxRef = useRef(null)
  const touchedRef = useRef(false)
  const { mark, out } = STEPS[step]
  const solved = mark === 'answer'

  // Tự chạy khi em cuộn tới, dừng hẳn ở bước cuối hoặc ngay khi em tự bấm.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { if (!touchedRef.current) setPlaying(entry.isIntersecting) }, { threshold: 0.45 })
    observer.observe(boxRef.current)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!playing || step === STEPS.length - 1) return undefined
    const timer = window.setTimeout(() => setStep(step + 1), STEP_MS)
    return () => window.clearTimeout(timer)
  }, [playing, step])

  function choose(next) {
    touchedRef.current = true
    setPlaying(false)
    setStep(next)
  }

  return (
    <section aria-labelledby="solve-title" className="bg-ice-gold py-14 sm:py-24">
      <div className="shell">
        <div className="flex items-end justify-between gap-8" data-reveal>
          <div className="max-w-4xl">
            <h2 className="display-2" id="solve-title">Chữa bài là chỉ cách nghĩ, không phải đọc đáp án</h2>
            <p className="mt-4 max-w-xl text-lg font-medium leading-relaxed text-ice-navy sm:text-xl">Câu này rất dễ chọn nhầm “leading”. ICE gỡ nó trong bốn bước.</p>
          </div>
          <Mascot className="-mb-24 h-64 w-auto max-lg:hidden" pose="chitay" sizes="24rem" />
        </div>

        <div className="sheet relative mt-8 grid gap-6 p-5 sm:mt-12 sm:p-9 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14" data-reveal ref={boxRef}>
          <div className="self-center">
            <p className="font-paper text-[1.35rem] font-bold leading-relaxed text-[#17171c] sm:text-[1.9rem]" lang="en">
              The workshop, <Mark on={mark === 'clause'}><span className={`inline-block min-w-16 border-b-2 border-ice-navy text-center leading-none transition-colors sm:min-w-24 ${solved ? 'text-ice-right' : 'text-transparent'}`}>led</span> <Mark on={mark === 'by'}>by</Mark> two former students</Mark>, <Mark on={mark === 'verb'}>will take place</Mark> this Sunday.
            </p>
            <ul className="mt-6 grid grid-cols-2 gap-2.5 font-paper text-lg sm:gap-3 sm:text-2xl" lang="en">
              {OPTIONS.map(([letter, text]) => {
                const gone = out.includes(letter)
                const right = solved && letter === 'B'
                return (
                  <li className={`flex items-center gap-2.5 rounded-xl border-2 px-3 py-2.5 transition duration-500 sm:px-4 ${right ? 'border-ice-right bg-ice-right-soft' : gone ? 'border-transparent bg-ice-mist text-ice-muted line-through' : 'border-ice-line text-[#17171c]'}`} key={letter}>
                    <Bubble className="font-sans" on={right ? 'right' : undefined} size="1.8rem">{letter}</Bubble> {text}
                  </li>
                )
              })}
            </ul>
          </div>
          <ol className="grid content-start gap-1">
            {STEPS.map((item, index) => {
              const open = index === step
              return (
                <li key={item.title}>
                  <button aria-expanded={open} className="flex min-h-12 w-full items-center gap-3 rounded-xl text-left text-lg font-bold text-ice-navy hover:text-ice-blue" onClick={() => choose(index)} type="button">
                    <Bubble on={index < step ? 'navy' : open ? 'gold' : undefined} size="2rem">{index < step ? <Icon name="check" size="0.95rem" strokeWidth={3.5} /> : index + 1}</Bubble>
                    {item.title}
                  </button>
                  <div className={`grid transition-[grid-template-rows,opacity] duration-500 ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0'}`} inert={!open}>
                    <p className="overflow-hidden pl-11 leading-relaxed"><span className="block pb-3">{item.text}</span></p>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6" data-reveal>
          <Button size="lg" to="/giu-cho" variant="navy">Học thử một buổi chữa</Button>
          <p className="max-w-md font-medium leading-snug text-ice-navy">Miễn phí. Em thi trọn một đề, rồi vào buổi online nghe chữa và hỏi thầy.</p>
        </div>
      </div>
    </section>
  )
}
