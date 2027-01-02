import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Mascot } from '../../components/Brand'
import { Icon } from '../../components/Icon'
import { WeekStreak } from '../../components/study/StudyBits'
import { ScoreChart } from '../../components/ScoreChart'
import { Bubble, Button, ErrorNote } from '../../components/ui'
import { COURSE, EXAM, formatScore, getDaysToExam } from '../../config/site'
import { useMockReview } from '../../hooks/useMockReview'
import { useNow } from '../../hooks/useNow'
import { useSession } from '../../hooks/useSession'
import { useStudy } from '../../hooks/useStudy'
import { getApiErrorMessage, getStudentProgress, getVideoTitles } from '../../services/api'
import { getRun, isWeekly, useCampaign } from '../../services/campaign'
import { toStudentProgress } from '../../study/progress'
import { getStats } from '../../study/srs'
import { getPartLabel } from '../../utils/examList'
import { formatDate } from '../../utils/mockScoreFormat'
import { getScoreTone } from '../../utils/scoreTone'
import { formatKm, getJourney, getPicks, readingPath } from '../../study/reading'
import { getVideoId, getVideoTitle, sortVideoTitles } from '../../utils/videoTitles'

const MIN_ANSWERED = 5

const TOOLS = [
  { to: '/luyen-de', icon: 'paper', title: 'Luyện đề', text: 'Không giới hạn giờ' },
  { to: '/thi-thu', icon: 'clock', title: 'Thi thử', text: `${EXAM.minutes} phút như thi thật` },
  { to: '/tu-vung', icon: 'cards', title: 'Leo núi từ vựng', text: 'Mỗi ngày một màn, 5 phút' },
  { to: '/doc-hieu', icon: 'book', title: 'Đọc hiểu', text: 'Đọc một chuyện, soi bẫy trong đề' },
  { to: '/lo-trinh', icon: 'flag', title: 'Lộ trình', text: 'Kế hoạch từng tuần tới ngày thi' },
  { to: '/cach-lam-bai', icon: 'check', title: 'Cách làm bài', text: 'Mẹo và bẫy của từng dạng' },
]

const isMock = (item) => String(item.mode).toUpperCase() === 'MOCK'

function NextStep({ progress }) {
  const draft = progress?.inProgress[0]
  if (draft) {
    return (
      <>
        <h2 className="display-3 text-white">Em đang làm dở một đề</h2>
        <p className="lead mt-2 max-w-md text-white/85">
          {draft.examTitle}{isMock(draft) && ', đồng hồ vẫn đang chạy'}. Vào làm tiếp từ chỗ đã lưu.
        </p>
        <Button className="mt-6" size="lg" to={`/${isMock(draft) ? 'thi-thu' : 'luyen-de'}/${encodeURIComponent(draft.examId)}`}>Làm tiếp</Button>
      </>
    )
  }
  const started = progress && progress.recent.length > 0
  return (
    <>
      <h2 className="display-3 text-white">{started ? 'Hôm nay làm một đề nhé?' : 'Bắt đầu bằng đề đầu tiên'}</h2>
      <p className="lead mt-2 max-w-md text-white/85">
        {started
          ? 'Chọn một đề chưa làm, xong thì xem lại câu sai.'
          : 'Làm xong là có điểm, ICE sẽ chỉ ra phần em cần ôn trước.'}
      </p>
      <Button className="mt-6" size="lg" to="/luyen-de">Chọn đề</Button>
    </>
  )
}

function WeekGoal({ count }) {
  const goal = COURSE.examsPerWeek
  const bubbles = Math.max(goal, Math.min(count, 6))
  return (
    <section aria-labelledby="week-title" className="panel flex flex-col p-6">
      <h2 className="text-xl font-bold" id="week-title">Mục tiêu tuần này</h2>
      <p className="mt-1">{count >= goal ? 'Đủ nhịp rồi, giỏi lắm!' : `Còn ${goal - count} đề nữa là đủ ${goal} đề.`}</p>
      <div className="mt-auto flex flex-wrap gap-3 pt-6">
        {Array.from({ length: bubbles }, (_, index) => (
          <Bubble key={index} on={index < count ? 'gold' : undefined} size="3.4rem">
            {index < count ? <Icon name="check" size="1.5rem" strokeWidth={3.2} /> : index + 1}
          </Bubble>
        ))}
        <span className="sr-only">Đã nộp {count} đề trong tuần này</span>
      </div>
    </section>
  )
}

