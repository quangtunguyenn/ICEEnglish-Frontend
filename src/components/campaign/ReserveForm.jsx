import { useId, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { formatSession } from '../../campaign/time'
import { useSession } from '../../hooks/useSession'
import { useSubmit } from '../../hooks/useSubmit'
import { getMySchool, getSeatId, OTHER_SCHOOL, reserveSeat, useCampaign } from '../../services/campaign'
import { getSource } from '../../services/source'
import { isCallable, normalizePhone } from '../../utils/consultationValidation'
import { PHONE_INPUT, TextField } from '../account/fields'
import { Icon } from '../Icon'
import { Bubble, Button } from '../ui'

/** Các bước của buổi thi thử có thầy chữa chung, giờ lấy theo buổi chữa sắp tới. */
export function SeatSteps({ sessionAt }) {
  const steps = [
    ['Thi trọn đề', sessionAt
      ? 'Đề nằm trên vé của em, có tính giờ như thi thật. Nộp trước buổi chữa để thầy kịp xem.'
      : 'ICE nhắn Zalo cho em khi đề mở. Đề có tính giờ như thi thật, làm trên điện thoại cũng được.'],
    [sessionAt ? `Chữa chung ${formatSession(sessionAt)}` : 'Buổi chữa chung online', `${sessionAt ? '' : 'Có lịch là ICE nhắn Zalo cho em. '}Thầy ICE chữa chung cho mọi bạn những câu nhiều bạn sai, em hỏi được ngay.`],
  ]
  return (
    <ol className="grid gap-3">
      {steps.map(([title, text], index) => (
        <li className="flex gap-3.5" key={title}>
          <Bubble on="gold" size="2.3rem">{index + 1}</Bubble>
          <p className="leading-relaxed"><strong className="block text-lg leading-tight">{title}</strong> {text}</p>
        </li>
      ))}
    </ol>
  )
}

/** Chỉ xin tên gọi và số Zalo, và chỉ sau khi em đã có điểm hoặc tự tìm tới. */
export function ReserveForm({ scoreNote = '', compact = true }) {
  const navigate = useNavigate()
  const session = useSession()
  const id = useId()
  const { nextSessionAt } = useCampaign()
  const [name, setName] = useState(session?.fullName ?? '')
  const [phone, setPhone] = useState('')
  const [consent, setConsent] = useState(false)
  const { sending, error, submit } = useSubmit(async () => {
    // Báo ngay trên máy, khỏi chờ máy chủ thức dậy rồi mới biết gõ nhầm số.
    if (!isCallable(normalizePhone(phone))) throw new Error('Số điện thoại chưa đúng. Gõ đủ 10 số, ví dụ 0901 234 567.')
    const { school } = getMySchool()
    await reserveSeat({ name: name.trim(), phone, consent, school: school === OTHER_SCHOOL ? '' : school, source: getSource(), scoreNote })
    navigate('/ve', { state: { fresh: true } })
  }, { fallback: 'Chưa giữ được chỗ. Em thử lại, hoặc gọi ICE nhé.' })

  if (getSeatId()) {
    return (
      <div className="mt-4 grid gap-4">
        <p className="text-lg leading-relaxed">Em đã có một chỗ rồi. Mở vé để vào làm đề và xem giờ học.</p>
        <Button size="lg" to="/ve">Mở vé của em</Button>
      </div>
    )
  }

  return (
    <form className="mt-4 grid gap-4" onSubmit={submit}>
      {compact && <SeatSteps sessionAt={nextSessionAt} />}
      <TextField autoComplete="name" label="Tên em muốn được gọi" maxLength={60} minLength={2} onChange={(event) => setName(event.target.value)} required value={name} />
      <TextField {...PHONE_INPUT} label="Số Zalo của em hoặc ba mẹ" onChange={(event) => setPhone(event.target.value)} required value={phone} />
      <div className="flex items-start gap-3">
        <input checked={consent} className="mt-0.5 size-6 shrink-0 accent-ice-navy" id={`${id}-consent`} onChange={(event) => setConsent(event.target.checked)} required type="checkbox" />
        <p className="leading-snug"><label htmlFor={`${id}-consent`}>Em và ba mẹ đồng ý cho ICE nhắn lịch thi và kết quả.</label> <Link className="link" target="_blank" to="/chinh-sach-bao-mat">Xem cách ICE giữ thông tin</Link></p>
      </div>
      {error && <p className="font-semibold text-ice-wrong" role="alert">{error}</p>}
      <Button disabled={sending} size="lg" type="submit">{sending ? 'Đang giữ chỗ…' : 'Giữ chỗ miễn phí'}</Button>
      <p className="flex items-center gap-2 text-sm text-ice-muted"><Icon name="lock" size="1rem" /> Không cần tài khoản. Em xóa được bất cứ lúc nào ngay trên vé.</p>
    </form>
  )
}
