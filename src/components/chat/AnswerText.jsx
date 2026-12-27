import { parseAnswer } from '../../services/ai'

const Inline = ({ pieces }) => pieces.map((piece, index) => (
  piece.bold ? <strong className="font-bold text-ice-navy" key={index}>{piece.text}</strong> : <span key={index}>{piece.text}</span>
))

/** Hiện chữ AI viết: đoạn văn, chữ đậm, gạch đầu dòng. Mọi thứ khác chỉ là chữ thường. */
export function AnswerText({ text, className = '' }) {
  return (
    <div className={`grid gap-2.5 break-words leading-relaxed [overflow-wrap:anywhere] ${className}`}>
      {parseAnswer(text).map((block, index) => (block.type === 'ul' ? (
        <ul className="grid list-disc gap-1.5 pl-5 marker:text-ice-gold-600" key={index}>
          {block.items.map((pieces, item) => <li key={item}><Inline pieces={pieces} /></li>)}
        </ul>
      ) : (
        <p key={index}><Inline pieces={block.inline} /></p>
      )))}
    </div>
  )
}
