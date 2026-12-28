import { useId, useRef, useState } from 'react'
import { useSubmit } from '../../hooks/useSubmit'
import { changeEmail, changePassword, closeReportLink, deleteAccount, openReportLink, requestPasswordReset, resendVerification, updateAccount } from '../../services/account'
import { track } from '../../services/analytics'
import { logout } from '../../services/api'
import { Icon } from '../Icon'
import { Button } from '../ui'
import { Avatar, AVATARS } from './Avatar'
import { getReportUrl, hasOwnUsername, isDeleteConfirmed } from './accountRules'
import { copyText } from './clipboard'
import { PhoneLinks } from './ContactIce'
import { EMAIL_INPUT, FormMessage, PasswordField, PHONE_INPUT, TextField } from './fields'

function Section({ title, children }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="panel p-5 sm:p-8">
      <h2 className="text-xl font-bold" id={id}>{title}</h2>
      {children}
    </section>
  )
}

/** Bấm là lưu ngay, bấm lại hình đang chọn thì về chữ cái đầu của tên. */
function AvatarPicker({ profile, onChange }) {
  const choice = useRef('')
  const { sending, error, submit } = useSubmit(async () => {
    onChange(await updateAccount({ avatar: choice.current }))
  }, { fallback: 'Chưa đổi được ảnh đại diện. Bạn thử lại nhé.' })
  return (
    <fieldset className="mt-5" disabled={sending}>
      <legend className="font-semibold text-ice-navy">Ảnh đại diện</legend>
      <div className="mt-2 flex flex-wrap gap-2.5">
        {Object.entries(AVATARS).map(([id, name]) => {
          const chosen = profile.avatar === id
          return (
            <button aria-label={name} aria-pressed={chosen} className={`rounded-full border-3 p-0.5 transition-transform hover:scale-105 ${chosen ? 'border-ice-blue' : 'border-transparent'}`} key={id} onClick={() => { choice.current = chosen ? '' : id; submit() }} title={name} type="button">
              <Avatar avatar={id} className="size-14" />
            </button>
          )
        })}
      </div>
      <FormMessage error={error} />
    </fieldset>
  )
}

export function ProfileSection({ profile, onChange }) {
  const { sending, error, done, submit, clear } = useSubmit(async ({ fullName, phone }) => {
    onChange(await updateAccount({ fullName: fullName.trim(), phone: phone.trim() }))
  }, { fallback: 'Chưa lưu được. Bạn thử lại nhé.', done: 'Đã lưu.' })
  return (
    <Section title="Thông tin của bạn">
      <AvatarPicker onChange={onChange} profile={profile} />
      <form className="mt-5 grid gap-5" onChange={clear} onSubmit={submit}>
        <TextField autoComplete="name" defaultValue={profile.fullName ?? ''} label="Họ và tên" maxLength={100} name="fullName" required />
        <TextField {...PHONE_INPUT} defaultValue={profile.phone ?? ''} hint="Để trống cũng được." label="Số điện thoại" name="phone" />
        <FormMessage done={done} error={error} />
        <Button className="justify-self-start" disabled={sending} type="submit" variant="navy">{sending ? 'Đang lưu...' : 'Lưu thông tin'}</Button>
      </form>
    </Section>
  )
}

function ChangeEmailForm({ profile, canSend, onChange }) {
  const { sending, error, submit, clear } = useSubmit(async ({ email, password }) => {
    onChange(await changeEmail(email.trim(), password ?? null))
  }, { fallback: 'Chưa đổi được email. Bạn thử lại nhé.' })
  return (
    <form className="mt-5 grid gap-5 border-t border-ice-line pt-5" onChange={clear} onSubmit={submit}>
      <TextField {...EMAIL_INPUT} hint={canSend ? 'ICE gửi thư xác nhận tới email này.' : undefined} label={profile.email ? 'Email mới' : 'Email của bạn'} name="email" required />
      {profile.hasPassword && <PasswordField autoComplete="current-password" hint="Để chắc chắn là bạn đang đổi." label="Mật khẩu hiện tại" name="password" required />}
      <FormMessage error={error} />
      <Button className="justify-self-start" disabled={sending} type="submit" variant="navy">{sending ? 'Đang lưu...' : 'Lưu email'}</Button>
    </form>
  )
}

