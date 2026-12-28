import { useId } from 'react'
import { Link } from 'react-router-dom'
import { COURSE, EXAM, formatPrice } from '../../config/site'
import { useSubmit } from '../../hooks/useSubmit'
import { createEnrollment } from '../../services/account'
import { getSource } from '../../services/source'
import { normalizePhone } from '../../utils/consultationValidation'
import { PhoneLinks } from '../account/ContactIce'
import { EMAIL_INPUT, FormMessage, PHONE_INPUT, TextField } from '../account/fields'
import { Icon } from '../Icon'
import { Bubble, Button, PageHeader, StateNote } from '../ui'

const INCLUDES = [
  `${COURSE.examsPerWeek} đề ${COURSE.examSet} mỗi tuần, làm và được giảng viên ICE chữa online`,
  `${COURSE.extraClassesPerWeek} buổi extra class online mỗi tuần để củng cố, giải đáp và mở rộng`,
  `Học tới ngày thi ${EXAM.dateLabel}`,
  'Tài khoản học viên mở toàn bộ kho đề, từ vựng và bài đọc trên website',
]

function EnrollForm({ profile, onCreated }) {
  const noteId = useId()
  const { sending, error, submit, clear } = useSubmit(async ({ fullName, phone, email, note }) => {
    if (!/^0\d{9}$/.test(normalizePhone(phone))) throw new Error('Số điện thoại cần đủ 10 chữ số, ví dụ 0901 234 567.')
    onCreated(await createEnrollment({ fullName: fullName.trim(), phone: phone.trim(), email: email.trim() || null, note: note.trim() || null, source: getSource() || null }))
  }, { fallback: 'Chưa tạo được đơn. Em thử lại nhé.' })

  return (
    <form className="panel grid gap-5 p-5 sm:p-8" onChange={clear} onSubmit={submit}>
      <div>
        <h2 className="display-3">Thông tin học sinh</h2>
        <p className="mt-2 leading-relaxed">Gửi ghi danh chưa mất tiền. Em và ba mẹ xem thông tin học phí ở bước sau rồi mới quyết định.</p>
      </div>
      <TextField autoComplete="name" defaultValue={profile?.fullName ?? ''} label="Họ và tên học sinh" maxLength={100} name="fullName" placeholder="Nguyễn Văn An" required />
      <TextField {...PHONE_INPUT} defaultValue={profile?.phone ?? ''} hint="ICE gọi số này để xác nhận chỗ cho em." label="Số điện thoại của em hoặc ba mẹ" name="phone" required />
      <TextField {...EMAIL_INPUT} defaultValue={profile?.email ?? ''} hint="Có email thì ICE gửi lại thông tin đơn cho em." label="Email (không bắt buộc)" name="email" placeholder="ten@gmail.com" />
      <details className="group">
        <summary className="flex min-h-11 w-fit list-none items-center gap-2 font-bold text-ice-blue [&::-webkit-details-marker]:hidden">Nhắn thêm cho ICE <Icon className="transition-transform group-open:rotate-180" name="chevronDown" /></summary>
        <label className="mb-2 mt-1 block" htmlFor={noteId}>Lịch rảnh, điểm hiện tại hay điều em còn phân vân.</label>
        <textarea className="field" id={noteId} maxLength={500} name="note" placeholder="Ví dụ: em học buổi tối, đang được khoảng 5 điểm" rows={3} />
      </details>
      <p className="rounded-2xl bg-ice-gold-50 px-5 py-4 leading-relaxed">Em chưa đủ 18 tuổi thì nói với ba mẹ trước nhé. Có <Link className="link" to="/phu-huynh">trang riêng cho phụ huynh</Link> để ba mẹ đọc.</p>
      <FormMessage error={error} />
      <Button disabled={sending} size="lg" type="submit">{sending ? 'Đang gửi...' : 'Gửi ghi danh'}</Button>
      <p className="text-sm leading-relaxed text-ice-muted">ICE dùng thông tin này để liên hệ và mở tài khoản cho em. Xem <Link className="link" to="/chinh-sach-bao-mat">chính sách bảo mật</Link>.</p>
    </form>
  )
}

export function EnrollStart({ session, info, onCreated }) {
  if (session?.role === 'STUDENT') {
    return (
      <div className="shell pb-16">
        <PageHeader title={`Ghi danh ${COURSE.name}`} />
        <StateNote action={<Button to="/">Vào góc học tập</Button>} pose="anmung" title="Em đã là học viên rồi">
          Tài khoản này đã mở đầy đủ, em không cần ghi danh thêm. Muốn ghi danh cho người khác thì đăng xuất trước.
        </StateNote>
      </div>
    )
  }
  const details = [['Lịch học', info.schedule], ['Khai giảng', info.openingDate], ['Học thử', info.trial], ['Hoàn học phí', info.refund]].filter(([, value]) => value)
  return (
    <div className="shell pb-16">
      <PageHeader description={`Lớp online luyện thi tiếng Anh THPT ${EXAM.year}. ${formatPrice(COURSE.price)} đóng một lần, học tới ngày thi.`} title={`Ghi danh ${COURSE.name}`} />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.1fr] lg:gap-10">
        <section aria-labelledby="enroll-includes" className="sheet px-6 py-7 max-lg:order-last sm:p-9">
          <h2 className="text-xl font-bold" id="enroll-includes">Em nhận được gì</h2>
          <p className="mt-3 text-[clamp(2.4rem,1.7rem+3vw,3.6rem)] font-extrabold leading-none tracking-tight">{formatPrice(COURSE.price)}</p>
          <p className="mt-2 text-ice-text">Đóng một lần, học tới ngày thi.</p>
          <ul className="mt-6 grid gap-3.5 border-t-2 border-dashed border-ice-line pt-6">
            {INCLUDES.map((item) => (
              <li className="flex gap-3 font-medium leading-snug" key={item}>
                <Bubble className="mt-[-0.1rem]" on="navy" size="1.6rem"><Icon name="check" size="0.9rem" strokeWidth={3.5} /></Bubble> {item}
              </li>
            ))}
          </ul>
          {details.length > 0 && (
            <dl className="mt-6 grid gap-2 border-t-2 border-dashed border-ice-line pt-6">
              {details.map(([label, value]) => <div className="flex justify-between gap-4" key={label}><dt>{label}</dt><dd className="text-right font-bold">{value}</dd></div>)}
            </dl>
          )}
          <p className="mt-6 leading-relaxed text-ice-text">Muốn hỏi trước? Gọi ICE <PhoneLinks />.</p>
        </section>
        <EnrollForm onCreated={onCreated} profile={session?.profile} />
      </div>
    </div>
  )
}
