import { Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, matchPath, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Logo } from '../components/Brand'
import { ChatWidget } from '../components/chat/ChatWidget'
import { Icon } from '../components/Icon'
import { SiteFooter } from '../components/SiteFooter'
import { Button, PageLoading } from '../components/ui'
import { CONTACT, COURSE } from '../config/site'
import { useSession } from '../hooks/useSession'
import { useStudy } from '../hooks/useStudy'
import { getApiErrorMessage, getAuthProfile, logout } from '../services/api'
import { getStats } from '../study/srs'
import { pushStudy } from '../study/store'
import { scrollCurrentPageLinkToTop } from '../utils/navigationScroll'
import { Avatar } from '../components/account/Avatar'
import { PROFILE_CHANGED } from '../services/account'

const TRIAL = '/giu-cho'
// Trang mở đầu bằng khối xanh đậm thì thanh đầu trang cùng màu cho liền.
const NAVY_PAGES = ['/', COURSE.path, '/ve-chung-toi', '/gia-su']

const campaignLink = { label: 'Giả sử mai thi', to: '/gia-su', icon: 'calendar', wide: true }

const guestNavigation = [
  { label: 'Luyện đề', to: '/luyen-de', icon: 'paper' },
  { label: 'Thi thử', to: '/thi-thu', icon: 'clock' },
  { label: 'Từ vựng', to: '/tu-vung', icon: 'cards' },
  { label: 'Đọc hiểu', to: '/doc-hieu', icon: 'book' },
  { label: 'Khóa học', to: COURSE.path, icon: 'cap' },
  { label: 'Kết quả', to: '/vinh-danh', icon: 'target' },
]

const learnerNavigation = [
  { label: 'Góc học tập', to: '/', icon: 'home', end: true },
  guestNavigation[0],
  { label: 'Ôn tập', to: '/on-tap', icon: 'refresh', due: true },
  guestNavigation[2],
  guestNavigation[1],
  guestNavigation[3],
]

const moreLinks = [
  campaignLink,
  { label: 'Ôn tập', to: '/on-tap', icon: 'refresh', due: true },
  { label: 'Cách làm bài', to: '/cach-lam-bai', icon: 'check' },
  { label: 'Lộ trình', to: '/lo-trinh', icon: 'flag' },
  { label: 'Dành cho phụ huynh', to: '/phu-huynh', icon: 'users' },
  { label: 'Về ICE English', to: '/ve-chung-toi', icon: 'user' },
]

const guestTabs = [
  { label: 'Trang chủ', to: '/', icon: 'home', end: true },
  guestNavigation[0],
  guestNavigation[2],
  guestNavigation[4],
  { label: 'Học thử', to: TRIAL, icon: 'calendar' },
]

const learnerTabs = learnerNavigation.slice(0, 5).map((item) => (item.to === '/' ? { ...item, label: 'Góc học' } : item))

// Các trang làm bài chiếm trọn màn hình, có thanh công cụ riêng.
const IMMERSIVE_PATHS = ['/luyen-de/:examId', '/thi-thu/:examId', '/thi-thu/:examId/vao-phong', '/bai-hoc/:videoId/bai-tap']

function subscribeAuth(callback) {
  window.addEventListener('iceenglish:auth-change', callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener('iceenglish:auth-change', callback)
    window.removeEventListener('storage', callback)
  }
}

function getAuthToken() {
  return typeof localStorage === 'undefined' ? null : localStorage.getItem('accessToken')
}

/** Số thẻ tới hạn ôn hôm nay. */
function DueBadge({ className = '' }) {
  const { words, mistakes } = useStudy()
  const due = getStats(words).due + getStats(mistakes.items).due
  if (!due) return null
  return <span className={`grid h-5 min-w-5 place-items-center rounded-full bg-ice-wrong px-1 text-xs font-bold tabular-nums text-white ${className}`}>{due > 99 ? '99+' : due}<span className="sr-only"> thẻ tới hạn</span></span>
}

/** Ẩn thanh đầu trang khi cuộn xuống, hiện lại khi cuộn lên hoặc đưa chuột lên mép trên. */
function useHeaderVisible() {
  const { pathname, search } = useLocation()
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    // oxlint-disable-next-line react-hooks/set-state-in-effect
    setVisible(true)
  }, [pathname, search])

  useEffect(() => {
    let previousY = Math.max(0, window.scrollY)
    let frame = 0

    function update() {
      frame = 0
      const y = Math.max(0, window.scrollY)
      const difference = y - previousY
      if (y > 0 && Math.abs(difference) <= 8) return
      setVisible(y <= 0 || difference < 0)
      previousY = y
    }
    function handleScroll() {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    function handlePointerMove(event) {
      if (event.pointerType === 'mouse' && event.clientY <= 20) setVisible(true)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('pointermove', handlePointerMove)
    }
  }, [])

  return [visible, () => setVisible(true)]
}