/** `canSend`: máy chủ đã cài gửi thư chưa. Chưa cài thì không mời bấm những nút chắc chắn lỗi. */
export function EmailSection({ profile, canSend, onChange }) {
  const [editing, setEditing] = useState(!profile.email)
  const [changed, setChanged] = useState(false)
  const resend = useSubmit(resendVerification, { fallback: 'Chưa gửi được thư. Bạn thử lại nhé.', done: 'Đã gửi. Không thấy thì xem cả mục Thư rác.' })

  function handleChange(next) {
    onChange(next)
    setEditing(false)
    setChanged(true)
    resend.clear()
  }

  return (
    <Section title="Email">
      {profile.email ? (
        <>
          <p className="mt-3 break-all text-lg font-semibold text-ice-navy">{profile.email}</p>
          {profile.emailVerified ? (
            <p className="mt-1 flex items-center gap-2 font-semibold text-ice-right"><Icon name="check" strokeWidth={3} /> Đã xác nhận</p>
          ) : (
            <div className="mt-2 grid gap-4">
              <p className="leading-relaxed">
                <strong className="text-ice-gold-700">Chưa xác nhận.</strong>{' '}
                {canSend ? 'Mở thư ICE đã gửi và bấm Xác nhận email, để chắc là bạn nhận được thư khi quên mật khẩu.' : 'Trang chưa gửi được thư lúc này. Bạn vẫn học bình thường.'}
              </p>
              {canSend && <Button className="justify-self-start" disabled={resend.sending} onClick={resend.submit} variant="white">{resend.sending ? 'Đang gửi...' : 'Gửi lại thư xác nhận'}</Button>}
              <FormMessage done={resend.done} error={resend.error} />
            </div>
          )}
          {changed && <div className="mt-4"><FormMessage done={canSend && !profile.emailVerified ? 'Đã đổi email. Bạn mở hộp thư mới để xác nhận nhé.' : 'Đã lưu email.'} /></div>}
          <Button aria-expanded={editing} className="mt-4 min-h-11" onClick={() => { setEditing(!editing); setChanged(false) }} size="sm" variant="white">{editing ? 'Thôi, không đổi' : 'Đổi email'}</Button>
        </>
      ) : <p className="mt-2 leading-relaxed">Thêm email để tự lấy lại được mật khẩu khi quên.</p>}
      {editing && <ChangeEmailForm canSend={canSend} onChange={handleChange} profile={profile} />}
    </Section>
  )
}

export function WeeklyEmailSection({ profile, canSend, onChange }) {
  const id = useId()
  const { sending, error, submit } = useSubmit(async () => { onChange(await updateAccount({ weeklyEmail: !profile.weeklyEmail })) }, { fallback: 'Chưa đổi được. Bạn thử lại nhé.' })
  return (
    <Section title="Thư tổng kết hằng tuần">
      <label className="mt-3 flex min-h-11 items-start gap-4" htmlFor={id}>
        <input aria-describedby={`${id}-hint`} checked={Boolean(profile.weeklyEmail)} className="mt-0.5 size-6 shrink-0 accent-ice-navy" disabled={sending} id={id} onChange={() => submit()} type="checkbox" />
        <span className="font-semibold text-ice-navy">Gửi cho mình mỗi tuần một thư</span>
      </label>
      <p className="mt-2 leading-relaxed" id={`${id}-hint`}>
        Thư cho biết tuần qua bạn làm mấy đề, học mấy ngày và bao nhiêu từ tới hạn ôn. Tắt lúc nào cũng được.
        {profile.weeklyEmail && !profile.emailVerified && ' Bạn cần xác nhận email thì ICE mới gửi.'}
        {profile.weeklyEmail && !canSend && ' Trang chưa gửi được thư lúc này, khi nào gửi được ICE sẽ gửi.'}
      </p>
      <div className="mt-3 empty:hidden">{error && <FormMessage error={error} />}</div>
    </Section>
  )
}

