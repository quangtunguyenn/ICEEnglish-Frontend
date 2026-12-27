import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { DeleteSection, EmailSection, PasswordSection, ProfileSection, ReportSection, WeeklyEmailSection } from '../components/account/AccountSections'
import { hasOwnUsername } from '../components/account/accountRules'
import { Button, ErrorNote, PageHeader, SkeletonRows, StateNote } from '../components/ui'
import { useSession } from '../hooks/useSession'
import { getApiErrorMessage, getAuthProfile } from '../services/api'
import { useSite } from '../services/site'

const ROLE_LABELS = { MEMBER: 'Tài khoản miễn phí', STUDENT: 'Học viên ICE Masterclass', TEACHER: 'Tài khoản giảng viên', ADMIN: 'Tài khoản quản trị' }
const STAFF_PASSWORD = 10

function Settings({ isLearner, onDeleted }) {
  const { services, ready } = useSite()
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  // Chưa biết chắc thì cứ coi như gửi được thư, sai thì máy chủ sẽ báo.
  const canSend = !ready || services.email !== false

  useEffect(() => {
    let active = true
    getAuthProfile()
      .then((loaded) => { if (active) setProfile(loaded) })
      .catch((requestError) => { if (active) setError(getApiErrorMessage(requestError, 'Chưa tải được tài khoản.')) })
    return () => { active = false }
  }, [attempt])

  if (error) return <ErrorNote message={error} onRetry={() => { setError(''); setAttempt(attempt + 1) }} title="Chưa mở được tài khoản" />
  if (!profile) return <SkeletonRows className="h-48" rows={3} />
  return (
    <>
      <p className="mb-5 font-semibold text-ice-gold-700">{ROLE_LABELS[profile.role]}{hasOwnUsername(profile) && `, tên đăng nhập ${profile.username}`}</p>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="grid min-w-0 gap-5">
          <ProfileSection onChange={setProfile} profile={profile} />
          <EmailSection canSend={canSend} onChange={setProfile} profile={profile} />
          {isLearner && <WeeklyEmailSection canSend={canSend} onChange={setProfile} profile={profile} />}
        </div>
        <div className="grid min-w-0 gap-5">
          {isLearner && <ReportSection onChange={setProfile} profile={profile} />}
          <PasswordSection canSend={canSend} minLength={isLearner ? undefined : STAFF_PASSWORD} profile={profile} />
          {isLearner && <DeleteSection onDeleted={onDeleted} profile={profile} />}
        </div>
      </div>
    </>
  )
}

export function AccountPage() {
  const session = useSession()
  const location = useLocation()
  const [deleted, setDeleted] = useState(false)

  return (
    <div className="shell pb-16">
      <PageHeader title="Tài khoản" />
      {session && <Settings isLearner={session.isLearner} key={session.userId} onDeleted={() => setDeleted(true)} />}
      {!session && deleted && (
        <StateNote action={<Button to="/" variant="navy">Về trang chủ</Button>} pose="chao" role="status" title="Đã xóa tài khoản">
          Dữ liệu học của bạn không còn trên máy chủ. Đề miễn phí và từ vựng vẫn dùng được mà không cần tài khoản.
        </StateNote>
      )}
      {!session && !deleted && (
        <StateNote
          action={<><Button state={{ from: location }} to="/dang-nhap">Đăng nhập</Button><Button state={{ from: location }} to="/dang-ky" variant="white">Tạo tài khoản miễn phí</Button></>}
          pose="chao"
          title="Bạn chưa đăng nhập"
        >
          Đăng nhập để đổi thông tin, mật khẩu và tạo đường dẫn báo cáo cho ba mẹ. Có tài khoản thì điểm, từ đã lưu và sổ câu sai theo bạn trên mọi máy.
        </StateNote>
      )}
    </div>
  )
}