function PartFocus({ parts }) {
  const ranked = parts
    .filter((part) => part.answered >= MIN_ANSWERED)
    .map((part) => ({ ...part, percent: Math.round((part.correct / part.answered) * 100) }))
    .sort((a, b) => a.percent - b.percent)
  if (!ranked.length) return null
  // Các dạng ngang nhau hoặc đều đã vững thì không gọi tên dạng nào là yếu.
  const weakest = ranked.length > 1 && ranked[0].percent < 90 && ranked[0].percent < ranked.at(-1).percent ? ranked[0] : null

  return (
    <section aria-labelledby="parts-title" className="panel p-6 sm:p-8">
      <h2 className="text-xl font-bold" id="parts-title">{weakest ? `Nên ôn trước: ${getPartLabel(weakest.partType)}` : 'Tỉ lệ đúng từng dạng bài'}</h2>
      <p className="mt-1 text-ice-muted">{weakest ? 'Tỉ lệ đúng theo dạng bài, tính trên các đề gần đây.' : 'Tính trên các đề gần đây. Các dạng đang khá đều nhau.'}</p>
      <ul className="mt-6 grid gap-4">
        {ranked.map((part, index) => (
          <li key={part.partType}>
            <p className="flex justify-between gap-4 font-semibold">
              <span>{getPartLabel(part.partType)}</span>
              <span className="tabular-nums">{part.correct}/{part.answered} câu, {part.percent}%</span>
            </p>
            <span aria-hidden="true" className="mt-1.5 block h-3 overflow-hidden rounded-full bg-ice-sky">
              <span className={`block h-full rounded-r ${weakest && index === 0 ? 'bg-ice-gold' : 'bg-ice-blue'}`} style={{ width: `${Math.max(2, part.percent)}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function RecentItem({ item, still = false }) {
  return (
    <>
      <Bubble on={getScoreTone(item.score).bubble} size="2.9rem"><span className="font-bold">{formatScore(item.score)}</span></Bubble>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold text-ice-navy">{item.examTitle}</span>
        <span className="text-ice-muted">{item.totalCorrect}/{item.totalQuestions} câu đúng, {formatDate(item.submittedAt)}</span>
      </span>
      {!still && <Icon className="text-ice-muted" name="chevronRight" />}
    </>
  )
}

function RecentList({ items, isMember }) {
  const { openReview, reviewingId, reviewError } = useMockReview()
  const rowClass = 'flex w-full items-center gap-4 rounded-xl py-3 text-left hover:text-ice-blue disabled:opacity-60'
  return (
    <section aria-labelledby="recent-title" className="panel p-6 sm:p-8">
      <h2 className="text-xl font-bold" id="recent-title">Bài vừa làm</h2>
      <ul className="mt-3">
        {items.slice(0, 5).map((item) => (
          <li className="border-b border-ice-line last:border-0" key={item.submissionId}>
            {isMember ? <div className="flex items-center gap-4 py-3"><RecentItem item={item} still /></div> : isMock(item) ? (
              <button className={rowClass} disabled={reviewingId === item.examId} onClick={() => openReview(item.examId)} type="button">
                <RecentItem item={item} />
              </button>
            ) : (
              <Link className={rowClass} to={`/luyen-de/bai-lam/${encodeURIComponent(item.submissionId)}`}><RecentItem item={item} /></Link>
            )}
          </li>
        ))}
      </ul>
      {reviewError && <p className="mt-3 font-semibold text-ice-wrong" role="alert">{reviewError}</p>}
    </section>
  )
}

/** Bài tập về nhà mới nhất; lớp chưa giao bài nào thì không hiện. */
function HomeworkList() {
  const [lessons, setLessons] = useState([])
  useEffect(() => {
    let active = true
    getVideoTitles()
      .then((items) => { if (active) setLessons(sortVideoTitles(items.filter((item) => item.has_homework)).reverse().slice(0, 3)) })
      .catch(() => { /* Danh sách này chỉ là lối tắt, trang Bài học vẫn báo lỗi đầy đủ. */ })
    return () => { active = false }
  }, [])
  if (!lessons.length) return null

  return (
    <section aria-labelledby="homework-title" className="panel mt-5 p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h2 className="text-xl font-bold" id="homework-title">Bài tập về nhà</h2>
        <Link className="link inline-flex min-h-11 items-center" to="/bai-hoc">Tất cả bài học</Link>
      </div>
      <ul className="mt-2 grid gap-x-8 lg:grid-cols-3">
        {lessons.map((lesson) => (
          <li key={getVideoId(lesson)}>
            <Link className="flex min-h-14 items-center gap-4 rounded-xl py-2 font-bold text-ice-navy hover:text-ice-blue" to={`/bai-hoc?bai=${encodeURIComponent(getVideoId(lesson))}`}>
              <Bubble on="gold" size="2.6rem"><Icon name="paper" /></Bubble>
              <span className="min-w-0 flex-1 break-words">{getVideoTitle(lesson)}</span>
              <Icon className="text-ice-muted" name="chevronRight" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Ba việc ngắn trong ngày: bài của tập mới nhất, thẻ tới hạn ôn và một chuyện để đọc. */
function Today() {
  const { round } = useCampaign()
  const { words, mistakes, progress } = useStudy()
  const journey = getJourney(progress.read)
  const { reading } = getPicks(progress.read)[0]
  const due = getStats(words).due + getStats(mistakes.items).due
  const weekly = isWeekly(round)
  const isDone = weekly && getRun(round)?.step === 'score'
  const rowClass = 'panel flex min-h-20 items-center gap-4 p-4 hover:bg-ice-gold-50 sm:px-6'
  return (
    <div className="mt-5 grid gap-3 sm:gap-5 lg:grid-cols-3" id="de-tuan">
      <Link className={rowClass} to={weekly ? `/gia-su/${round.week}` : '/gia-su'}>
        <Bubble on={isDone ? 'right' : 'gold'} size="2.9rem"><Icon name={isDone ? 'check' : 'paper'} /></Bubble>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-bold leading-snug text-ice-navy">{weekly ? round.title : 'Giả sử mai thi'}</span>
          <span className="text-ice-muted">{!weekly ? 'Mỗi tập một bài mới' : isDone ? 'Xong bài tập này, xem lại lời giải' : `Tập ${round.week}, ${round.questions.length} câu, ${round.minutes} phút`}</span>
        </span>
        <Icon className="text-ice-muted" name="chevronRight" />
      </Link>
      <Link className={rowClass} to="/on-tap">
        <Bubble on={due ? 'gold' : undefined} size="2.9rem"><Icon name="refresh" /></Bubble>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-bold leading-snug text-ice-navy">{due ? `${due} thẻ cần ôn hôm nay` : 'Ôn tập'}</span>
          <span className="text-ice-muted">{due ? 'Từ sắp quên và câu từng sai' : 'Hôm nay chưa có thẻ nào tới hạn'}</span>
        </span>
        <Icon className="text-ice-muted" name="chevronRight" />
      </Link>
      <Link className={rowClass} to={readingPath(reading.id)}>
        <Bubble on="gold" size="2.9rem"><Icon name="book" /></Bubble>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-bold leading-snug text-ice-navy">{journey.next && journey.count ? `Còn ${formatKm(journey.left)} tới ga ${journey.next.name}` : 'Đọc một chuyện'}</span>
          <span className="text-ice-muted">{reading.ask}</span>
        </span>
        <Icon className="text-ice-muted" name="chevronRight" />
      </Link>
    </div>
  )
}

/** Tài khoản miễn phí thấy lớp học khác phần tự học ở đâu. */
function JoinClass() {
  return (
    <aside className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-4 rounded-3xl bg-ice-gold-100 p-6 sm:p-8">
      <div className="min-w-60 flex-1">
        <p className="text-xl font-bold leading-snug text-ice-navy">Câu sai của em, ai sửa cho em?</p>
        <p className="mt-1 leading-relaxed">Trong lớp, mỗi tuần {COURSE.examsPerWeek} đề được giảng viên chữa và {COURSE.extraClassesPerWeek} buổi extra class, tới ngày thi.</p>
      </div>
      <div className="flex flex-wrap gap-3"><Button to="/giu-cho">Học thử miễn phí</Button><Button to={COURSE.path} variant="white">Xem lớp học</Button></div>
    </aside>
  )
}

/** Trang chủ của học viên: việc nên làm tiếp nằm trên cùng, tiến bộ nằm dưới. */
export function StudentHome() {
  const now = useNow()
  const [state, setState] = useState({ progress: null, error: '', loading: true })
  const [attempt, setAttempt] = useState(0)
  const session = useSession()
  const study = useStudy()
  const isMember = session?.isMember === true
  const name = session?.firstName
  const days = now === null ? null : getDaysToExam(now)

  useEffect(() => {
    if (isMember) return undefined
    let active = true
    getStudentProgress()
      .then((progress) => { if (active) setState({ progress, error: '', loading: false }) })
      .catch((error) => {
        if (active) setState({ progress: null, error: getApiErrorMessage(error, 'Không thể tải tiến độ học.'), loading: false })
      })
    return () => { active = false }
  }, [attempt, isMember])

  // Tài khoản miễn phí không có bài trên hệ thống lớp học: tính từ dữ liệu tự học.
  const { progress, error, loading } = isMember ? { progress: toStudentProgress(study.progress), error: '', loading: false } : state
  const points = (progress?.recent ?? [])
    .map((item) => ({ id: item.submissionId, score: item.score, title: item.examTitle, at: item.submittedAt }))
    .reverse()

  return (
    <div className="shell pb-16 pt-7 sm:pt-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <h1 className="display-3">Chào {name || 'em'}!</h1>
        {days ? <p className="text-lg font-semibold">Còn <span className="sticker px-2 font-extrabold">{days} ngày</span> tới kỳ thi</p> : null}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.9fr_1fr]">
        <section className="on-navy relative overflow-hidden rounded-3xl bg-ice-navy p-6 pb-32 text-white sm:p-9">
          {loading
            ? <div aria-label="Đang tải" className="h-40 animate-pulse rounded-2xl bg-white/10" role="status" />
            : <div className="relative z-10 sm:max-w-[62%]"><NextStep progress={progress} /></div>}
          <Mascot className="absolute -bottom-3 right-1 h-32 w-auto sm:-bottom-5 sm:right-5 sm:h-56" eager pose={progress?.inProgress.length ? 'chitay' : 'chao'} sizes="20rem" />
        </section>
        {isMember ? <WeekStreak days={study.progress.days} /> : <WeekGoal count={progress?.submissionsThisWeek ?? 0} />}
      </div>

      <Today />

      <nav aria-label="Công cụ học" className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
        {TOOLS.map((tool) => (
          <Link className="panel group flex flex-col gap-3 p-4 transition-transform hover:-translate-y-1 sm:p-6" key={tool.to} to={tool.to}>
            <span className="grid size-12 place-items-center rounded-full bg-ice-gold-100 text-ice-navy transition-colors group-hover:bg-ice-gold"><Icon name={tool.icon} size="1.5rem" /></span>
            <span>
              <span className="block text-lg font-bold text-ice-navy">{tool.title}</span>
              <span className="text-ice-muted">{tool.text}</span>
            </span>
          </Link>
        ))}
      </nav>

      {isMember ? <JoinClass /> : <HomeworkList />}

      {error && <div className="mt-5"><ErrorNote message={error} onRetry={() => { setState({ progress: null, error: '', loading: true }); setAttempt((value) => value + 1) }} title="Chưa tải được tiến độ học" /></div>}

      {points.length > 0 && (
        <div className="mt-5 grid items-start gap-5 *:min-w-0 lg:grid-cols-[1.45fr_1fr]">
          <div className="grid gap-5 *:min-w-0">
            <section aria-labelledby="trend-title" className="panel p-6 sm:p-8">
              <h2 className="mb-6 text-xl font-bold" id="trend-title">{points.length === 1 ? 'Điểm đề đầu tiên' : `Điểm ${points.length} đề gần nhất`}</h2>
              <ScoreChart label="Điểm từng đề" points={points} />
            </section>
            <PartFocus parts={progress.partAccuracy} />
          </div>
          <RecentList isMember={isMember} items={progress.recent} />
        </div>
      )}
    </div>
  )
}
