import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { formatInlineText, questionToHtml, textToHtml } from '../../../utils/textFormatting'
import { copyText } from '../../account/clipboard'
import { Icon } from '../../Icon'
import { LETTERS } from './logic'

// Chữ 16px trên điện thoại, vì iPhone tự phóng to trang khi chạm vào ô có chữ nhỏ hơn.
export const inputClass =
  'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 transition placeholder:text-slate-400 hover:border-slate-400 focus:border-ice-navy focus:outline-none focus:ring-4 focus:ring-ice-navy/10 disabled:bg-slate-100 disabled:text-slate-500 sm:text-sm'

const BUTTON_STYLES = {
  primary: 'bg-ice-navy text-white shadow-sm hover:bg-ice-ink',
  secondary: 'border border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50',
  success: 'bg-emerald-700 text-white shadow-sm hover:bg-emerald-800',
  danger: 'border border-red-200 bg-white text-red-700 hover:bg-red-50',
  dangerSolid: 'bg-red-600 text-white shadow-sm hover:bg-red-700',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
}

export function Btn({ children, className = '', href, icon, variant = 'secondary', ...props }) {
  const classes = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-center text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${BUTTON_STYLES[variant]} ${className}`
  const content = <>{icon && <Icon name={icon} size="1.1rem" />}{children}</>
  return href
    ? <a className={classes} href={href} rel="noreferrer" target="_blank" {...props}>{content}</a>
    : <button className={classes} type="button" {...props}>{content}</button>
}

export function IconBtn({ label, icon, className = '', ...props }) {
  return (
    <button aria-label={label} className={`grid size-11 shrink-0 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35 ${className}`} title={label} type="button" {...props}>
      <Icon name={icon} />
    </button>
  )
}

const BADGE_TONES = {
  plain: 'bg-slate-100 text-slate-700 ring-slate-500/15',
  good: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  wait: 'bg-amber-50 text-amber-800 ring-amber-600/25',
  info: 'bg-ice-sky text-ice-navy ring-ice-navy/15',
  bad: 'bg-red-50 text-red-800 ring-red-600/20',
}

export function Badge({ children, tone = 'plain' }) {
  return <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${BADGE_TONES[tone]}`}>{children}</span>
}

