import { useEffect, useState, useSyncExternalStore } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Mascot } from '../components/Brand'
import { Icon } from '../components/Icon'
import { Bubble, Button } from '../components/ui'
import { EXAM } from '../config/site'
import { getApiErrorMessage, getAuthProfile, getGuestExams, getMockExams } from '../services/api'
import { getMockLoginError, guestMockProfile } from '../utils/mockExamCredentials'

function subscribeAuth(callback) {
  window.addEventListener('iceenglish:auth-change', callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener('iceenglish:auth-change', callback)
    window.removeEventListener('storage', callback)
  }
}

function getToken() {
  return typeof localStorage === 'undefined' ? null : localStorage.getItem('accessToken')
}

async function findExamTitle(examId, guest) {
  if (guest) {
    const exams = await getGuestExams('MOCK')
    if (!Array.isArray(exams)) throw new Error('Không thể tải danh sách đề thi lúc này. Vui lòng tải lại trang.')
    const exam = exams.find((item) => String(item.id) === examId)
    if (!exam) throw new Error('Không tìm thấy đề thi thử đã chọn.')
    return exam.title || exam.name || 'Đề thi thử'
  }
  let page = 0
  let totalPages = 1
  while (page < totalPages && page < 200) {
    const result = await getMockExams({ page, size: 100 })
    if (!Array.isArray(result?.items)) throw new Error('Không thể tải danh sách đề thi lúc này. Vui lòng tải lại trang.')
    const exam = result.items.find((item) => String(item.id) === examId)
    if (exam) return exam.title || exam.name || 'Đề thi thử'
    totalPages = Number(result.totalPages) || 0
    page += 1
  }
  throw new Error('Không tìm thấy đề thi thử đã chọn.')
}

function genderLabel(gender) {
  if (typeof gender !== 'string' || !gender.trim()) return ''
  return { MALE: 'Nam', FEMALE: 'Nữ', OTHER: 'Khác' }[gender.trim().toUpperCase()] || gender
}

// Ngày sinh từ API ở dạng yyyy-mm-dd, hiển thị theo thói quen Việt Nam: dd/mm/yyyy.
function formatDob(dob) {
  if (typeof dob !== 'string' || !dob.trim()) return ''
  const match = dob.trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
  return match ? `${match[3]}/${match[2]}/${match[1]}` : dob
}

export function MockExamEntrance() {
  const { examId } = useParams()
  const token = useSyncExternalStore(subscribeAuth, getToken, getToken)
  return <EntranceContent examId={examId} guest={!token} key={`${examId}:${token || 'guest'}`} />
}

