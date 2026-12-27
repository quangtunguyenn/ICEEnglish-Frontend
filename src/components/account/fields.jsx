import { useId, useState } from 'react'

export function TextField({ label, hint, className = '', ...props }) {
  const id = useId()
  return (
    <div className={className}>
      <label className="mb-2 block font-bold text-ice-navy" htmlFor={id}>{label}</label>
      <input aria-describedby={hint ? `${id}-hint` : undefined} className="field" id={id} type="text" {...props} />
      {hint && <p className="mt-1.5 text-sm text-ice-muted" id={`${id}-hint`}>{hint}</p>}
    </div>
  )
}

export const EMAIL_INPUT = { autoCapitalize: 'none', autoComplete: 'email', autoCorrect: 'off', inputMode: 'email', maxLength: 100, spellCheck: false, type: 'email' }
export const PHONE_INPUT = { autoComplete: 'tel', inputMode: 'tel', maxLength: 16, placeholder: '0901 234 567', type: 'tel' }

export function PasswordField({ label = 'Mật khẩu', hint, ...props }) {
  const id = useId()
  const [shown, setShown] = useState(false)
  return (
    <div>
      <label className="mb-2 block font-bold text-ice-navy" htmlFor={id}>{label}</label>
      <div className="relative">
        <input aria-describedby={hint ? `${id}-hint` : undefined} className="field pr-20" id={id} type={shown ? 'text' : 'password'} {...props} />
        <button
          aria-label={shown ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          aria-pressed={shown}
          className="absolute inset-y-0 right-0 rounded-xl px-4 font-semibold text-ice-navy hover:text-ice-blue"
          onClick={() => setShown(!shown)}
          type="button"
        >
          {shown ? 'Ẩn' : 'Hiện'}
        </button>
      </div>
      {hint && <p className="mt-1.5 text-sm text-ice-muted" id={`${id}-hint`}>{hint}</p>}
    </div>
  )
}

export function FormMessage({ error, done }) {
  if (error) return <p className="rounded-xl bg-ice-wrong-soft px-4 py-3 font-medium text-ice-wrong" role="alert">{error}</p>
  if (done) return <p className="rounded-xl bg-ice-right-soft px-4 py-3 font-medium text-ice-right" role="status">{done}</p>
  return null
}
