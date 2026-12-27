import { Link, Navigate, useLocation } from 'react-router-dom'
import { AuthPage } from '../components/account/AuthPage'
import { FormMessage, PasswordField, TextField } from '../components/account/fields'
import { GoogleButton } from '../components/account/GoogleButton'
import { Button } from '../components/ui'
import { useSession } from '../hooks/useSession'
import { useSubmit } from '../hooks/useSubmit'
import { loginStudent } from '../services/api'
import { getLandingPath } from '../utils/authRoles'

async function login({ username, password }) {
  if (!username.trim() || !password) throw new Error('Bạn điền tên đăng nhập và mật khẩu nhé.')
  try {
    await loginStudent({ username: username.trim(), password })
  } catch (error) {
    if (error?.response?.status === 401) throw new Error('Tên đăng nhập hoặc mật khẩu chưa đúng. Bạn kiểm tra lại giúp nhé.', { cause: error })
    throw error
  }
}

export function LoginPage() {
  const session = useSession()
  const { state } = useLocation()
  const { sending, error, submit, clear } = useSubmit(login, { fallback: 'Chưa đăng nhập được. Bạn thử lại nhé.' })
  // Có phiên là chuyển trang ngay, dù đăng nhập bằng mật khẩu hay bằng Google.
  if (session) return <Navigate replace to={getLandingPath(session, state?.from)} />

  return (
    <AuthPage description="Dùng chung cho tài khoản miễn phí và học viên ICE." title="Đăng nhập">
      <GoogleButton text="signin_with" />
      <form className="mt-6 grid gap-5" noValidate onChange={clear} onSubmit={submit}>
        <TextField autoCapitalize="none" autoComplete="username" autoCorrect="off" label="Email, số điện thoại hoặc tên đăng nhập" maxLength={100} name="username" required spellCheck="false" />
        <PasswordField autoComplete="current-password" name="password" required />
        <FormMessage error={error} />
        <Button disabled={sending} size="lg" type="submit" variant="navy">{sending ? 'Đang đăng nhập...' : 'Đăng nhập'}</Button>
      </form>
      <p className="mt-3 text-center"><Link className="link inline-flex min-h-11 items-center" to="/quen-mat-khau">Quên mật khẩu?</Link></p>
      <div className="mt-6 border-t border-ice-line pt-6">
        <p className="font-bold text-ice-navy">Chưa có tài khoản?</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Button state={state} to="/dang-ky">Tạo tài khoản miễn phí</Button>
          <Button to="/luyen-de" variant="white">Làm đề luôn</Button>
        </div>
      </div>
    </AuthPage>
  )
}
