import { Icon } from './Icon'
import { HighlightableContent } from './PassageViewer'
import { Bubble } from './ui'
import { formatInlineText, questionToHtml } from '../utils/textFormatting'

const options = ['A', 'B', 'C', 'D']

export function ExamQuestion({
  question,
  answer,
  marked,
  onAnswer,
  onToggleMark,
  questionRef,
  highlightedContent,
  onContentChange,
  allowHighlight = true,
  disabled = false,
}) {
  const number = question.displayNumber ?? question.orderIndex
  return (
    <article className="border-b border-ice-line px-4 py-6 last:border-0 sm:px-8" ref={questionRef}>
      <div className="flex items-start gap-3">
        <HighlightableContent
          allowHighlight={allowHighlight}
          className="min-w-0 flex-1 px-1 pt-1.5 font-paper text-[1.12rem] font-bold leading-relaxed text-[#17171c]"
          content={questionToHtml(number, question.content)}
          onContentChange={(content) => onContentChange(content, 'stem')}
          savedContent={highlightedContent?.stem}
        />
        <button
          aria-label={`Đánh dấu câu ${number}`}
          aria-pressed={Boolean(marked)}
          className={`grid size-11 shrink-0 place-items-center rounded-full transition-colors ${marked ? 'bg-ice-gold text-ice-navy' : 'text-ice-muted hover:bg-ice-sky'}`}
          disabled={disabled}
          onClick={() => onToggleMark(question.id)}
          title={marked ? 'Bỏ đánh dấu' : 'Đánh dấu để xem lại sau'}
          type="button"
        >
          <Icon name="flag" />
        </button>
      </div>
      <div className="mt-2 grid gap-1">
        {options.map((option) => (
          <label
            className={`flex items-start gap-3.5 rounded-xl px-1 py-2 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-ice-blue sm:px-2 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'} ${
              answer === option ? 'bg-ice-gold-100' : disabled ? '' : 'hover:bg-ice-mist'
            }`}
            key={option}
          >
            <input
              checked={answer === option}
              disabled={disabled}
              className="sr-only"
              name={question.id}
              onChange={() => onAnswer(question.id, option)}
              type="radio"
              value={option}
            />
            <Bubble on={answer === option ? 'navy' : undefined} size="2.1rem">{option}</Bubble>
            <HighlightableContent
              allowHighlight={allowHighlight}
              className="min-w-0 pt-0.5 font-paper text-[1.12rem] leading-relaxed text-[#17171c]"
              content={`<p>${formatInlineText(question[`opt${option}`])}</p>`}
              onContentChange={(content) => onContentChange(content, option)}
              savedContent={highlightedContent?.[option]}
            />
          </label>
        ))}
      </div>
    </article>
  )
}
