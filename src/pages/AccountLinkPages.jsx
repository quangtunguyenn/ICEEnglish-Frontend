// Các trang mở từ một đường dẫn dùng một lần: quên mật khẩu, kích hoạt, xác nhận email, tắt thư.
// Mã nằm sau dấu # nên không gửi lên máy chủ web và không lọt vào nhật ký truy cập.
import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { AuthPage } from '../components/account/AuthPage'
import { EMAIL_INPUT, FormMessage, PasswordField, TextField } from '../components/account/fields'
import { Button } from '../components/ui'
import { CONTACT } from '../config/site'
import { useSession } from '../hooks/useSession'
import { useSubmit } from '../hooks/useSubmit'
import { getApiErrorMessage } from '../services/api'
import { inspectLink, redeemLink, requestPasswordReset, unsubscribe, verifyEmail } from '../services/account'
import { useSite } from '../services/site'
import { getLandingPath } from '../utils/authRoles'

const phone = CONTACT.phones[0]
const CallIce = () => <a className="link whitespace-nowrap" href={`tel:${phone.tel}`}>gọi ICE {phone.label}</a>
// Chỉ 410 mới là đường dẫn đã dùng hoặc hết hạn. Lỗi khác là mạng hay máy chủ bận, thử lại là được.
const isDead = (error) => [400, 404, 410].includes(error?.response?.status)

function TryAgain({ title, onRetry }) {
  return (
    <AuthPage title={title}>
      <p className="mt-3 leading-relaxed">Máy chủ đang khởi động hoặc mạng chập chờn. Đường dẫn của bạn vẫn còn dùng được.</p>
      <Button className="mt-7" onClick={onRetry} variant="navy">Thử lại</Button>
      <p className="mt-5">Vẫn chưa được thì <CallIce />.</p>
    </AuthPage>
  )
}

