import { Link, Navigate, useLocation } from 'react-router-dom'
import { AuthPage } from '../components/account/AuthPage'
import { EMAIL_INPUT, FormMessage, PasswordField, TextField } from '../components/account/fields'
import { GoogleButton } from '../components/account/GoogleButton'
import { Icon } from '../components/Icon'
import { Button } from '../components/ui'
import { useSession } from '../hooks/useSession'
import { useStudy } from '../hooks/useStudy'
import { useSubmit } from '../hooks/useSubmit'
import { registerAccount } from '../services/account'
import { countWords } from '../study/store'
import { getLandingPath } from '../utils/authRoles'

const BENEFITS = ['Điểm, từ vựng, sổ câu sai theo bạn trên mọi máy', 'Lịch ôn tự nhắc trước khi bạn quên', 'Một đường dẫn để ba mẹ xem con học']

export function RegisterPage() {
  const session = useSession()
  const { state } = useLocation()
  const { words, progress } = useStudy()
  const { sending, error, submit, clear } = useSubmit(
    ({ fullName, email, password }) => registerAccount({ fullName: fullName.trim(), email: email.trim(), password }),
    { fallback: 'Chưa tạo được tài khoản. Bạn thử lại nhé.' },
  )
  if (session) return <Navigate replace to={getLandingPath(session, state?.from)} />

  const saved = [
    [Object.keys(progress.history).length, 'bài đã làm'],
    [countWords(words), 'từ đã lưu'],
  ].filter(([count]) => count > 0).map(([count, label]) => `${count} ${label}`).join(' và ')

  return (
    <AuthPage
      description={saved ? `Tạo xong, ${saved} trên máy này được chuyển vào tài khoản của bạn.` : 'Miễn phí, chưa tới một phút.'}
      note="Tài khoản miễn phí, dùng tới ngày thi."
      slogan={<>Học tới đâu,<br /><span className="text-ice-gold">giữ lại tới đó.</span></>}
      title="Tạo tài khoản miễn phí"
    >
      <GoogleButton text="signup_with" />
      <form className="mt-6 grid gap-5" onChange={clear} onSubmit={submit}>
        <TextField autoComplete="name" label="Họ và tên" maxLength={100} name="fullName" placeholder="Nguyễn Văn An" required />
        <TextField {...EMAIL_INPUT} label="Email" name="email" placeholder="ten@gmail.com" required />
        <PasswordField autoComplete="new-password" hint="Ít nhất 8 ký tự." minLength={8} name="password" required />
        <FormMessage error={error} />
        <Button disabled={sending} size="lg" type="submit">{sending ? 'Đang tạo...' : 'Tạo tài khoản'}</Button>
      </form>
      <p className="mt-4 text-center text-sm leading-relaxed text-ice-muted">
        ICE chỉ dùng email để bạn đăng nhập, lấy lại mật khẩu và nhận nhắc học nếu bạn bật. Xem <Link className="link" to="/chinh-sach-bao-mat">chính sách bảo mật</Link>.
      </p>
      <ul className="mt-7 grid gap-3 border-t border-ice-line pt-6">
        {BENEFITS.map((item) => <li className="flex gap-3" key={item}><Icon className="mt-0.5 text-ice-right" name="check" strokeWidth={3} /> {item}</li>)}
      </ul>
      <p className="mt-6">Đã có tài khoản? <Link className="link inline-flex min-h-11 items-center" state={state} to="/dang-nhap">Đăng nhập</Link></p>
    </AuthPage>
  )
}