export function Card({ title, description, action, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(16,43,92,0.04)] sm:p-6 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 basis-60">
            <h2 className="text-lg font-extrabold">{title}</h2>
            {description && <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

/** Nhãn và ô nhập. `children` nhận `{ id, 'aria-describedby' }` để nối đúng nhãn với ô. */
export function Field({ label, hint, className = '', children }) {
  const id = useId()
  return (
    <div className={className}>
      <label className="mb-1.5 block text-sm font-semibold text-slate-700" htmlFor={id}>{label}</label>
      {children({ id, 'aria-describedby': hint ? `${id}-hint` : undefined })}
      {hint && <p className="mt-1.5 text-xs leading-5 text-slate-600" id={`${id}-hint`}>{hint}</p>}
    </div>
  )
}

export function TextField({ label, hint, className, multiline = false, onChange, ...props }) {
  const Tag = multiline ? 'textarea' : 'input'
  return (
    <Field className={className} hint={hint} label={label}>
      {(ids) => <Tag className={inputClass} onChange={(event) => onChange(event.target.value)} rows={multiline ? 3 : undefined} {...ids} {...props} />}
    </Field>
  )
}

export function SelectField({ label, hint, className, onChange, children, ...props }) {
  return (
    <Field className={className} hint={hint} label={label}>
      {(ids) => <select className={inputClass} onChange={(event) => onChange(event.target.value)} {...ids} {...props}>{children}</select>}
    </Field>
  )
}

export function CheckField({ children, className = '', ...props }) {
  return (
    <label className={`flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold text-slate-800 has-disabled:cursor-not-allowed has-disabled:opacity-55 ${className}`}>
      <input className="size-5 shrink-0 accent-ice-navy" type="checkbox" {...props} />
      <span className="min-w-0">{children}</span>
    </label>
  )
}

export function ErrorLine({ children, onRetry }) {
  if (!children) return null
  return (
    <p className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium leading-6 text-red-800" role="alert">
      <span className="min-w-0 break-words">{children}</span>
      {onRetry && <button className="min-h-11 font-bold underline" onClick={onRetry} type="button">Tải lại</button>}
    </p>
  )
}

export function EmptyLine({ children }) {
  return <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-slate-600">{children}</p>
}

/** Hộp thoại luôn mở; nơi dùng tự quyết định khi nào vẽ nó ra. */
export function Modal({ title, onClose, children, footer, wide = false, busy = false }) {
  const ref = useRef(null)
  const titleId = useId()
  // Đóng trước khi gỡ khỏi trang thì trình duyệt mới trả tiêu điểm về nút vừa bấm.
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      aria-labelledby={titleId}
      className={`m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/50 open:flex ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose() }}
      ref={ref}
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 py-2 pl-5 pr-2">
        <h2 className="min-w-0 text-lg font-extrabold" id={titleId}>{title}</h2>
        <IconBtn disabled={busy} icon="close" label="Đóng" onClick={onClose} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
      {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">{footer}</div>}
    </dialog>
  )
}

export function ConfirmDialog({ title, children, confirmLabel, cancelLabel = 'Quay lại', danger = true, busy = false, error, onCancel, onConfirm }) {
  return (
    <Modal
      busy={busy}
      footer={<>
        <Btn disabled={busy} onClick={onCancel}>{cancelLabel}</Btn>
        <Btn disabled={busy} onClick={onConfirm} variant={danger ? 'dangerSolid' : 'success'}>{busy ? 'Đang xử lý…' : confirmLabel}</Btn>
      </>}
      onClose={onCancel}
      title={title}
    >
      <div className="grid grid-cols-1 gap-3 text-sm leading-6 text-slate-700">{children}<ErrorLine>{error}</ErrorLine></div>
    </Modal>
  )
}

export function CopyBtn({ text, children = 'Sao chép', label, ...props }) {
  const [state, setState] = useState('')
  useEffect(() => {
    if (!state) return undefined
    const timer = setTimeout(() => setState(''), 2500)
    return () => clearTimeout(timer)
  }, [state])
  return (
    <>
      <Btn aria-label={label} icon={state === 'done' ? 'check' : 'copy'} onClick={async () => setState(await copyText(text) ? 'done' : 'failed')} {...props}>
        {state === 'done' ? 'Đã chép' : state === 'failed' ? 'Chưa chép được' : children}
      </Btn>
      <span aria-live="polite" className="sr-only">{state === 'done' ? 'Đã chép' : state === 'failed' ? 'Chưa chép được, bạn bôi đen rồi chép tay nhé' : ''}</span>
    </>
  )
}

/** Mọi chữ của đề đi qua textFormatting: thẻ HTML lạ bị thoát ký tự, chỉ còn đậm, nghiêng, gạch chân. */
export function PassageView({ text }) {
  return <div className="exam-text break-words font-paper text-[1.05rem] leading-[1.75] text-[#17171c]" dangerouslySetInnerHTML={{ __html: textToHtml(text) }} lang="en" />
}

/** `picks`: số bạn chọn A, B, C, D, bỏ trống. */
export function QuestionView({ question, number, showAnswer = false, picks }) {
  return (
    <div className="min-w-0">
      <div className="exam-text break-words font-paper text-[1.05rem] font-bold leading-relaxed text-[#17171c]" dangerouslySetInnerHTML={{ __html: questionToHtml(number, question.text, 'Câu') }} />
      <ul className="mt-2 grid grid-cols-1 gap-1">
        {LETTERS.map((letter, index) => {
          const correct = showAnswer && question.answer === letter
          return (
            <li className={`flex items-start gap-3 rounded-lg px-2 py-1.5 ${correct ? 'bg-ice-right-soft' : ''}`} key={letter}>
              <span className="bubble" data-on={correct ? 'right' : undefined} style={{ '--bubble': '1.75rem' }}>{letter}</span>
              <span className="min-w-0 flex-1 break-words pt-0.5 font-paper text-[1.05rem] text-[#17171c]" dangerouslySetInnerHTML={{ __html: formatInlineText(question.options[index]) }} />
              {(correct || picks) && (
                <span className="shrink-0 pt-1 text-right text-sm font-semibold text-slate-700">
                  {correct && <span className="text-ice-right">Đáp án</span>}{correct && picks && ', '}{picks && `${picks[index]} bạn`}
                </span>
              )}
            </li>
          )
        })}
      </ul>
      {picks?.[4] > 0 && <p className="mt-1 px-2 text-sm text-slate-600">{picks[4]} bạn bỏ trống.</p>}
      {showAnswer && question.explanation && (
        <div className="mt-2 rounded-xl bg-ice-mist p-3 text-sm leading-6">
          <p className="font-bold text-ice-navy">Lời giải</p>
          <p className="break-words" dangerouslySetInnerHTML={{ __html: formatInlineText(question.explanation).replace(/\n/g, '<br>') }} />
        </div>
      )}
    </div>
  )
}