/** Bước đăng nhập và kiểm tra thông tin giống phòng thi trên máy tính. */
function EntranceContent({ examId, guest }) {
  const location = useLocation()
  const navigate = useNavigate()
  const initialTitle = typeof location.state?.examTitle === 'string' ? location.state.examTitle.trim() : ''
  const [title, setTitle] = useState(initialTitle)
  const [titleError, setTitleError] = useState('')
  const [profile, setProfile] = useState(guest ? guestMockProfile : null)
  const [profileError, setProfileError] = useState('')
  const [retry, setRetry] = useState(0)
  const [studentIrn, setStudentIrn] = useState(guest ? guestMockProfile.studentIrn : '')
  const [password, setPassword] = useState(guest ? guestMockProfile.passwordMock : '')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [signedIn, setSignedIn] = useState(false)

  useEffect(() => {
    if (initialTitle) return undefined
    let active = true
    findExamTitle(examId, guest)
      .then((value) => { if (active) setTitle(value) })
      .catch((requestError) => {
        if (active) setTitleError(getApiErrorMessage(requestError, 'Không thể tải thông tin đề thi.'))
      })
    return () => { active = false }
  }, [examId, guest, initialTitle, retry])

  useEffect(() => {
    if (guest) return undefined
    let active = true
    getAuthProfile()
      .then((value) => {
        if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Hồ sơ học sinh không hợp lệ. Vui lòng thử lại.')
        if (active) setProfile(value)
      })
      .catch((requestError) => {
        if (active) setProfileError(getApiErrorMessage(requestError, 'Không thể tải hồ sơ học sinh.'))
      })
    return () => { active = false }
  }, [guest, retry])

  function retryLoading() {
    setTitleError('')
    setProfileError('')
    setRetry((value) => value + 1)
  }

  // Sửa ô nhập thì xóa thông báo lỗi cũ để không gây hiểu nhầm.
  function handleField(setter) {
    return (event) => {
      setter(event.target.value)
      if (error) setError('')
    }
  }

  function fillForMe() {
    const loginError = getMockLoginError(profile, profile?.studentIrn ?? '', profile?.passwordMock ?? '')
    if (loginError) {
      setError(loginError)
      return
    }
    setError('')
    setStudentIrn(profile.studentIrn.trim())
    setPassword(profile.passwordMock)
  }

  const enterRoom = () => navigate(`/thi-thu/${encodeURIComponent(examId)}`)

  function handleLogin(event) {
    event.preventDefault()
    if (!profile || !title) return
    if (guest) {
      enterRoom()
      return
    }
    const loginError = getMockLoginError(profile, studentIrn, password)
    if (loginError) {
      setError(loginError)
      return
    }
    setError('')
    setSignedIn(true)
  }

  function signOut() {
    setSignedIn(false)
    setStudentIrn('')
    setPassword('')
    setShowPassword(false)
  }

  const loading = !title || !profile
  const loadError = titleError || profileError
  const invalid = error ? { 'aria-describedby': 'mock-login-error', 'aria-invalid': true } : {}
  const readOnlyField = 'field bg-ice-mist'

  return (
    <div className="on-navy relative flex min-h-dvh flex-col overflow-hidden bg-ice-navy text-white">
      <div aria-hidden="true" className="absolute inset-0 bg-[url(/brand/bubbles.svg)] bg-[length:22rem] opacity-[0.06] [mask-image:linear-gradient(115deg,#000,transparent_75%)]" />
      <div className="shell relative flex min-h-16 items-center py-3">
        <Link className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 font-semibold hover:text-ice-gold" to="/thi-thu">
          <Icon name="arrowLeft" /> Về danh sách thi thử
        </Link>
      </div>

      <div className="shell relative my-auto grid items-center gap-7 pb-10 pt-2 lg:grid-cols-[1fr_27rem] lg:gap-16 lg:pb-16">
        <div>
          <h1 className="display-2 text-white"><span className="whitespace-nowrap">Phòng thi thử</span> <span className="whitespace-nowrap text-ice-gold">tiếng Anh</span></h1>
          <ul className="mt-6 grid gap-3 text-lg max-lg:hidden">
            {[
              `${EXAM.questions} câu, ${EXAM.minutes} phút, đúng cấu trúc đề tốt nghiệp THPT ${EXAM.year}.`,
              'Đồng hồ chạy liên tục, hết giờ máy tự nộp bài.',
              guest ? 'Nộp xong biết điểm và xem lời giải ngay.' : 'Mỗi đề chỉ thi một lần, hãy chọn chỗ ngồi yên tĩnh.',
            ].map((text) => (
              <li className="flex items-start gap-3" key={text}>
                <Bubble on="gold" size="1.8rem"><Icon name="check" size="1rem" strokeWidth={3.5} /></Bubble>
                <span className="max-w-md leading-relaxed">{text}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 leading-relaxed text-white/85 lg:hidden">
            {EXAM.questions} câu, {EXAM.minutes} phút, hết giờ máy tự nộp.{!guest && ' Mỗi đề chỉ thi một lần.'}
          </p>
          <Mascot className="mt-8 hidden h-72 w-auto lg:block" eager pose="chitay" sizes="28rem" />
        </div>

        {signedIn ? (
          <section aria-labelledby="candidate-title" className="sheet animate-fade p-6 sm:p-8">
            <h2 className="text-2xl font-extrabold" id="candidate-title">Kiểm tra thông tin thí sinh</h2>
            <dl className="mt-5 grid gap-x-6 gap-y-3">
              {[
                ['Họ và tên', profile.fullName],
                ['Số báo danh', profile.studentIrn],
                ['Ngày sinh', formatDob(profile.dob)],
                ['Giới tính', genderLabel(profile.gender)],
                ['Môn thi', 'Tiếng Anh'],
                ['Đợt thi', title],
                ['Phòng thi', 'ICE English Online'],
              ].map(([label, value]) => (
                <div className="grid grid-cols-[7.5rem_1fr] gap-3 border-b border-ice-line pb-3" key={label}>
                  <dt className="text-ice-muted">{label}</dt>
                  <dd className="break-words font-bold">{value || 'Chưa cập nhật'}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-7 grid gap-3 sm:grid-cols-[auto_1fr]">
              <Button className="max-sm:order-2" onClick={signOut} variant="white">Quay lại</Button>
              <Button autoFocus onClick={enterRoom}>Vào thi <Icon name="arrowRight" /></Button>
            </div>
          </section>
        ) : (
          <form autoComplete="off" className="sheet p-6 text-ice-text sm:p-8" onSubmit={handleLogin}>
            <h2 className="text-2xl font-extrabold">{guest ? 'Thi thử miễn phí' : 'Đăng nhập dự thi'}</h2>
            <p className="mt-1.5 leading-relaxed">
              {guest
                ? 'Thông tin đã điền sẵn cho bạn, chỉ cần bấm Vào thi.'
                : 'Nhập như ngày thi thật. '}
              {!guest && (
                <button className="link" disabled={!profile} onClick={fillForMe} type="button">Không nhớ? Điền giúp tôi</button>
              )}
            </p>
            <label className="mt-5 block">
              <span className="mb-2 block font-bold text-ice-navy">Mã thí sinh</span>
              <input
                {...invalid}
                autoComplete="off"
                className={guest ? readOnlyField : 'field'}
                name="mock-student-irn"
                onChange={handleField(setStudentIrn)}
                readOnly={guest}
                required
                value={studentIrn}
              />
            </label>
            <div className="mt-4">
              <label className="mb-2 block font-bold text-ice-navy" htmlFor="mock-password">Mật khẩu thi thử</label>
              <div className="relative">
                <input
                  {...invalid}
                  autoComplete="new-password"
                  className={guest ? readOnlyField : 'field pr-20'}
                  id="mock-password"
                  name="mock-practice-password"
                  onChange={handleField(setPassword)}
                  readOnly={guest}
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                />
                {!guest && (
                  <button
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 rounded-xl px-4 font-semibold text-ice-navy hover:text-ice-blue"
                    onClick={() => setShowPassword(!showPassword)}
                    type="button"
                  >
                    {showPassword ? 'Ẩn' : 'Hiện'}
                  </button>
                )}
              </div>
            </div>
            <label className="mt-4 block">
              <span className="mb-2 block font-bold text-ice-navy">Đợt thi</span>
              <input className={readOnlyField} readOnly value={title || 'Đang tải đề thi...'} />
            </label>
            {loadError && (
              <p className="mt-4 rounded-xl bg-ice-wrong-soft px-4 py-3 font-medium text-ice-wrong" role="alert">
                {loadError}{' '}
                <button className="font-bold underline underline-offset-4" onClick={retryLoading} type="button">Thử lại</button>
              </p>
            )}
            {error && (
              <p className="mt-4 rounded-xl bg-ice-wrong-soft px-4 py-3 font-medium text-ice-wrong" id="mock-login-error" role="alert">{error}</p>
            )}
            <Button className="mt-6 w-full" disabled={loading || Boolean(loadError)} size="lg" type="submit">
              {loading && !loadError ? 'Đang tải thông tin...' : guest ? 'Vào thi' : 'Đăng nhập'}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
