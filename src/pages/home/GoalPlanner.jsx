import { useState } from 'react'
import { ScorePicker } from '../../components/ScorePicker'
import { Icon } from '../../components/Icon'
import { Bubble, Button } from '../../components/ui'
import { COURSE, countExamsLeft, EXAM } from '../../config/site'
import { useNow } from '../../hooks/useNow'

const CURRENT = [3, 4, 5, 6, 7, 8, 9]
const TARGETS = [5, 6, 7, 8, 9, 10]
const POINTS_PER_QUESTION = 10 / EXAM.questions
const QUESTIONS = Array.from({ length: EXAM.questions }, (_, index) => index + 1)

/** Đổi điểm thành số câu cần đúng thêm: mục tiêu nhìn thấy được thì đỡ sợ. */
export function GoalPlanner({ target, onTarget }) {
  const now = useNow()
  const [current, setCurrent] = useState(5)
  const right = Math.round(current / POINTS_PER_QUESTION)
  const goal = Math.round(target / POINTS_PER_QUESTION)
  const missing = Math.max(0, goal - right)
  const examsLeft = now === null ? 0 : countExamsLeft(now)
  const examsPerQuestion = examsLeft ? Math.floor(examsLeft / Math.max(1, missing)) : 0

  function changeCurrent(score) {
    setCurrent(score)
    if (target <= score) onTarget(Math.min(10, score + 1))
  }

  return (
    <section aria-labelledby="goal-title" className="py-16 sm:py-28" id="muc-tieu">
      <div className="shell">
        <div className="max-w-3xl" data-reveal>
          <h2 className="display-2" id="goal-title">Thêm 1 điểm là đúng thêm 4 câu</h2>
          <p className="lead mt-4">Đề có {EXAM.questions} câu, mỗi câu 0,25 điểm. Chọn điểm của em để xem mục tiêu còn cách mấy câu.</p>
        </div>

        <div className="mt-10 grid items-start gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div className="grid gap-8" data-reveal>
            <ScorePicker label="Điểm tiếng Anh hiện tại" name="goal-current" onChange={changeCurrent} value={current} values={CURRENT} />
            <ScorePicker disabledBelow={current} label="Điểm em muốn đạt" name="goal-target" onChange={onTarget} value={target} values={TARGETS} />
            <div aria-live="polite" className="border-l-8 border-ice-gold pl-5">
              <p className="display-3 text-ice-navy">Còn thiếu {missing} câu</p>
              {examsLeft > 0 && (
                <p className="mt-2 leading-relaxed">
                  Với nhịp {COURSE.examsPerWeek} đề mỗi tuần, từ nay tới ngày thi em luyện được khoảng <strong className="text-ice-navy">{examsLeft} đề</strong>.
                  {examsPerQuestion >= 1
                    ? ` Cứ ${examsPerQuestion} đề, em chỉ cần sửa dứt điểm 1 câu hay sai.`
                    : ' Thời gian khá gấp, nên bắt đầu ngay từ phần dễ lấy điểm.'}
                </p>
              )}
            </div>
            <div><Button size="lg" to="/#tu-van">Hỏi ICE cách lên {target} điểm <Icon name="arrowRight" /></Button></div>
          </div>

          <div data-reveal="0.1">
            <div aria-label={`Phiếu ${EXAM.questions} câu: đang đúng khoảng ${right} câu, cần đúng thêm ${missing} câu`} className="sheet px-4 py-6 sm:px-8 sm:py-8" role="img">
              <div aria-hidden="true">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold sm:text-base">
                  <span className="flex items-center gap-2"><Bubble on="navy" size="1.1rem" /> Đang đúng {right} câu</span>
                  <span className="flex items-center gap-2"><Bubble on="gold" size="1.1rem" /> Cần thêm {missing} câu</span>
                </div>
                <div className="mt-6 grid grid-cols-8 justify-items-center gap-y-2.5 sm:grid-cols-10 sm:gap-y-3">
                  {QUESTIONS.map((number) => {
                    const on = number <= right ? 'navy' : number <= goal ? 'gold' : undefined
                    return (
                      <Bubble
                        className="not-data-on:text-ice-navy/70"
                        key={number}
                        on={on}
                        style={{ transitionDelay: `${on === 'gold' ? (number - right) * 28 : 0}ms`, '--bubble': 'clamp(1.95rem, 8.6vw, 2.75rem)' }}
                      >
                        {number}
                      </Bubble>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
