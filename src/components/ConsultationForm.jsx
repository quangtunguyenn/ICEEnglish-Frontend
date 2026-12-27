import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CONTACT, EXAM } from '../config/site'
import { createConsultationRequest, getApiErrorMessage } from '../services/api'
import { validateConsultation } from '../utils/consultationValidation'
import { Mascot } from './Brand'
import { Icon } from './Icon'
import { Button } from './ui'

const TARGETS = [5, 6, 7, 8, 9, 10]

// Học sinh thi năm nay sinh trước năm thi 18 năm.
const GRADES = [
  { year: EXAM.year - 18, label: `Lớp 12 (sinh ${EXAM.year - 18})` },
  { year: EXAM.year - 17, label: `Lớp 11 (sinh ${EXAM.year - 17})` },
  { year: EXAM.year - 16, label: `Lớp 10 (sinh ${EXAM.year - 16})` },
  { year: EXAM.year - 19, label: `Thi lại (sinh ${EXAM.year - 19} trở về trước)` },
]

function FieldError({ id, children }) {
  return children ? <p className="mt-2 font-semibold text-ice-wrong" id={id} role="alert">{children}</p> : null
}

function SuccessPanel({ request, onReset }) {
  const headingRef = useRef(null)
  useEffect(() => { headingRef.current?.focus() }, [])

  return (
    <div className="animate-fade text-center" role="status">
      <Mascot className="animate-pop mx-auto h-40 w-auto" pose="anmung" sizes="16rem" />
      <h3 className="mt-5 text-2xl font-extrabold outline-none" ref={headingRef} tabIndex={-1}>ICE nhận được rồi, cảm ơn bạn!</h3>
      <p className="mt-2 leading-relaxed">
        ICE sẽ gọi vào số <strong className="whitespace-nowrap text-ice-navy">{request.phoneNumberRequest}</strong> để
        tư vấn cho {request.studentFullname}.
      </p>
      <div className="mt-6 grid gap-3">
        <Button href={`tel:${CONTACT.phones[0].tel}`} variant="white"><Icon name="phone" /> Gọi ngay {CONTACT.phones[0].label}</Button>
        <Button to="/luyen-de" variant="navy">Làm thử một đề trong lúc chờ</Button>
      </div>
      <button className="link mt-4 min-h-11" onClick={onReset} type="button">Gửi cho một bạn khác</button>
    </div>
  )
}

/** Form xin tư vấn. `target` là điểm mục tiêu đã chọn sẵn ở phần khác của trang (nếu có). */
export function ConsultationForm({ target }) {
  const formId = useId()
  const pendingRef = useRef(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState(null)
  const [sent, setSent] = useState(null)
  const [pickedTarget, setPickedTarget] = useState(null)
  const activeTarget = pickedTarget ?? (TARGETS.includes(target) ? target : null)

  async function handleSubmit(event) {
    event.preventDefault()
    if (pendingRef.current) return
    const form = event.currentTarget
    const vietnamYear = Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric' }).format(new Date()))
    const result = validateConsultation(new FormData(form), vietnamYear)
    if (result.error) {
      setMessage({ field: result.field, text: result.error })
      const field = form.elements.namedItem(result.field)
      ;(field instanceof RadioNodeList ? field[0] : field)?.focus()
      return
    }

    pendingRef.current = true
    setPending(true)
    setMessage(null)
    try {
      await createConsultationRequest(result.payload)
      setSent(result.payload)
    } catch (error) {
      setMessage({ text: getApiErrorMessage(error, 'Không thể gửi yêu cầu tư vấn. Vui lòng thử lại.') })
    } finally {
      pendingRef.current = false
      setPending(false)
    }
  }

  if (sent) return <SuccessPanel onReset={() => { setSent(null); setPickedTarget(null) }} request={sent} />

  const errorProps = (field) => (message?.field === field
    ? { 'aria-describedby': `${formId}-${field}-error`, 'aria-invalid': true }
    : {})
  const errorFor = (field) => (
    <FieldError id={`${formId}-${field}-error`}>{message?.field === field && message.text}</FieldError>
  )

  return (
    <form className="consultation-form" noValidate onChange={() => message && setMessage(null)} onSubmit={handleSubmit}>
      <fieldset className="grid min-w-0 gap-5" disabled={pending}>
        <legend className="sr-only">Thông tin để ICE tư vấn</legend>
        <div>
          <label className="mb-2 block font-bold text-ice-navy" htmlFor={`${formId}-name`}>Họ và tên học sinh</label>
          <input {...errorProps('studentName')} autoComplete="name" className="field" id={`${formId}-name`} maxLength="150" name="studentName" placeholder="Nguyễn Văn An" required type="text" />
          {errorFor('studentName')}
        </div>
        <div>
          <label className="mb-2 block font-bold text-ice-navy" htmlFor={`${formId}-phone`}>Số điện thoại của bạn hoặc phụ huynh</label>
          <input {...errorProps('phone')} autoComplete="tel" className="field" id={`${formId}-phone`} inputMode="tel" maxLength="16" name="phone" placeholder="0901 234 567" required type="tel" />
          {errorFor('phone')}
        </div>
        <div aria-labelledby={`${formId}-target`} role="radiogroup" {...errorProps('targetScore')}>
          <p className="mb-2 font-bold text-ice-navy" id={`${formId}-target`}>Điểm tiếng Anh bạn muốn đạt</p>
          <div className="flex justify-between gap-1 sm:justify-start sm:gap-3">
            {TARGETS.map((value) => (
              <label className="bubble hover:bg-ice-gold-100 has-checked:border-ice-gold has-checked:bg-ice-gold has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ice-blue" key={value} style={{ '--bubble': '2.95rem' }}>
                <input
                  checked={activeTarget === value}
                  className="sr-only"
                  name="targetScore"
                  onChange={() => setPickedTarget(value)}
                  type="radio"
                  value={value}
                />
                {value}
              </label>
            ))}
          </div>
          {errorFor('targetScore')}
        </div>
        <div>
          <label className="mb-2 block font-bold text-ice-navy" htmlFor={`${formId}-year`}>Bạn đang học</label>
          <select {...errorProps('birthYear')} className="field" defaultValue={GRADES[0].year} id={`${formId}-year`} name="birthYear">
            {GRADES.map((grade) => <option key={grade.year} value={grade.year}>{grade.label}</option>)}
          </select>
          {errorFor('birthYear')}
        </div>
      </fieldset>

      {message && !message.field && (
        <p className="mt-5 rounded-xl bg-ice-wrong-soft px-4 py-3 font-semibold text-ice-wrong" role="alert">
          {message.text} Bạn cũng có thể gọi thẳng <a className="whitespace-nowrap underline" href={`tel:${CONTACT.phones[0].tel}`}>{CONTACT.phones[0].label}</a>.
        </p>
      )}

      <Button className="mt-6 w-full" disabled={pending} size="lg" type="submit">
        {pending ? 'Đang gửi...' : 'Nhận tư vấn'} {!pending && <Icon name="arrowRight" />}
      </Button>
      <p className="mt-4 text-center text-sm leading-relaxed text-ice-muted">
        Bấm gửi là bạn đồng ý để ICE liên hệ qua số này. ICE chỉ dùng thông tin để tư vấn học,
        xem <Link className="link" to="/chinh-sach-bao-mat">chính sách bảo mật</Link>.
      </p>
    </form>
  )
}
