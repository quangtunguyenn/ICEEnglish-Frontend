import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Logo, WavingMascot } from '../components/Brand'
import { Icon } from '../components/Icon'
import { Button } from '../components/ui'
import { CONTACT } from '../config/site'
import { getApiErrorMessage, getAuthProfile, loginStudent } from '../services/api'
import { getUserRoles } from '../utils/authRoles'

function getLoginErrorMessage(error) {
  if (error?.response?.status === 401) return 'Tên đăng nhập hoặc mật khẩu chưa đúng. Bạn kiểm tra lại giúp nhé.'
  if (error?.request && !error.response) return 'Chưa kết nối được. Bạn kiểm tra mạng rồi thử lại nhé.'
  return getApiErrorMessage(error, 'Không thể đăng nhập. Vui lòng thử lại.')
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [credentials, setCredentials] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const phone = CONTACT.phones[0]

  function updateField(event) {
    const { name, value } = event.target
    setCredentials((current) => ({ ...current, [name]: value }))
    if (error) setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (!credentials.username.trim() || !credentials.password) {
      setError('Bạn điền tên đăng nhập và mật khẩu nhé.')
      return
    }

    setSubmitting(true)
    try {
      const loginResult = await loginStudent({ username: credentials.username.trim(), password: credentials.password })
      let profile = loginResult?.user || loginResult?.student || null
      if (!profile || !getUserRoles(profile).length) {
        try {
          profile = await getAuthProfile()
        } catch (profileError) {
          setError(profileError?.request && !profileError.response
            ? 'Đăng nhập được rồi nhưng mạng chập chờn. Bạn thử lại một lần nữa nhé.'
            : getApiErrorMessage(profileError, 'Đăng nhập được rồi nhưng chưa lấy được thông tin tài khoản.'))
          return
        }
      }

      const roles = getUserRoles(profile)
      if (!roles.length) {
        setError('Tài khoản này chưa được phân quyền. Bạn liên hệ ICE để được hỗ trợ.')
        return
      }
      const requestedPath = location.state?.from?.pathname
        ? `${location.state.from.pathname}${location.state.from.search || ''}`
        : ''
      const destination = roles.includes('ADMIN')
        ? '/quan-tri'
        : roles.includes('TEACHER')
          ? '/giao-vien'
          : requestedPath === '/quan-tri' || requestedPath === '/giao-vien' ? '/' : requestedPath || '/'
      navigate(destination, { replace: true })
    } catch (requestError) {
      setError(getLoginErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]" id="noi-dung">
      <section className="flex flex-col px-5 py-5 sm:px-10 lg:order-2">
        <Link aria-label="ICE English, về trang chủ" className="inline-flex min-h-11 items-center self-start rounded-lg" to="/">
          <Logo height={34} />
        </Link>
        <div className="mx-auto my-auto w-full max-w-md py-10">
          <h1 className="display-3">Đăng nhập học viên</h1>
          <p className="mt-2 leading-relaxed">Dùng tài khoản ICE cấp khi bạn vào học.</p>
          <form className="mt-7 grid gap-5" noValidate onSubmit={handleSubmit}>
            <label className="block">
              <span className="mb-2 block font-bold text-ice-navy">Tên đăng nhập</span>
              <input
                autoCapitalize="none"
                autoComplete="username"
                autoCorrect="off"
                className="field"
                name="username"
                onChange={updateField}
                required
                spellCheck="false"
                type="text"
                value={credentials.username}
              />
            </label>
            <div>
              <label className="mb-2 block font-bold text-ice-navy" htmlFor="login-password">Mật khẩu</label>
              <div className="relative">
                <input
                  autoComplete="current-password"
                  className="field pr-20"
                  id="login-password"
                  name="password"
                  onChange={updateField}
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={credentials.password}
                />
                <button
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 rounded-xl px-4 font-semibold text-ice-navy hover:text-ice-blue"
                  onClick={() => setShowPassword((current) => !current)}
                  type="button"
                >
                  {showPassword ? 'Ẩn' : 'Hiện'}
                </button>
              </div>
            </div>
            {error && <p className="rounded-xl bg-ice-wrong-soft px-4 py-3 font-medium text-ice-wrong" role="alert">{error}</p>}
            <Button disabled={submitting} size="lg" type="submit" variant="navy">{submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</Button>
          </form>
          <p className="mt-4 text-center text-ice-muted">
            Quên mật khẩu? Gọi <a className="link whitespace-nowrap" href={`tel:${phone.tel}`}>{phone.label}</a> để ICE cấp lại.
          </p>

          <div className="mt-9 border-t border-ice-line pt-7">
            <p className="font-bold text-ice-navy">Chưa phải học viên?</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Button to="/luyen-de" variant="white">Làm đề miễn phí</Button>
              <Button to="/#tu-van">Nhận tư vấn</Button>
            </div>
          </div>
        </div>
      </section>

      <section aria-hidden="true" className="relative hidden overflow-hidden bg-ice-navy text-white lg:flex lg:flex-col lg:justify-end">
        <div className="absolute inset-0 bg-[url(/brand/bubbles.svg)] bg-[length:22rem] opacity-[0.07]" />
        <div className="relative px-14 pt-16 xl:px-20">
          <p className="display-2 text-white">Hôm nay<br />mình <span className="text-ice-gold">gỡ thêm một câu</span> nhé.</p>
          <p className="lead mt-5 flex items-center gap-3 text-white/85"><Icon className="text-ice-gold" name="target" /> 4 câu đúng là lên 1 điểm.</p>
        </div>
        <WavingMascot className="relative ml-[12%] mt-10 w-[68%] max-w-[36rem]" />
      </section>
    </main>
  )
}