function ChangePasswordForm({ profile, minLength }) {
  const { sending, error, done, submit, clear } = useSubmit(async ({ current, next }, form) => {
    await changePassword(current, next)
    form.reset()
  }, { fallback: 'Chưa đổi được mật khẩu. Bạn thử lại nhé.', done: 'Đã đổi mật khẩu. Các máy khác phải đăng nhập lại.' })
  return (
    <form className="mt-5 grid gap-5" onChange={clear} onSubmit={submit}>
      <input autoComplete="username" hidden readOnly type="text" value={(hasOwnUsername(profile) ? profile.username : profile.email) ?? ''} />
      <PasswordField autoComplete="current-password" label="Mật khẩu hiện tại" name="current" required />
      <PasswordField autoComplete="new-password" hint={`Ít nhất ${minLength} ký tự.`} label="Mật khẩu mới" minLength={minLength} name="next" required />
      <FormMessage done={done} error={error} />
      <Button className="justify-self-start" disabled={sending} type="submit" variant="navy">{sending ? 'Đang đổi...' : 'Đổi mật khẩu'}</Button>
    </form>
  )
}

function FirstPassword({ profile, canSend }) {
  const { sending, error, done, submit } = useSubmit(() => requestPasswordReset(profile.email), { done: 'Đã gửi. Mở thư và bấm nút trong đó để đặt mật khẩu.' })
  return (
    <div className="mt-2 grid gap-4">
      <p className="leading-relaxed">Bạn đang đăng nhập bằng Google nên chưa có mật khẩu. Muốn đăng nhập thêm bằng email thì đặt một mật khẩu.</p>
      {canSend && profile.email ? (
        <>
          <FormMessage done={done} error={error} />
          <Button className="justify-self-start" disabled={sending} onClick={submit} variant="white">{sending ? 'Đang gửi...' : 'Gửi mình đường dẫn đặt mật khẩu'}</Button>
        </>
      ) : <p className="leading-relaxed">Trang chưa gửi được thư lúc này. Cần mật khẩu thì gọi ICE <PhoneLinks />.</p>}
    </div>
  )
}

export function PasswordSection({ profile, canSend, minLength = 8 }) {
  return (
    <Section title="Mật khẩu">
      {profile.hasPassword ? <ChangePasswordForm minLength={minLength} profile={profile} /> : <FirstPassword canSend={canSend} profile={profile} />}
    </Section>
  )
}

