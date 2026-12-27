import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { ConsultationInviteProvider } from './components/ConsultationInvite'
import { RouteSeo } from './components/RouteSeo'
import { PageLoading } from './components/ui'
import { useGuestMode } from './hooks/useGuestMode'
import { MainLayout } from './layouts/MainLayout'
import { scrollToElement } from './utils/navigationScroll'

/** Trang tải khi cần. Trang đã gọi preload() thì hiện ra ngay, không qua khung chờ. */
function page(load, name) {
  let ready = null
  const Page = lazy(() => (ready ? { then: (resolve) => resolve(ready) } : load().then((module) => ({ default: module[name] }))))
  Page.preload = () => load().then((module) => { ready = { default: module[name] } })
  return Page
}
const readingPages = () => import('./pages/ReadingPage')

const HomePage = page(() => import('./pages/HomePage'), 'HomePage')
const MasterclassPage = page(() => import('./pages/MasterclassPage'), 'MasterclassPage')
const AboutPage = page(() => import('./pages/AboutPage'), 'AboutPage')
const HonorsPage = page(() => import('./pages/HonorsPage'), 'HonorsPage')
const PrivacyPage = page(() => import('./pages/PrivacyPage'), 'PrivacyPage')
const LoginPage = page(() => import('./pages/LoginPage'), 'LoginPage')
const MockExamPage = page(() => import('./pages/MockExamPage'), 'MockExamPage')
const MockExamEntrance = page(() => import('./pages/MockExamEntrance'), 'MockExamEntrance')
const PracticePage = page(() => import('./pages/PracticePage'), 'PracticePage')
const PracticeHistoryPage = page(() => import('./pages/PracticeHistoryPage'), 'PracticeHistoryPage')
const PracticeReviewPage = page(() => import('./pages/PracticeReviewPage'), 'PracticeReviewPage')
const ExamTakePage = page(() => import('./pages/ExamTakePage'), 'ExamTakePage')
const GuestExamTakePage = page(() => import('./pages/GuestExamTakePage'), 'GuestExamTakePage')
const ExamResultPage = page(() => import('./pages/ExamResultPage'), 'ExamResultPage')
const VocabularyPage = page(() => import('./pages/VocabularyPage'), 'VocabularyPage')
const LessonsPage = page(() => import('./pages/LessonsPage'), 'LessonsPage')
const HomeworkPage = page(() => import('./pages/HomeworkPage'), 'HomeworkPage')
const AdminPage = page(() => import('./pages/AdminPage'), 'AdminPage')
const TeacherPage = page(() => import('./pages/TeacherPage'), 'TeacherPage')
const ReadingListPage = page(readingPages, 'ReadingListPage')
const ReadingDetailPage = page(readingPages, 'ReadingDetailPage')
const ReadingVocabularyPage = page(readingPages, 'ReadingVocabularyPage')

export const PRERENDERED_PAGES = {
  '/': HomePage,
  '/khoa-hoc/ice-masterclass': MasterclassPage,
  '/vinh-danh': HonorsPage,
  '/ve-chung-toi': AboutPage,
  '/chinh-sach-bao-mat': PrivacyPage,
  '/luyen-de': PracticePage,
  '/thi-thu': MockExamPage,
  '/tu-vung': VocabularyPage,
  '/doc-hieu': ReadingListPage,
}

/** Tải sẵn mã của trang đang mở, để lúc gắn sự kiện vào HTML dựng sẵn thì nội dung không bị nháy. */
export function preloadPage(pathname) {
  return PRERENDERED_PAGES[pathname.replace(/(.)\/+$/, '$1')]?.preload() ?? Promise.resolve()
}

export function AppRoutes() {
  return (
    <>
      <RouteSeo />
      <RouteScroll />
      <ConsultationInviteProvider>
        <Suspense fallback={<PageLoading />}>
          <Routes>
            <Route path="/dang-nhap" element={<LoginPage />} />
            <Route path="/quan-tri" element={<AdminPage />} />
            <Route path="/giao-vien" element={<TeacherPage />} />
            <Route element={<MainLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/khoa-hoc/ice-masterclass" element={<MasterclassPage />} />
              <Route path="/ve-chung-toi" element={<AboutPage />} />
              <Route path="/vinh-danh" element={<HonorsPage />} />
              <Route path="/chinh-sach-bao-mat" element={<PrivacyPage />} />
              <Route path="/luyen-de" element={<PracticePage />} />
              <Route path="/luyen-de/:examId" element={<ExamEntryPage />} />
              <Route path="/luyen-de/:examId/lich-su" element={<StudentOnlyPage><PracticeHistoryPage /></StudentOnlyPage>} />
              <Route path="/luyen-de/bai-lam/:submissionId" element={<StudentOnlyPage><PracticeReviewPage /></StudentOnlyPage>} />
              <Route path="/ket-qua/:submissionId" element={<ExamResultPage />} />
              <Route path="/thi-thu" element={<MockExamPage />} />
              <Route path="/thi-thu/:examId" element={<ExamEntryPage />} />
              <Route path="/thi-thu/:examId/vao-phong" element={<MockExamEntrance />} />
              <Route path="/bai-hoc" element={<LessonsPage />} />
              <Route path="/bai-hoc/:videoId/bai-tap" element={<HomeworkPage />} />
              <Route path="/video/*" element={<Navigate replace to="/bai-hoc" />} />
              <Route path="/tu-vung" element={<VocabularyPage />} />
              <Route path="/doc-hieu" element={<ReadingListPage />} />
              <Route path="/doc-hieu/:blogId" element={<ReadingDetailPage />} />
              <Route path="/doc-hieu/:blogId/tu-vung" element={<ReadingVocabularyPage />} />
            </Route>
            <Route path="*" element={<Navigate replace to="/" />} />
          </Routes>
        </Suspense>
      </ConsultationInviteProvider>
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

function RouteScroll() {
  const { pathname, hash, key } = useLocation()
  const previousPath = useRef(null)

  useLayoutEffect(() => {
    if (!hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname, hash])

  // `key` đổi mỗi lần bấm, nên bấm lại "Nhận tư vấn" vẫn cuộn tới biểu mẫu.
  useEffect(() => {
    const smooth = previousPath.current === pathname
    previousPath.current = pathname
    return hash ? scrollToElement(hash.slice(1), { smooth }) : undefined
  }, [pathname, hash, key])

  return null
}

function ExamEntryPage() {
  const { examId } = useParams()
  const isGuest = useGuestMode()
  return isGuest ? <GuestExamTakePage key={examId} /> : <ExamTakePage key={examId} />
}

function StudentOnlyPage({ children }) {
  const location = useLocation()
  const isGuest = useGuestMode()
  return isGuest
    ? <Navigate replace to="/dang-nhap" state={{ from: { pathname: location.pathname, search: location.search } }} />
    : children
}

export default App
