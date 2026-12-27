import { useState } from 'react'
import { ExplainMore } from '../chat/ExplainMore'
import { Icon } from '../Icon'
import { Bubble } from '../ui'
import { formatInlineText, questionToHtml, textToHtml } from '../../utils/textFormatting'

const OPTIONS = ['A', 'B', 'C', 'D']

export const QUESTION_STATUS = {
  right: { label: 'Đúng', bubble: 'right', icon: 'check' },
  wrong: { label: 'Sai', bubble: 'wrong', icon: 'close' },
  blank: { label: 'Bỏ trống', bubble: undefined, icon: 'minus' },
}

export function getQuestionStatus(question) {
  if (question.isCorrect === true) return 'right'
  return question.selectedOpt ? 'wrong' : 'blank'
}

/** Một câu đã nộp. Khi được xem đáp án: câu đúng xanh, câu chọn sai đỏ, lời giải nằm ngay bên dưới. */
export function QuestionReview({ question, number, showAnswer, id, children }) {
  const status = QUESTION_STATUS[getQuestionStatus(question)]
  return (
    <article className="flex scroll-mt-24 items-start gap-3 border-b border-ice-line py-6 last:border-0 sm:gap-4" id={id}>
      {showAnswer && (
        <Bubble on={status.bubble} size="2.1rem">
          <Icon name={status.icon} size="1.15rem" strokeWidth={3} />
          <span className="sr-only">{status.label}</span>
        </Bubble>
      )}
      <div className="min-w-0 flex-1">
        <div
          className="exam-text pt-0.5 font-paper text-[1.12rem] font-bold leading-relaxed text-[#17171c]"
          dangerouslySetInnerHTML={{ __html: questionToHtml(number ?? question.displayNumber ?? question.orderIndex, question.content, 'Câu') }}
        />
        <ul className="mt-3 grid gap-1">
          {OPTIONS.map((key) => {
            const text = question[`opt${key}`]
            if (text == null || text === '') return null
            const selected = question.selectedOpt === key
            const correct = showAnswer && question.correctOpt === key
            const tone = correct ? 'right' : selected ? (showAnswer ? 'wrong' : 'navy') : undefined
            const background = { right: 'bg-ice-right-soft', wrong: 'bg-ice-wrong-soft', navy: 'bg-ice-gold-100' }[tone] ?? ''
            return (
              <li className={`flex items-start gap-3 rounded-xl px-2 py-1.5 ${background}`} key={key}>
                <Bubble on={tone} size="1.9rem">{key}</Bubble>
                <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4 pt-0.5">
                  <span
                    className="min-w-0 break-words font-paper text-[1.12rem] leading-relaxed text-[#17171c]"
                    dangerouslySetInnerHTML={{ __html: formatInlineText(text) }}
                  />
                  {(selected || correct) && (
                    <strong className={`text-sm ${correct ? 'text-ice-right' : tone === 'wrong' ? 'text-ice-wrong' : 'text-ice-navy'}`}>
                      {selected && correct ? 'Bạn chọn đúng' : selected ? 'Bạn chọn' : 'Đáp án đúng'}
                    </strong>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
        {!question.selectedOpt && <p className="mt-2 px-2 font-semibold text-ice-muted">Bạn bỏ trống câu này.</p>}
        {showAnswer && question.explanation && (
          <div className="mt-4 rounded-2xl bg-ice-mist p-4 sm:p-5">
            <p className="font-bold text-ice-navy">Giải thích</p>
            <p
              className="mt-1.5 break-words leading-relaxed"
              dangerouslySetInnerHTML={{ __html: formatInlineText(question.explanation).replace(/\n/g, '<br>') }}
            />
            <ExplainMore className="mt-3" correct={question.correctOpt} official={question.explanation} options={{ A: question.optA, B: question.optB, C: question.optC, D: question.optD }} picked={question.selectedOpt} question={question.content} />
          </div>
        )}
        {children}
      </div>
    </article>
  )
}

/** Bài đọc đi kèm câu hỏi: đứng yên bên trái trên máy tính, thu gọn được trên điện thoại. */
export function PassageReview({ text, translation }) {
  const [open, setOpen] = useState(false)
  const [translated, setTranslated] = useState(false)
  return (
    <div className="sheet self-start lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7.5rem)] lg:overflow-y-auto">
      <button
        aria-expanded={open}
        className="flex min-h-14 w-full items-center justify-between gap-3 px-5 text-left font-bold text-ice-navy lg:hidden"
        onClick={() => setOpen(!open)}
        type="button"
      >
        {open ? 'Thu gọn bài đọc' : 'Xem lại bài đọc'}
        <Icon className={`transition-transform ${open ? 'rotate-180' : ''}`} name="chevronDown" />
      </button>
      <div className={`px-5 pb-6 sm:px-7 lg:py-6 ${open ? '' : 'max-lg:hidden'}`}>
        {translation && (
          <div aria-label="Ngôn ngữ bài đọc" className="mb-5 inline-grid grid-cols-2 gap-1 rounded-xl bg-ice-navy/8 p-1" role="group">
            {[[false, 'Bài đọc'], [true, 'Bản dịch']].map(([value, label]) => (
              <button
                aria-pressed={translated === value}
                className={`min-h-10 rounded-lg px-4 font-bold ${translated === value ? 'bg-white text-ice-navy shadow-sm' : 'text-ice-muted'}`}
                key={label}
                onClick={() => setTranslated(value)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <div
          className="exam-text font-paper text-[1.08rem] leading-[1.75] text-[#17171c]"
          dangerouslySetInnerHTML={{ __html: textToHtml(text) }}
          hidden={translated}
          lang="en"
        />
        {translation && (
          <div
            className="exam-text font-paper text-[1.08rem] leading-[1.75] text-[#17171c]"
            dangerouslySetInnerHTML={{ __html: textToHtml(translation) }}
            hidden={!translated}
          />
        )}
      </div>
    </div>
  )
}
