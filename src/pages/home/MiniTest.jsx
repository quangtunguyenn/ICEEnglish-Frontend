import { useEffect, useRef, useState } from 'react'
import { Mascot } from '../../components/Brand'
import { Icon } from '../../components/Icon'
import { Bubble, Button } from '../../components/ui'
import { miniTest } from '../../config/miniTest'
import { track } from '../../services/analytics'

const LETTERS = ['A', 'B', 'C', 'D']

function getVerdict(score, missed) {
  if (score === miniTest.length) return { title: 'Trọn 5 câu!', text: 'Nền của bạn chắc. Giờ thử cả đề 40 câu trong 50 phút xem giữ được phong độ không.' }
  const skills = missed.map((question) => question.skill.toLocaleLowerCase('vi-VN')).join(', ')
  if (score >= 3) return { title: `${score}/5, khá đấy!`, text: `Chỗ còn hổng: ${skills}. Đây là các dạng lặp lại ở mọi đề, vá được là lên điểm.` }
  if (score >= 1) return { title: `${score}/5, còn nhiều chỗ để lên điểm`, text: `Bạn đang hổng: ${skills}. Sai theo dạng thì ôn theo dạng, không phải học lại từ đầu.` }
  return { title: 'Chưa trúng câu nào, không sao cả', text: 'Có bạn vào ICE khi đang 4,6 điểm và giữa kỳ 1 được 7. Quan trọng là bắt đầu từ đúng chỗ hổng.' }
}

