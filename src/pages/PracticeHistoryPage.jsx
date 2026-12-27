import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ExamPager } from '../components/ExamListControls'
import { Icon } from '../components/Icon'
import { ScoreChart } from '../components/ScoreChart'
import { BackLink, Bubble, Button, ErrorNote, PageHeader, SkeletonRows, StateNote } from '../components/ui'
import { formatScore } from '../config/site'
import { getApiErrorMessage, getPracticeHistory } from '../services/api'
import { parseScore } from '../utils/examList'
import { formatPracticeSubmissionDate } from '../utils/practiceHistory'
import { getScoreTone } from '../utils/scoreTone'

const PAGE_SIZE = 20

/** Điểm qua các lần làm. `scoped`: đề có nhiều trang lịch sử nên biểu đồ chỉ tính trang đang xem. */
function Progress({ items, totalAttempts, scoped }) {
  const points = items
    .map((item, index) => ({
      id: item.submissionId,
      score: parseScore(item.score),
      title: `Lần ${totalAttempts - index}`,
      at: item.submittedAt,
    }))
    .filter((point) => point.score !== null)
    .reverse()
  if (points.length < 2) return null

  const best = Math.max(...points.map((point) => point.score))
  const gain = points.at(-1).score - points[0].score
  return (
    <section aria-label="Tiến bộ qua các lần làm" className="panel mb-8 grid gap-6 p-5 *:min-w-0 sm:p-8 lg:grid-cols-[15rem_1fr] lg:gap-12">
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-1 lg:content-center">
        <div>
          <dt className="text-ice-muted">Cao nhất{scoped ? ' trong trang này' : ''}</dt>
          <dd className="text-4xl font-extrabold tabular-nums text-ice-navy">{formatScore(best)}</dd>
        </div>
        <div>
          <dt className="text-ice-muted">So với lần đầu{scoped ? ' của trang' : ''}</dt>
          <dd className={`text-4xl font-extrabold tabular-nums ${gain > 0 ? 'text-ice-right' : 'text-ice-navy'}`}>
            {gain > 0 ? '+' : gain < 0 ? '−' : ''}{formatScore(Math.abs(gain))}
          </dd>
        </div>
      </dl>
      <ScoreChart label={`Điểm qua ${points.length} lần làm`} points={points} />
    </section>
  )
}

function Attempt({ item, attempt }) {
  const score = parseScore(item.score)
  const tone = score === null ? null : getScoreTone(score)
  return (
    <li>
      <Link
        className="group flex items-center gap-4 rounded-2xl bg-white p-4 shadow-panel transition-transform hover:-translate-y-0.5 sm:gap-5 sm:px-6"
        to={`/luyen-de/bai-lam/${encodeURIComponent(item.submissionId)}`}
      >
        <Bubble on={tone?.bubble} size="3.5rem">
          <span className="text-xl font-extrabold tracking-tight">{score === null ? '—' : formatScore(score)}</span>
        </Bubble>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-bold text-ice-navy">Lần {attempt}</span>
          <span className="flex flex-wrap gap-x-4 text-ice-muted">
            <time dateTime={item.submittedAt}>{formatPracticeSubmissionDate(item.submittedAt)}</time>
            {item.totalCorrect != null && item.totalQuestions > 0 && <span>Đúng {item.totalCorrect}/{item.totalQuestions} câu</span>}
          </span>
        </span>
        <span className="font-semibold text-ice-navy max-sm:hidden">Xem bài làm</span>
        <Icon className="text-ice-navy transition-transform group-hover:translate-x-1" name="arrowRight" />
      </Link>
    </li>
  )
}

function PracticeHistoryContent({ examId }) {
  const [page, setPage] = useState(0)
  const [retry, setRetry] = useState(0)
  const [loaded, setLoaded] = useState(null)

  const requestKey = `${examId}:${page}:${retry}`
  const isCurrent = loaded?.key === requestKey
  const error = isCurrent ? loaded.error : null
  const history = loaded?.history && loaded.examId === examId ? loaded.history : null
  const isLoading = !isCurrent
  const retake = <Button to={`/luyen-de/${encodeURIComponent(examId)}`}>Làm lại đề này</Button>

  useEffect(() => {
    let active = true
    getPracticeHistory(examId, page, PAGE_SIZE)
      .then((result) => {
        if (active) setLoaded({ key: requestKey, examId, history: result })
      })
      .catch((requestError) => {
        if (active) setLoaded({ key: requestKey, examId, error: getApiErrorMessage(requestError, 'Không thể tải lịch sử bài làm.') })
      })
    return () => { active = false }
  }, [examId, page, requestKey])

  function changePage(nextPage) {
    setPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const hasItems = Boolean(history?.items.length)
  const attemptsBefore = history ? history.totalElements - history.page * PAGE_SIZE : 0

  return (
    <div className="shell pb-16">
      <div className="pt-4 sm:pt-6"><BackLink to="/luyen-de">Về danh sách luyện đề</BackLink></div>
      <PageHeader description={history?.examTitle} title="Các lần làm đề">{hasItems && retake}</PageHeader>

      <div aria-busy={isLoading} aria-live="polite">
        {isLoading && !history && <SkeletonRows />}
        {error && <ErrorNote message={error} onRetry={() => setRetry((value) => value + 1)} />}
        {!error && history && !hasItems && (
          history.totalElements === 0
            ? <StateNote action={retake} title="Bạn chưa nộp bài đề này">Mỗi lần nộp bài được lưu lại ở đây để bạn so điểm và xem lại từng câu.</StateNote>
            : <StateNote action={<Button onClick={() => changePage(0)} variant="navy">Về trang đầu</Button>} title="Trang này không có bài làm" />
        )}
        {!error && hasItems && (
          <div className={isLoading ? 'pointer-events-none opacity-50' : ''}>
            <Progress items={history.items} scoped={history.totalPages > 1} totalAttempts={attemptsBefore} />
            <p className="mb-3 font-semibold text-ice-muted">{history.totalElements} lần nộp bài</p>
            <ol className="grid gap-3">
              {history.items.map((item, index) => <Attempt attempt={attemptsBefore - index} item={item} key={item.submissionId} />)}
            </ol>
          </div>
        )}
      </div>
      {history && <ExamPager loading={isLoading} onPageChange={changePage} page={page} totalPages={history.totalPages} />}
    </div>
  )
}

/** key={examId}: đổi đề sẽ đặt lại trang và không hiển thị dữ liệu của đề trước. */
export function PracticeHistoryPage() {
  const { examId } = useParams()
  return <PracticeHistoryContent examId={examId} key={examId} />
}
