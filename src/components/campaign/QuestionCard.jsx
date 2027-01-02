import { formatInlineText, textToHtml } from '../../utils/textFormatting'
import { Bubble } from '../ui'

export const LETTERS = ['A', 'B', 'C', 'D']

/** Chữ trong đề đã được escape trong textFormatting, chỉ còn in đậm, nghiêng và gạch chân. */
/** `scroll`: khung chữ cuộn riêng, phải tới được bằng bàn phím thì mới đọc hết bài. */
export function ExamText({ children, className = '', scroll = false }) {
  return <div className={`font-paper text-[#17171c] [&_p+p]:mt-3 ${className}`} dangerouslySetInnerHTML={{ __html: textToHtml(children) }} lang="en" {...(scroll && { role: 'region', tabIndex: 0, 'aria-label': 'Bài đọc' })} />
}

function getOptionStyle({ letter, picked, answer, revealed }) {
  if (!revealed) return picked === letter ? 'border-ice-navy bg-ice-gold-100' : 'border-ice-line bg-white hover:border-ice-navy hover:bg-ice-gold-50'
  if (letter === answer) return 'border-ice-right bg-ice-right-soft'
  return letter === picked ? 'border-ice-wrong bg-ice-wrong-soft' : 'border-ice-line/70 opacity-60'
}

/** `revealed`: đã cho biết đúng sai thì khóa lựa chọn và tô màu. */
export function Options({ question, picked, revealed, onPick }) {
  const isLong = question.options.some((option) => option.length > 26)
  return (
    <div className={`grid gap-1.5 sm:gap-2 ${isLong ? '' : 'sm:grid-cols-2'}`}>
      {LETTERS.map((letter, index) => {
        const on = revealed ? (letter === question.answer ? 'right' : letter === picked ? 'wrong' : undefined) : picked === letter ? 'navy' : undefined
        return (
          <button
            aria-pressed={picked === letter}
            className={`flex min-h-11 items-center gap-3 rounded-xl border-2 px-2.5 py-1 text-left font-paper text-[1.1rem] leading-snug text-[#17171c] transition-colors sm:min-h-13 sm:text-[1.2rem] ${getOptionStyle({ letter, picked, answer: question.answer, revealed })}`}
            disabled={revealed}
            key={letter}
            onClick={() => onPick(letter)}
            type="button"
          >
            <Bubble className="shrink-0 font-sans" on={on} size="2rem">{letter}</Bubble>
            <span dangerouslySetInnerHTML={{ __html: formatInlineText(question.options[index]) }} lang="en" />
          </button>
        )
      })}
    </div>
  )
}