export function ReportSection({ profile, onChange }) {
  const [status, setStatus] = useState('')
  const [closing, setClosing] = useState(false)
  const token = profile.reportToken
  const url = token && typeof window !== 'undefined' ? getReportUrl(window.location.origin, token) : ''
  const open = useSubmit(async () => { onChange({ ...profile, reportToken: await openReportLink() }) }, { fallback: 'Chưa tạo được đường dẫn. Bạn thử lại nhé.' })
  const close = useSubmit(async () => {
    await closeReportLink()
    onChange({ ...profile, reportToken: null })
    setClosing(false)
    setStatus('Đã tắt. Đường dẫn cũ không mở được nữa.')
  }, { fallback: 'Chưa tắt được. Bạn thử lại nhé.' })

  async function copy() {
    setStatus(await copyText(url) ? 'Đã chép, dán vào Zalo gửi ba mẹ nhé.' : 'Máy không cho chép tự động. Bạn nhấn giữ vào đường dẫn để chép.')
  }

  async function share() {
    track('report_shared')
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Báo cáo học tiếng Anh', text: 'Ba mẹ xem việc học tiếng Anh của con ở đây nhé.', url })
        return
      } catch (error) {
        if (error?.name === 'AbortError') return
      }
    }
    await copy()
  }

  return (
    <Section title="Báo cáo cho ba mẹ">
      <p className="mt-2 leading-relaxed">
        Ba mẹ mở đường dẫn là xem được, không cần tài khoản. Ba mẹ thấy: tên gọi của bạn, ngày nào có học, tên và điểm từng đề, dạng bài mạnh và yếu, điểm mục tiêu, số từ đã lưu.
        Ba mẹ không thấy email, số điện thoại hay nội dung câu bạn làm sai.
      </p>
      {token ? (
        <div className="mt-5 grid gap-4">
          <p className="select-all break-all rounded-2xl bg-ice-mist px-4 py-3 font-medium text-ice-navy">{url}</p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={share}><Icon name="share" /> Gửi ba mẹ</Button>
            <Button onClick={copy} variant="white"><Icon name="copy" /> Chép đường dẫn</Button>
            <Button href={url} rel="noreferrer" target="_blank" variant="white"><Icon name="external" /> Xem thử</Button>
          </div>
          <p className="leading-relaxed text-ice-muted">Ai có đường dẫn này đều xem được, nên bạn chỉ gửi cho người nhà.</p>
          {closing ? (
            <div className="rounded-2xl bg-ice-gold-50 p-5" role="group" aria-label="Tắt báo cáo">
              <p className="leading-relaxed">Tắt rồi thì đường dẫn này hỏng hẳn. Lần sau bật lại, bạn phải gửi ba mẹ đường dẫn mới.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button disabled={close.sending} onClick={close.submit} variant="navy">{close.sending ? 'Đang tắt...' : 'Tắt đường dẫn'}</Button>
                <Button onClick={() => setClosing(false)} variant="white">Giữ lại</Button>
              </div>
            </div>
          ) : <Button className="min-h-11 justify-self-start" onClick={() => { setClosing(true); setStatus('') }} size="sm" variant="white">Tắt đường dẫn này</Button>}
        </div>
      ) : (
        <Button className="mt-5" disabled={open.sending} onClick={() => { setStatus(''); open.submit() }}><Icon name="link" /> {open.sending ? 'Đang tạo...' : 'Tạo đường dẫn'}</Button>
      )}
      <div className="mt-4 empty:hidden">{(open.error || close.error) && <FormMessage error={open.error || close.error} />}</div>
      <p aria-live="polite" className="mt-3 font-semibold text-ice-right empty:hidden">{status}</p>
    </Section>
  )
}

export function DeleteSection({ profile, onDeleted }) {
  const [opened, setOpened] = useState(false)
  const [typed, setTyped] = useState('')
  const { sending, error, submit, clear } = useSubmit(async () => {
    await deleteAccount()
    onDeleted()
    logout({ clean: true })
  }, { fallback: 'Chưa xóa được tài khoản. Bạn thử lại nhé.' })

  if (profile.role === 'STUDENT') {
    return (
      <Section title="Xóa tài khoản">
        <p className="mt-2 leading-relaxed">Bạn là học viên đã đóng học phí nên ICE xóa giúp để tránh bấm nhầm. Bạn gọi ICE <PhoneLinks />.</p>
      </Section>
    )
  }
  return (
    <Section title="Xóa tài khoản">
      <p className="mt-2 leading-relaxed">
        Xóa là mất hẳn, ICE không lấy lại được: điểm và lịch sử làm đề, từ đã lưu, sổ câu sai, lộ trình và đường dẫn báo cáo của ba mẹ.
        Đơn ghi danh hoặc số điện thoại bạn từng để lại để được tư vấn thì ICE vẫn giữ. Muốn xóa cả phần đó, bạn gọi ICE <PhoneLinks />.
      </p>
      {opened ? (
        <form className="mt-5 grid gap-5" onSubmit={submit}>
          <TextField autoCapitalize="characters" autoComplete="off" label="Gõ chữ XÓA để xác nhận" onChange={(event) => { setTyped(event.target.value); clear() }} value={typed} />
          <FormMessage error={error} />
          <div className="flex flex-wrap gap-3">
            <Button disabled={sending || !isDeleteConfirmed(typed)} type="submit" variant="navy"><Icon name="trash" /> {sending ? 'Đang xóa...' : 'Xóa tài khoản của mình'}</Button>
            <Button onClick={() => { setOpened(false); setTyped(''); clear() }} variant="white">Thôi, giữ lại</Button>
          </div>
        </form>
      ) : <Button className="mt-5" onClick={() => setOpened(true)} variant="white">Mình muốn xóa tài khoản</Button>}
    </Section>
  )
}
