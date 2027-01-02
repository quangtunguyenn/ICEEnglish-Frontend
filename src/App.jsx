import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { ConsultationInviteProvider } from './components/ConsultationInvite'
import { PageGuard } from './components/PageGuard'
import { RouteSeo } from './components/RouteSeo'
import { PageLoading } from './components/ui'
import { useGuestMode } from './hooks/useGuestMode'
import { useSession } from './hooks/useSession'
import { MainLayout } from './layouts/MainLayout'
import { loadPage } from './utils/loadPage'
import { scrollToElement } from './utils/navigationScroll'

/** Trang tải khi cần. Trang đã gọi preload() thì hiện ra ngay, không qua khung chờ. */
function page(load, name) {
  let ready = null
  const Page = lazy(() => (ready ? { then: (resolve) => resolve(ready) } : loadPage(load).then((module) => ({ default: module[name] }))))
  Page.preload = () => load().then((module) => {
    ready = { default: module[name] }
    return module
  })
  return Page
}
const readingPages = () => import('./pages/ReadingPage')
const campaignPages = () => import('./pages/CampaignPages')
const accountLinkPages = () => import('./pages/AccountLinkPages')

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
const TrapRacePage = page(() => import('./pages/TrapRacePage'), 'TrapRacePage')
const TrapDrillPage = page(() => import('./pages/TrapDrillPage'), 'TrapDrillPage')

const TopicListPage = page(() => import('./pages/VocabularyPage'), 'TopicListPage')
const climbPages = () => import('./pages/ClimbPages')
const MountainPage = page(climbPages, 'MountainPage')
const StagePage = page(climbPages, 'StagePage')
const SummitPage = page(climbPages, 'SummitPage')
const PlacementPage = page(climbPages, 'PlacementPage')
const RacePage = page(climbPages, 'RacePage')
const VocabularyTopicPage = page(() => import('./pages/VocabularyTopicPage'), 'VocabularyTopicPage')
const ReviewPage = page(() => import('./pages/ReviewPage'), 'ReviewPage')
const RoadmapPage = page(() => import('./pages/RoadmapPage'), 'RoadmapPage')
const StrategiesPage = page(() => import('./pages/StrategiesPage'), 'StrategiesPage')
const CampaignPage = page(() => import('./pages/CampaignPage'), 'CampaignPage')
const PastWeekPage = page(campaignPages, 'PastWeekPage')
const ReservePage = page(campaignPages, 'ReservePage')
const SeatPage = page(campaignPages, 'SeatPage')
const SlipPage = page(campaignPages, 'SlipPage')
const RegisterPage = page(() => import('./pages/RegisterPage'), 'RegisterPage')
const ForgotPasswordPage = page(accountLinkPages, 'ForgotPasswordPage')
const ActivatePage = page(accountLinkPages, 'ActivatePage')
const VerifyEmailPage = page(accountLinkPages, 'VerifyEmailPage')
const UnsubscribePage = page(accountLinkPages, 'UnsubscribePage')
const AccountPage = page(() => import('./pages/AccountPage'), 'AccountPage')
const EnrollPage = page(() => import('./pages/EnrollPage'), 'EnrollPage')
const ParentsPage = page(() => import('./pages/ParentsPage'), 'ParentsPage')
const ReportPage = page(() => import('./pages/ReportPage'), 'ReportPage')

export const PRERENDERED_PAGES = {
  '/': HomePage,
  '/khoa-hoc/ice-masterclass': MasterclassPage,
  '/vinh-danh': HonorsPage,
  '/ve-chung-toi': AboutPage,
  '/chinh-sach-bao-mat': PrivacyPage,
  '/luyen-de': PracticePage,
  '/thi-thu': MockExamPage,
  '/tu-vung': VocabularyPage,
  '/tu-vung/chu-de': TopicListPage,
  '/tu-vung/do-do-cao': PlacementPage,
  '/doc-hieu': ReadingListPage,
  '/doc-hieu/soi-bay': TrapRacePage,
  '/gia-su': CampaignPage,
  '/giu-cho': ReservePage,
  '/cach-lam-bai': StrategiesPage,
  '/lo-trinh': RoadmapPage,
  '/phu-huynh': ParentsPage,
}