export function MiniTest() {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState([])
  const panelRef = useRef(null)
  const movedRef = useRef(false)
  const finished = index >= miniTest.length
  const question = miniTest[index]
  const picked = answers[index]
  const score = answers.filter((answer, position) => answer === miniTest[position].answer).length

  // Sang câu mới thì đưa người dùng bàn phím và trình đọc màn hình về đầu câu hỏi.
  useEffect(() => {
    if (movedRef.current) panelRef.current?.focus({ preventScroll: true })
  }, [index])

  function choose(letter) {
    if (picked) return
    if (index === 0) track('mini_test_started')
    setAnswers((current) => [...current, letter])
  }

  function next() {
    movedRef.current = true
    if (index === miniTest.length - 1) track('mini_test_finished', { score })
    setIndex(index + 1)
    const top = panelRef.current?.getBoundingClientRect().top ?? 0
    if (top < 80) panelRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  const pose = finished
    ? (score >= 3 ? 'anmung' : 'chitay')
    : !picked ? 'suynghi' : picked === question.answer ? 'anmung' : 'soc'
  const missed = miniTest.filter((item, position) => answers[position] !== item.answer)
  const verdict = getVerdict(score, missed)

  return (
    <section aria-labelledby="mini-test-title" className="scroll-mt-4 pb-16 pt-8 sm:pb-28 sm:pt-14" id="thu-suc">
      <div className="shell grid gap-x-14 gap-y-8 lg:grid-cols-[0.78fr_1.22fr]">
        <div className="flex flex-col">
          <h2 className="display-2" id="mini-test-title">5 câu, biết ngay mình hổng ở đâu</h2>
          <p className="lead mt-4 max-w-md">
            Đúng dạng đề tốt nghiệp THPT. Chọn đáp án là thấy đúng sai và lý do, không phải chờ chấm.
          </p>
          <ol aria-label="Tiến độ" className="mt-6 flex gap-2.5">
            {miniTest.map((item, position) => {
              const answer = answers[position]
              const on = answer ? (answer === item.answer ? 'right' : 'wrong') : position === index ? 'gold' : undefined
              return (
                <li key={item.skill}>
                  <Bubble on={on} size="2.6rem">
                    {answer ? <Icon name={answer === item.answer ? 'check' : 'close'} size="1.2rem" strokeWidth={3} /> : position + 1}
                  </Bubble>
                </li>
              )
            })}
          </ol>
          <Mascot className="animate-pop mt-auto hidden h-64 w-auto self-start pt-6 lg:block" key={pose} pose={pose} sizes="24rem" />
        </div>

        <div className="relative self-start">
          <div aria-hidden="true" className="sheet absolute inset-0 rotate-[1.6deg] bg-ice-gold-100" />
          <div className="sheet sheet-marks scroll-mt-20 px-5 py-6 pl-9 outline-none sm:p-9 sm:pl-13" ref={panelRef} tabIndex={-1}>
            {finished ? (
              <div className="animate-rise">
                <Mascot className="h-32 w-auto lg:hidden" pose={pose} sizes="14rem" />
                <h3 className="display-3 mt-3 lg:mt-0">{verdict.title}</h3>
                <p className="lead mt-3">{verdict.text}</p>
                <ul className="mt-6 grid gap-2 sm:grid-cols-2">
                  {miniTest.map((item, position) => {
                    const right = answers[position] === item.answer
                    return (
                      <li className="flex items-center gap-3 font-semibold" key={item.skill}>
                        <Bubble on={right ? 'right' : 'wrong'} size="1.75rem">
                          <Icon name={right ? 'check' : 'close'} size="0.95rem" strokeWidth={3.5} />
                        </Bubble>
                        {item.skill}
                        <span className="sr-only">{right ? 'đúng' : 'sai'}</span>
                      </li>
                    )
                  })}
                </ul>
                <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                  <Button size="lg" to="/luyen-de">Làm đề 40 câu miễn phí</Button>
                  <Button size="lg" to="/#tu-van" variant="white">Nhận tư vấn</Button>
                </div>
              </div>
            ) : (
              <div className="animate-fade" key={index}>
                <p className="font-bold">Câu {index + 1} <span className="font-medium text-ice-muted">/ {miniTest.length} · {question.skill}</span></p>
                <div className="mt-4 font-paper text-[1.18rem] leading-relaxed text-[#17171c] sm:text-[1.32rem]" lang="en">
                  {question.passage && <p className="mb-4">{question.passage}</p>}
                  <p className="font-bold" lang={question.lines ? 'vi' : undefined}>{question.prompt}</p>
                  {question.lines && <ul className="mt-3 grid gap-1.5">{question.lines.map((line) => <li key={line}>{line}</li>)}</ul>}
                </div>
                <div className={`mt-5 grid gap-2.5 ${question.passage ? '' : 'sm:grid-cols-2'}`}>
                  {LETTERS.map((letter) => {
                    const isAnswer = letter === question.answer
                    const on = picked && (isAnswer ? 'right' : letter === picked ? 'wrong' : undefined)
                    return (
                      <button
                        aria-pressed={picked === letter}
                        className={`flex min-h-14 items-center gap-3 rounded-xl border-2 px-3 py-2 text-left font-paper text-[1.12rem] leading-snug text-[#17171c] transition-colors sm:text-[1.2rem] ${
                          on === 'right' ? 'border-ice-right bg-ice-right-soft'
                            : on === 'wrong' ? 'border-ice-wrong bg-ice-wrong-soft'
                              : picked ? 'border-ice-line/70 opacity-60' : 'border-ice-line bg-white hover:border-ice-navy hover:bg-ice-gold-50'
                        }`}
                        disabled={Boolean(picked)}
                        key={letter}
                        onClick={() => choose(letter)}
                        type="button"
                      >
                        <Bubble className="font-sans" on={on} size="2.1rem">{letter}</Bubble>
                        <span lang="en">{question.options[letter]}</span>
                      </button>
                    )
                  })}
                </div>
                <div aria-live="polite">
                  {picked && (
                    <div className="animate-rise mt-5 border-t-2 border-dashed border-ice-line pt-5">
                      <p className={`text-lg font-extrabold ${picked === question.answer ? 'text-ice-right' : 'text-ice-wrong'}`}>
                        {picked === question.answer ? 'Đúng rồi!' : `Chưa đúng, đáp án là ${question.answer}`}
                      </p>
                      <p className="mt-1.5 leading-relaxed text-ice-text">{question.explanation}</p>
                      <Button className="mt-5 w-full sm:w-auto" onClick={next} variant="navy">
                        {index === miniTest.length - 1 ? 'Xem kết quả' : 'Câu tiếp theo'} <Icon name="arrowRight" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