function AccountMenu({ onLogout, session }) {
  const token = useSyncExternalStore(subscribeAuth, getAuthToken, getAuthToken)
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [profileState, setProfileState] = useState({ token: null, profile: null, error: '' })
  const [attempt, setAttempt] = useState(0)
  const menuRef = useRef(null)
  const buttonRef = useRef(null)

  useEffect(() => {
    if (!token) return undefined
    let active = true
    getAuthProfile()
      .then((profile) => {
        if (typeof profile?.fullName !== 'string' || !profile.fullName.trim()) {
          throw new Error('Hồ sơ chưa có họ tên. Vui lòng thử lại.')
        }
        if (active) setProfileState({ token, profile, error: '' })
      })
      .catch((error) => {
        if (active) {
          setProfileState({
            token,
            profile: null,
            error: getApiErrorMessage(error, 'Không thể tải thông tin tài khoản. Vui lòng thử lại.'),
          })
        }
      })
    return () => { active = false }
  }, [token, attempt])

  useEffect(() => {
    // oxlint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return undefined
    function handlePointerDown(event) {
      if (!menuRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [open])

  useEffect(() => {
    const reload = () => setAttempt((value) => value + 1)
    window.addEventListener(PROFILE_CHANGED, reload)
    return () => window.removeEventListener(PROFILE_CHANGED, reload)
  }, [])

  const current = profileState.token === token ? profileState : null
  const fullName = current?.profile?.fullName?.trim()
  const itemClass = 'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left font-semibold text-ice-navy hover:bg-ice-sky'

  return (
    <div
      className="relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation()
          setOpen(false)
          buttonRef.current?.focus()
        }
      }}
      ref={menuRef}
    >
      <button
        aria-controls="account-menu"
        aria-expanded={open}
        aria-label="Tài khoản"
        className="rounded-full"
        onClick={() => setOpen(!open)}
        ref={buttonRef}
        type="button"
      >
        <Avatar avatar={current?.profile?.avatar} fullName={fullName} />
      </button>
      {open && (
        <div className="panel animate-pop absolute right-0 top-full z-50 mt-3 w-72 origin-top-right p-3 text-ice-text" id="account-menu">
          <div className="px-3 pb-3 pt-2">
            {fullName ? (
              <p className="break-words text-lg font-bold leading-snug text-ice-navy">{fullName}</p>
            ) : current?.error ? (
              <div className="text-ice-wrong" role="alert">
                <p>{current.error}</p>
                <button
                  className="mt-2 font-bold underline underline-offset-4"
                  onClick={() => {
                    setProfileState({ token, profile: null, error: '' })
                    setAttempt((value) => value + 1)
                  }}
                  type="button"
                >
                  Thử lại
                </button>
              </div>
            ) : (
              <p className="text-ice-muted" role="status">Đang tải thông tin...</p>
            )}
          </div>
          <nav aria-label="Trang khác" className="border-t border-ice-line pt-2">
            {session.isLearner && <Link className={itemClass} to="/tai-khoan"><Icon className="text-ice-blue" name="settings" /> Tài khoản</Link>}
            {session.role === 'ADMIN' && <Link className={itemClass} to="/quan-tri"><Icon className="text-ice-blue" name="settings" /> Trang quản trị</Link>}
            {session.role === 'TEACHER' && <Link className={itemClass} to="/giao-vien"><Icon className="text-ice-blue" name="settings" /> Trang giáo viên</Link>}
            {session.isMember && <Link className={itemClass} to="/ghi-danh"><Icon className="text-ice-blue" name="cap" /> Vào lớp ICE</Link>}
            {session.isLearner && <Link className={itemClass} to="/lo-trinh"><Icon className="text-ice-blue" name="flag" /> Lộ trình</Link>}
            <Link className={itemClass} to={COURSE.path}><Icon className="text-ice-blue" name="cap" /> Khóa học</Link>
            <Link className={itemClass} to="/vinh-danh"><Icon className="text-ice-blue" name="target" /> Kết quả học viên</Link>
            <Link className={itemClass} to="/ve-chung-toi"><Icon className="text-ice-blue" name="user" /> Về ICE English</Link>
          </nav>
          <div className="mt-2 border-t border-ice-line pt-2">
            <button className={itemClass} onClick={onLogout} type="button">
              <Icon className="text-ice-blue" name="logout" /> Đăng xuất
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function MobileMenu({ dialogRef }) {
  const close = () => dialogRef.current?.close()
  return (
    <dialog
      aria-label="Menu"
      className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-[min(22rem,88vw)] max-w-none overflow-y-auto overscroll-contain bg-white p-0 text-ice-text backdrop:bg-ice-ink/60 open:animate-[menu-in_0.28s_cubic-bezier(0.2,0.8,0.2,1)]"
      onClick={(event) => {
        if (event.target === event.currentTarget || event.target.closest('a')) close()
      }}
      ref={dialogRef}
    >
      <div className="flex min-h-full flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between">
          <Logo height={26} />
          <button aria-label="Đóng menu" className="-mr-2 grid size-12 place-items-center rounded-xl text-ice-navy" onClick={close} type="button">
            <Icon name="close" size="1.6rem" />
          </button>
        </div>
        <nav aria-label="Menu" className="mt-4 grid">
          {[...guestNavigation, ...moreLinks].map((item) => (
            <NavLink
              className={({ isActive }) => `flex min-h-12 items-center gap-4 rounded-2xl px-3 text-lg font-bold text-ice-navy ${isActive ? 'bg-ice-gold-100' : 'hover:bg-ice-mist'}`}
              key={item.to}
              to={item.to}
            >
              <Icon className="text-ice-blue" name={item.icon} /> {item.label} {item.due && <DueBadge className="ml-auto" />}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 grid gap-3">
          <Button to={TRIAL}>Học thử miễn phí</Button>
          <Button to="/dang-ky" variant="white">Tạo tài khoản</Button>
          <Button to="/ghi-danh" variant="white">Ghi danh vào lớp</Button>
        </div>
        <div className="mt-auto pt-8">
          <p className="text-ice-muted">Hỏi trực tiếp ICE</p>
          {CONTACT.phones.map((phone) => (
            <a className="flex min-h-11 items-center gap-2 text-xl font-bold text-ice-navy" href={`tel:${phone.tel}`} key={phone.tel}>
              <Icon className="text-ice-gold-600" name="phone" /> {phone.label}
            </a>
          ))}
        </div>
      </div>
    </dialog>
  )
}

function SiteHeader({ session, navy, visible, onReveal, headerRef, onLogout }) {
  const menuRef = useRef(null)
  const { pathname, hash } = useLocation()

  useEffect(() => { menuRef.current?.close() }, [pathname, hash])

  return (
    <header
      className={`sticky top-0 z-50 pt-[env(safe-area-inset-top)] transition-transform duration-300 ${navy ? 'on-navy bg-ice-navy text-white' : 'bg-white text-ice-navy shadow-[0_1px_0_var(--color-ice-line)]'} ${visible ? '' : '-translate-y-full'}`}
      onClickCapture={scrollCurrentPageLinkToTop}
      onFocusCapture={onReveal}
      ref={headerRef}
    >
      <div className="shell flex h-16 items-center gap-3 lg:h-[4.75rem]">
        <Link aria-label="ICE English, về trang chủ" className="mr-auto shrink-0 rounded-md py-2" to="/">
          <Logo className="h-[1.55rem] w-auto lg:h-[1.85rem]" height={30} tone={navy ? 'white' : 'navy'} />
        </Link>
        <nav aria-label="Điều hướng chính" className="hidden items-stretch self-stretch lg:flex">
          {(session?.isLearner ? learnerNavigation : [campaignLink, ...guestNavigation]).map((item) => (
            <NavLink
              className={({ isActive }) => `relative items-center whitespace-nowrap px-3 font-semibold transition-colors ${item.wide ? 'hidden xl:flex' : 'flex'} ${
                isActive
                  ? 'after:absolute after:inset-x-3 after:bottom-0 after:h-1 after:rounded-t-full after:bg-ice-gold'
                  : navy ? 'text-white/85 hover:text-white' : 'text-ice-text hover:text-ice-blue'
              }`}
              end={item.end}
              key={item.to}
              to={item.to}
            >
              {item.label}{item.due && <DueBadge className="ml-1.5" />}
            </NavLink>
          ))}
        </nav>
        {!session ? (
          <div className="flex items-center gap-1 lg:ml-3 lg:gap-3">
            <Link
              className={`flex min-h-11 items-center whitespace-nowrap rounded-xl px-3 font-semibold ${navy ? 'text-white hover:bg-white/12' : 'text-ice-navy hover:bg-ice-sky'}`}
              to="/dang-nhap"
            >
              Đăng nhập
            </Link>
            <Button className="max-lg:hidden" size="sm" to={TRIAL}>Học thử miễn phí</Button>
            <button
              aria-label="Mở menu"
              className="-mr-2 grid size-12 place-items-center rounded-xl lg:hidden"
              onClick={() => menuRef.current?.showModal()}
              type="button"
            >
              <Icon name="menu" size="1.6rem" />
            </button>
            <MobileMenu dialogRef={menuRef} />
          </div>
        ) : (
          <div className="lg:ml-4"><AccountMenu onLogout={onLogout} session={session} /></div>
        )}
      </div>
    </header>
  )
}

/** Thanh tab dưới cho điện thoại; ẩn khi đang gõ để không bị bàn phím đẩy lên che ô nhập. */
function TabBar({ tabs }) {
  const [typing, setTyping] = useState(false)

  useEffect(() => {
    const isTextField = (target) => target instanceof HTMLElement &&
      target.matches('textarea, select, input:not([type="radio"], [type="checkbox"], [type="button"], [type="submit"], [type="range"])')
    const handleFocusIn = (event) => setTyping(isTextField(event.target))
    const handleFocusOut = () => setTyping(false)
    document.addEventListener('focusin', handleFocusIn)
    document.addEventListener('focusout', handleFocusOut)
    return () => {
      document.removeEventListener('focusin', handleFocusIn)
      document.removeEventListener('focusout', handleFocusOut)
    }
  }, [])

  return (
    <nav
      aria-label="Thanh điều hướng nhanh"
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-ice-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden ${typing ? 'hidden' : ''}`}
      onClickCapture={scrollCurrentPageLinkToTop}
    >
      <div className="mx-auto grid h-17 max-w-lg grid-cols-5">
        {tabs.map((tab) => (
          <NavLink className="group grid content-center justify-items-center gap-1" end={tab.end} key={tab.to} to={tab.to}>
            {({ isActive: active }) => (
                <>
                  <span className={`grid h-8 w-12 relative place-items-center rounded-full transition-colors ${active ? 'bg-ice-gold text-ice-navy' : 'text-ice-muted'}`}>
                    <Icon name={tab.icon} size="1.4rem" />{tab.due && <DueBadge className="absolute -right-0.5 -top-1" />}
                  </span>
                  <span className={`text-xs ${active ? 'font-bold text-ice-navy' : 'font-medium text-ice-muted'}`}>{tab.label}</span>
                </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export function MainLayout() {
  const session = useSession()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [logoutError, setLogoutError] = useState('')
  const [headerVisible, showHeader] = useHeaderVisible()
  const [headerHeight, setHeaderHeight] = useState(0)
  const headerRef = useRef(null)
  const immersive = IMMERSIVE_PATHS.some((path) => matchPath(path, pathname))

  useLayoutEffect(() => {
    const header = headerRef.current
    if (!header) return undefined
    const updateHeight = () => setHeaderHeight(header.offsetHeight)
    updateHeight()
    window.addEventListener('resize', updateHeight)
    return () => window.removeEventListener('resize', updateHeight)
  }, [immersive])

  async function handleLogout() {
    // Lưu nốt phần vừa học lên tài khoản, nhưng mạng chậm thì không bắt chờ.
    await Promise.race([pushStudy(), new Promise((resolve) => setTimeout(resolve, 1500))])
    try {
      logout()
      navigate('/', { replace: true })
      setLogoutError('')
    } catch {
      setLogoutError('Không thể đăng xuất. Vui lòng kiểm tra quyền lưu trữ của trình duyệt và thử lại.')
    }
  }

  const content = <Suspense fallback={<PageLoading />}><Outlet /></Suspense>
  if (immersive) return <main id="noi-dung">{content}</main>

  return (
    <div
      className="flex min-h-dvh flex-col pb-[calc(4.25rem+env(safe-area-inset-bottom))] lg:pb-0"
      style={{ '--sticky-header-offset': `${headerVisible ? headerHeight : 0}px` }}
    >
      <a className="skip-link" href="#noi-dung">Tới nội dung chính</a>
      <SiteHeader
        session={session}
        headerRef={headerRef}
        navy={NAVY_PAGES.includes(pathname) && !(session?.isLearner && pathname === '/')}
        onLogout={handleLogout}
        onReveal={showHeader}
        visible={headerVisible}
      />
      {logoutError && <p className="bg-ice-wrong-soft px-5 py-3 text-center font-semibold text-ice-wrong" role="alert">{logoutError}</p>}
      <main className="flex-1" id="noi-dung" tabIndex={-1}>{content}</main>
      <SiteFooter guest={!session?.isLearner || session.isMember} />
      <TabBar tabs={session?.isLearner ? learnerTabs : guestTabs} />
      <ChatWidget raised />
    </div>
  )
}