/** Tải sẵn mã của trang đang mở, để lúc gắn sự kiện vào HTML dựng sẵn thì nội dung không bị nháy. */
export function preloadPage(pathname) {
  const path = pathname.replace(/(.)\/+$/, '$1')
  const topic = /^\/tu-vung\/([\w-]+)$/.exec(path)?.[1]
  if (topic && !PRERENDERED_PAGES[path] && path !== '/tu-vung/dua') return VocabularyTopicPage.preload().then((module) => module.preloadTopic(topic))
  const reading = /^\/doc-hieu\/([\w-]+)$/.exec(path)?.[1]
  if (reading && !PRERENDERED_PAGES[path]) return ReadingDetailPage.preload().then((module) => module.preloadReading(reading))
  return PRERENDERED_PAGES[path]?.preload() ?? Promise.resolve()
}

export function AppRoutes() {
  return (
    <>
      <RouteSeo />
      <RouteScroll />
      <ConsultationInviteProvider>
        <PageGuard>
          <Suspense fallback={<PageLoading />}>
            <Routes>
              <Route path="/dang-nhap" element={<LoginPage />} />
              <Route path="/dang-ky" element={<RegisterPage />} />
              <Route path="/quen-mat-khau" element={<ForgotPasswordPage />} />
              <Route path="/kich-hoat" element={<ActivatePage />} />
              <Route path="/xac-nhan-email" element={<VerifyEmailPage />} />
              <Route path="/tat-thu" element={<UnsubscribePage />} />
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
                <Route path="/tu-vung/chu-de" element={<TopicListPage />} />
                <Route path="/tu-vung/do-do-cao" element={<PlacementPage />} />
                <Route path="/tu-vung/dua" element={<RacePage />} />
                <Route path="/tu-vung/nui/:mountainId" element={<MountainPage />} />
                <Route path="/tu-vung/man/:stageId" element={<StagePage />} />
                <Route path="/tu-vung/len-dinh/:mountainId" element={<SummitPage />} />
                <Route path="/tu-vung/:topicId" element={<VocabularyTopicPage />} />
                <Route path="/on-tap" element={<ReviewPage />} />
                <Route path="/lo-trinh" element={<RoadmapPage />} />
                <Route path="/cach-lam-bai" element={<StrategiesPage />} />
                <Route path="/gia-su" element={<CampaignPage />} />
                <Route path="/gia-su/:week" element={<PastWeekPage />} />
                <Route path="/giu-cho" element={<ReservePage />} />
                <Route path="/ve" element={<SeatPage />} />
                <Route path="/lop/*" element={<Navigate replace to="/gia-su" />} />
                <Route path="/phieu" element={<SlipPage />} />
                <Route path="/ghi-danh" element={<EnrollPage />} />
                <Route path="/phu-huynh" element={<ParentsPage />} />
                <Route path="/bao-cao/:token" element={<ReportPage />} />
                <Route path="/tai-khoan" element={<AccountPage />} />
                <Route path="/doc-hieu" element={<ReadingListPage />} />
                <Route path="/doc-hieu/soi-bay" element={<TrapRacePage />} />
                <Route path="/doc-hieu/go-bay/:trap" element={<TrapDrillPage />} />
                <Route path="/doc-hieu/:blogId" element={<ReadingDetailPage />} />
                <Route path="/doc-hieu/:blogId/tu-vung" element={<ReadingVocabularyPage />} />
              </Route>
              <Route path="*" element={<Navigate replace to="/" />} />
            </Routes>
          </Suspense>
        </PageGuard>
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
  const session = useSession()
  // Tài khoản miễn phí đã đăng nhập rồi, đưa về trang đăng nhập nữa là đi vòng.
  if (session?.isMember) return <Navigate replace to="/" />
  return isGuest
    ? <Navigate replace to="/dang-nhap" state={{ from: { pathname: location.pathname, search: location.search } }} />
    : children
}

export default App