const getToken = (hash) => hash.replace(/^#/, '').trim()

export function ForgotPasswordPage() {
  const { services, ready } = useSite()
  const [sentTo, setSentTo] = useState('')
  const { sending, error, submit, clear } = useSubmit(async ({ email }) => {
    await requestPasswordReset(email.trim())
    setSentTo(email.trim())
  })

  if (sentTo) {
    return (
      <AuthPage title="Xem hộp thư nhé">
        <p className="mt-3 leading-relaxed">
          Nếu <strong className="break-all text-ice-navy">{sentTo}</strong> có tài khoản ở ICE, đường dẫn đặt lại mật khẩu sẽ tới trong vài phút. Không thấy thì xem cả mục Thư rác. Học viên chưa xác nhận email thì <CallIce /> để lấy đường dẫn.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button to="/dang-nhap" variant="navy">Về trang đăng nhập</Button>
          <Button onClick={() => setSentTo('')} variant="white">Dùng email khác</Button>
        </div>
      </AuthPage>
    )
  }
  // Chưa cài gửi thư thì nói thẳng cách nhanh nhất, không để học sinh ngồi chờ thư.
  if (ready && !services.email) {
    return (
      <AuthPage title="Quên mật khẩu">
        <p className="mt-3 leading-relaxed">Bạn <CallIce />, ICE gửi ngay đường dẫn đặt lại mật khẩu cho bạn.</p>
        <Button className="mt-7" to="/dang-nhap" variant="white">Về trang đăng nhập</Button>
      </AuthPage>
    )
  }
  return (
    <AuthPage description="Nhập email của tài khoản, ICE gửi bạn đường dẫn đặt mật khẩu mới." title="Quên mật khẩu">
      <form className="mt-7 grid gap-5" onChange={clear} onSubmit={submit}>
        <TextField {...EMAIL_INPUT} label="Email" name="email" required />
        <FormMessage error={error} />
        <Button disabled={sending} size="lg" type="submit" variant="navy">{sending ? 'Đang gửi...' : 'Gửi đường dẫn'}</Button>
      </form>
      <p className="mt-5 leading-relaxed">Học viên dùng số điện thoại hoặc không nhớ email thì <CallIce />.</p>
    </AuthPage>
  )
}

const LINK_COPY = {
  RESET: { title: 'Đặt mật khẩu mới', button: 'Lưu mật khẩu mới', text: () => 'Đặt xong là vào học luôn, các máy khác sẽ phải đăng nhập lại.' },
  ACTIVATE: { title: 'Kích hoạt tài khoản', button: 'Vào học', text: (name) => `Chào ${name}! Chọn tên đăng nhập và mật khẩu của riêng bạn.` },
  ADMIN_SETUP: { title: 'Tạo tài khoản quản trị', button: 'Vào trang quản trị', text: () => 'Đường dẫn này chỉ dùng được một lần. Chọn mật khẩu mạnh và không gửi cho ai.' },
}

export function ActivatePage() {
  const { hash } = useLocation()
  const token = getToken(hash)
  const [link, setLink] = useState(null)
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [session, setSession] = useState(null)
  const { sending, error, submit, clear } = useSubmit(async ({ username, password }) => {
    setSession(await redeemLink({ token, username: username?.trim(), password }))
  })

  useEffect(() => {
    if (!token) return undefined
    let active = true
    inspectLink(token)
      .then((info) => { if (active) setLink(info) })
      .catch((requestError) => {
        if (!active) return
        if (isDead(requestError)) setProblem(getApiErrorMessage(requestError, 'Đường dẫn này không dùng được nữa.'))
        else setBusy(true)
      })
    return () => { active = false }
  }, [token, attempt])

  if (session) return <Navigate replace to={getLandingPath(session)} />
  if (busy) return <TryAgain onRetry={() => { setBusy(false); setAttempt(attempt + 1) }} title="Chưa mở được đường dẫn" />
  if (!token || problem) {
    return (
      <AuthPage title="Đường dẫn không dùng được">
        <p className="mt-3 leading-relaxed">{problem || 'Đường dẫn bị thiếu một phần. Bạn mở lại từ tin nhắn hoặc email ICE đã gửi nhé.'}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button to="/dang-nhap" variant="navy">Đăng nhập</Button>
          <Button to="/quen-mat-khau" variant="white">Lấy đường dẫn mới</Button>
        </div>
        <p className="mt-5">Cần giúp thì <CallIce />.</p>
      </AuthPage>
    )
  }
  if (!link) {
    return <AuthPage title="Đang mở đường dẫn"><div className="skeleton mt-7 h-64" role="status"><span className="sr-only">Đang tải</span></div></AuthPage>
  }

  const copy = LINK_COPY[link.purpose] ?? LINK_COPY.RESET
  return (
    <AuthPage description={copy.text(link.fullName || 'bạn')} title={copy.title}>
      <form className="mt-7 grid gap-5" onChange={clear} onSubmit={submit}>
        {link.purpose !== 'RESET' && (
          <TextField
            autoCapitalize="none"
            autoComplete="username"
            autoCorrect="off"
            defaultValue={link.suggestedUsername ?? ''}
            hint={link.suggestedUsername ? 'Dùng luôn số điện thoại cho dễ nhớ, hoặc đổi tên khác.' : 'Chữ không dấu và số, ví dụ quantri.ice.'}
            label="Tên đăng nhập"
            maxLength={50}
            minLength={3}
            name="username"
            required
            spellCheck="false"
          />
        )}
        <PasswordField autoComplete="new-password" hint={`Ít nhất ${link.minPasswordLength} ký tự.`} label="Mật khẩu mới" minLength={link.minPasswordLength} name="password" required />
        <FormMessage error={error} />
        <Button disabled={sending} size="lg" type="submit">{sending ? 'Đang lưu...' : copy.button}</Button>
      </form>
    </AuthPage>
  )
}

// Mã chỉ dùng được một lần, nên mở trang là gọi đúng một lần dù React có gắn lại trang.
const verifications = new Map()
const verifyOnce = (token) => {
  if (!verifications.has(token)) {
    verifications.set(token, verifyEmail(token).catch((error) => {
      verifications.delete(token)
      throw error
    }))
  }
  return verifications.get(token)
}

export function VerifyEmailPage() {
  const { hash } = useLocation()
  const session = useSession()
  const token = getToken(hash)
  const [state, setState] = useState(token ? 'loading' : 'failed')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!token) return undefined
    let active = true
    verifyOnce(token)
      .then(() => { if (active) setState('done') })
      .catch((error) => { if (active) setState(isDead(error) ? 'failed' : 'busy') })
    return () => { active = false }
  }, [token, attempt])

  if (state === 'loading') return <AuthPage title="Đang xác nhận email"><div className="skeleton mt-7 h-14" role="status"><span className="sr-only">Đang tải</span></div></AuthPage>
  if (state === 'busy') return <TryAgain onRetry={() => { setState('loading'); setAttempt(attempt + 1) }} title="Chưa xác nhận được email" />
  if (state === 'failed') {
    return (
      <AuthPage title="Đường dẫn đã dùng hoặc hết hạn">
        <p className="mt-3 leading-relaxed">Có thể email của bạn đã được xác nhận rồi. Chưa chắc thì mở mục Tài khoản để xem và gửi lại thư.</p>
        <Button className="mt-7" to={session ? '/tai-khoan' : '/dang-nhap'} variant="navy">{session ? 'Mở Tài khoản' : 'Đăng nhập'}</Button>
      </AuthPage>
    )
  }
  return (
    <AuthPage title="Email đã được xác nhận">
      <p className="mt-3 leading-relaxed">Từ giờ quên mật khẩu là lấy lại được ngay qua email này.</p>
      <Button className="mt-7" to={session ? '/' : '/dang-nhap'}>{session ? 'Vào học tiếp' : 'Đăng nhập'}</Button>
    </AuthPage>
  )
}

export function UnsubscribePage() {
  const { hash } = useLocation()
  const token = getToken(hash)
  const [done, setDone] = useState(false)
  const { sending, error, submit } = useSubmit(async () => { await unsubscribe(token); setDone(true) })
  return (
    <AuthPage title={done ? 'Đã tắt thư hằng tuần' : 'Tắt thư hằng tuần?'}>
      <p className="mt-3 leading-relaxed">
        {done
          ? 'Bạn vẫn nhận thư khi cần lấy lại mật khẩu. Muốn bật lại thì vào mục Tài khoản.'
          : 'ICE sẽ thôi gửi thư nhắc ôn và tổng kết mỗi tuần. Tài khoản và dữ liệu học vẫn giữ nguyên.'}
      </p>
      <div className="mt-6 grid gap-4">
        <FormMessage error={error} />
        {done ? <Button to="/" variant="navy">Về trang chủ</Button> : <Button disabled={sending || !token} onClick={submit} variant="navy">{sending ? 'Đang tắt...' : 'Tắt thư'}</Button>}
        {!token && <p>Đường dẫn bị thiếu một phần. Bạn <Link className="link" to="/tai-khoan">tắt trong mục Tài khoản</Link> cũng được.</p>}
      </div>
    </AuthPage>
  )
}
