import { useEffect, useRef } from 'react'
import { toPieces } from '../../study/reading'
import { speak } from '../../utils/speech'
import { Icon } from '../Icon'

// Gồm cả chữ có dấu, để những từ như café, thé không bị cắt đôi.
const WORD = /(\p{L}+(?:[-'’]\p{L}+)*)/u

/** Chữ của một câu, mỗi từ chạm được. Giữ nguyên từ gạch chân và vị trí [I], [II] như đề. */
function Words({ text }) {
  return text.split(WORD).map((part, index) => (index % 2 ? <span className="cursor-pointer rounded-sm hover:bg-ice-gold-200" data-word={part} key={index}>{part}</span> : part))
}

export function Line({ text, className = '' }) {
  return (
    <span className={`box-decoration-clone rounded transition-colors duration-500 ${className}`}>
      {toPieces(text).map((piece, index) => (
        piece.slot ? <strong className="font-sans text-[0.85em] text-ice-blue" key={index}>{piece.text}</strong>
          : piece.mark ? <u className="decoration-2 underline-offset-4" key={index}><Words text={piece.text} /></u>
            : <Words key={index} text={piece.text} />
      ))}{' '}
    </span>
  )
}

export function WordPopup({ raw, found, missing, isSaved, onToggle, onClose }) {
  const saved = found && isSaved(found)
  return (
    <div aria-live="polite" className="animate-rise fixed inset-x-3 bottom-[5.6rem] z-50 mx-auto max-w-md rounded-3xl bg-ice-navy p-4 text-white shadow-2xl sm:p-5 lg:bottom-6 lg:left-auto lg:right-6 lg:mx-0 lg:w-96">
      <div className="flex items-start gap-3">
        <button aria-label={`Nghe phát âm từ ${found?.word ?? raw}`} className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15 hover:bg-white/25" onClick={() => speak(found?.word ?? raw)} type="button"><Icon name="sound" size="1.3rem" /></button>
        <div className="min-w-0 flex-1">
          <p className="text-xl font-extrabold leading-tight" lang="en">{found?.word ?? raw}{found?.phonetic && <span className="ml-2 text-base font-medium text-ice-gold-300">{found.phonetic}</span>}</p>
          <p className="mt-0.5 leading-snug text-white/90">{found ? <>{found.pos && <span className="text-white/65">({found.pos}) </span>}{found.meaning}</> : missing ? 'Chưa tra được từ này. Em xem bản dịch của đoạn nhé.' : 'Đang tra...'}</p>
          {found?.ai && <p className="mt-1 text-sm text-white/65">AI giải nghĩa theo câu này, có thể chưa chuẩn.</p>}
        </div>
        <button aria-label="Đóng" className="-mr-1 -mt-1 grid size-11 shrink-0 place-items-center rounded-full text-white/70 hover:bg-white/15 hover:text-white" onClick={onClose} type="button"><Icon name="close" size="1.3rem" /></button>
      </div>
      {/* Tên riêng và mấy chữ như and, the thì không có gì để ôn. */}
      {found && !found.name && !(found.basic && found.word.length < 4) && (
        <button aria-pressed={saved} className={`mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl font-bold ${saved ? 'bg-white/15' : 'bg-ice-gold text-ice-navy hover:bg-ice-gold-300'}`} onClick={() => onToggle(found)} type="button">
          <Icon name={saved ? 'check' : 'plus'} strokeWidth={saved ? 3 : 2} /> {saved ? 'Đã vào sổ từ' : 'Lưu vào sổ từ'}
        </button>
      )}
    </div>
  )
}

/** Một đoạn văn. `lit` là danh sách câu cần tô sáng, `reading` là câu máy đang đọc. */
export function ParagraphText({ paragraph, index, lit = [], speaking = -1, translated = false, onTap }) {
  return (
    // Chạm chuột để tra từ; ai dùng bàn phím thì có bản dịch ngay dưới đoạn.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
    <div className="font-paper text-[1.18rem] leading-[1.75] text-[#17171c]" lang="en" onClick={onTap}>
      {paragraph.lines.map(([english, vietnamese], line) => (
        <span className={translated ? 'block' : ''} data-line={`${index},${line}`} key={line}>
          <Line className={lit.includes(line) ? 'bg-ice-gold-200' : speaking === line ? 'bg-ice-sky' : ''} text={english} />
          {translated && vietnamese && <span className="animate-fade mb-3 block font-sans text-[0.98rem] leading-relaxed text-ice-muted" lang="vi">{vietnamese}</span>}
        </span>
      ))}
    </div>
  )
}

/** Cả bài để tra khi làm câu hỏi: mỗi đoạn kèm ý chính em vừa tìm ra. */
export function PassagePaper({ reading, lit = [], focus = null, onTap, className = '' }) {
  const ref = useRef(null)
  const target = lit[0]?.[0] ?? focus
  useEffect(() => {
    const box = ref.current
    const part = target === null || target === undefined ? null : box?.querySelector(`[data-part="${target}"]`)
    if (part) box.scrollTo({ top: part.offsetTop - box.offsetTop - 12, behavior: 'smooth' })
  }, [target])
  return (
    <div className={`overflow-y-auto overscroll-contain ${className}`} ref={ref}>
      {reading.paragraphs.map((paragraph, index) => (
        <section className="mb-5 last:mb-0" data-part={index} key={index}>
          <p className="mb-1 flex gap-2 text-[0.95rem] font-semibold leading-snug text-ice-blue"><span className="shrink-0 text-ice-muted">Đoạn {index + 1}</span>{paragraph.gist?.[0]}</p>
          <ParagraphText index={index} lit={lit.filter(([p]) => p === index).map(([, s]) => s)} onTap={onTap} paragraph={paragraph} />
        </section>
      ))}
    </div>
  )
}
