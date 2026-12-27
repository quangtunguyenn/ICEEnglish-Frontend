import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { Bubble, Button } from '../../components/ui'
import { COURSE, countExamsLeft, EXAM } from '../../config/site'
import { useNow } from '../../hooks/useNow'

const CURRENT = [3, 4, 5, 6, 7, 8, 9]
const TARGETS = [5, 6, 7, 8, 9, 10]
const POINTS_PER_QUESTION = 10 / EXAM.questions
const QUESTIONS = Array.from({ length: EXAM.questions }, (_, index) => index + 1)

function ScorePicker({ label, name, values, value, disabledBelow = 0, onChange }) {
  return (
    <fieldset>
      <legend className="mb-3 font-bold text-ice-navy">{label}</legend>
      <div className="flex gap-1.5 sm:gap-2.5">
        {values.map((score) => {
          const disabled = score <= disabledBelow
          return (
            <label
              className={`bubble has-checked:border-ice-gold has-checked:bg-ice-gold has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ice-blue ${disabled ? 'opacity-35' : 'hover:bg-ice-gold-100'}`}
              key={score}
              style={{ '--bubble': 'clamp(2.35rem, 11.2vw, 2.9rem)' }}
            >
              <input
                checked={score === value}
                className="sr-only"
                disabled={disabled}
                name={name}
                onChange={() => onChange(score)}
                type="radio"
                value={score}
              />
              {score}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

/** Đổi điểm thành số câu cần đúng thêm: mục tiêu nhìn thấy được thì đỡ sợ. */
export function GoalPlanner({ target, onTarget }) {
  const now = useNow()
  const [current, setCurrent] = useState(5)
  const right = Math.round(current / POINTS_PER_QUESTION)
  const goal = Math.round(target / POINTS_PER_QUESTION)
  const missing = Math.max(0, goal - right)
  const examsLeft = now === null ? null : countExamsLeft(now)
  const examsPerQuestion = examsLeft ? Math.floor(examsLeft / Math.max(1, missing)) : 0

  function changeCurrent(score) {
    setCurrent(score)
    if (target <= score) onTarget(Math.min(10, score + 1))
  }

  return (
    <section aria-labelledby="goal-title" className="scroll-mt-4 bg-white py-16 sm:py-28" id="muc-tieu">
      <div className="shell">
        <div className="max-w-3xl" data-reveal>
          <h2 className="display-2" id="goal-title">Thêm 1 điểm là đúng thêm 4 câu</h2>
          <p className="lead mt-4">
            Đề có {EXAM.questions} câu, mỗi câu 0,25 điểm. Chọn điểm của bạn để xem mục tiêu còn cách mấy câu.
          </p>
        </div>

        <div className="mt-10 grid items-start gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div className="grid gap-8" data-reveal>
            <ScorePicker label="Điểm tiếng Anh hiện tại" name="goal-current" onChange={changeCurrent} value={current} values={CURRENT} />
            <ScorePicker disabledBelow={current} label="Điểm bạn muốn đạt" name="goal-target" onChange={onTarget} value={target} values={TARGETS} />
            <div aria-live="polite" className="border-l-8 border-ice-gold pl-5">
              <p className="display-3 text-ice-navy">Còn thiếu {missing} câu</p>
              {examsLeft !== null && examsLeft > 0 && (
                <p className="mt-2 leading-relaxed">
                  Học từ tuần này, với nhịp {COURSE.examsPerWeek} đề mỗi tuần, bạn kịp luyện <strong className="text-ice-navy">{examsLeft} đề</strong> trước ngày thi.
                  {examsPerQuestion >= 1
                    ? ` Cứ ${examsPerQuestion} đề, chỉ cần sửa dứt điểm 1 câu hay sai.`
                    : ' Thời gian khá gấp, nên bắt đầu ngay từ phần dễ lấy điểm.'}
                </p>
              )}
            </div>
            <div>
              <Button size="lg" to="/#tu-van">Nhận tư vấn để đạt {target} điểm <Icon name="arrowRight" /></Button>
            </div>
          </div>

          <div className="relative" data-reveal="0.1">
            <div
              aria-label={`Phiếu ${EXAM.questions} câu: đang đúng khoảng ${right} câu, cần đúng thêm ${missing} câu`}
              className="sheet px-4 py-6 sm:px-8 sm:py-8"
              role="img"
            >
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
