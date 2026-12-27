import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Logo } from '../components/Brand'
import { MockStatsSection } from '../components/MockStatsSection'
import { Button, PageLoading } from '../components/ui'
import { getAuthProfile, logout } from '../services/api'
import { getUserRoles, hasUserRole } from '../utils/authRoles'

function readStoredProfile() {
  try {
    return JSON.parse(localStorage.getItem('currentUser') || 'null')
  } catch {
    return null
  }
}

/** Trang giáo viên: thống kê thi thử, và lối sang khu quản lý đề. */
export function TeacherPage() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState(readStoredProfile)
  const [access, setAccess] = useState(() => (localStorage.getItem('accessToken') ? 'checking' : 'unauthorized'))

  useEffect(() => {
    if (!localStorage.getItem('accessToken')) return undefined
    let active = true
    getAuthProfile()
      .then((current) => {
        if (!active) return
        setProfile(current)
        setAccess(hasUserRole(current, 'TEACHER') ? 'authorized' : 'unauthorized')
      })
      .catch(() => { if (active) setAccess('unauthorized') })
    return () => { active = false }
  }, [])

  if (access === 'checking') return <PageLoading />
  if (access === 'unauthorized') {
    const destination = getUserRoles(profile).includes('ADMIN') ? '/quan-tri' : '/'
    return <Navigate replace to={localStorage.getItem('accessToken') ? destination : '/dang-nhap'} />
  }

  return (
    <>
      <header className="sticky top-0 z-40 bg-white shadow-[0_1px_0_var(--color-ice-line)]">
        <div className="shell flex min-h-16 flex-wrap items-center gap-x-5 gap-y-2 py-2">
          <Logo className="mr-auto" height={28} />
          <span className="max-w-56 truncate font-semibold max-sm:hidden">{profile?.fullName || profile?.username}</span>
          <Button size="sm" to="/quan-tri" variant="navy">Quản lý đề</Button>
          <Button onClick={() => { logout(); navigate('/dang-nhap', { replace: true }) }} size="sm" variant="white">Đăng xuất</Button>
        </div>
      </header>
      <main className="shell pb-16 pt-8" id="noi-dung"><MockStatsSection /></main>
    </>
  )
}
