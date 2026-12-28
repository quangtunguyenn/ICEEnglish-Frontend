import { useEffect, useState } from 'react'
import { ExamListPage } from '../components/ExamListPage'
import { ScoreChart } from '../components/ScoreChart'
import { Button } from '../components/ui'
import { EXAM, formatScore } from '../config/site'
import { useGuestMode } from '../hooks/useGuestMode'
import { useMockReview } from '../hooks/useMockReview'
import { getApiErrorMessage, getMockScores } from '../services/api'
import { parseScore } from '../utils/examList'

function MockScores() {
  const [state, setState] = useState({ items: [], error: '' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    getMockScores()
      .then((items) => { if (active) setState({ items: Array.isArray(items) ? items : [], error: '' }) })
      .catch((error) => {
        if (active) setState({ items: [], error: getApiErrorMessage(error, 'Không thể tải lịch sử điểm thi thử.') })
      })
    return () => { active = false }
  }, [attempt])

  if (state.error) {
    return (
      <p className="mb-6 rounded-2xl bg-ice-wrong-soft px-5 py-4 font-medium text-ice-wrong" role="alert">
        {state.error}{' '}
        <button className="font-bold underline underline-offset-4" onClick={() => setAttempt((value) => value + 1)} type="button">Thử lại</button>
      </p>
    )
  }

  const points = state.items
    .map((item) => ({ id: item.submissionId, score: parseScore(item.score), title: item.examTitle || 'Bài thi thử', at: item.submittedAt }))
    .filter((point) => point.score !== null)
    .sort((a, b) => new Date(a.at) - new Date(b.at))
  if (!points.length) return null

  if (points.length === 1) {
    return (
      <section className="panel mb-8 flex flex-wrap items-center gap-x-6 gap-y-2 p-5 sm:px-8 sm:py-6">
        <p className="text-5xl font-extrabold tabular-nums text-ice-navy">{formatScore(points[0].score)}</p>
        <div className="min-w-56 flex-1">
          <h2 className="text-xl font-bold">Điểm lần thi thử đầu tiên</h2>
          <p className="mt-1 text-ice-muted">Thi thêm một đề nữa là bạn thấy được đường lên điểm của mình.</p>
        </div>
      </section>
    )
  }

  const latest = points.at(-1).score
  const best = Math.max(...points.map((point) => point.score))
  const average = points.reduce((sum, point) => sum + point.score, 0) / points.length

  return (
    <section aria-labelledby="mock-scores-title" className="panel mb-8 grid gap-6 p-5 *:min-w-0 sm:p-8 lg:grid-cols-[15rem_1fr] lg:gap-12">
      <div>
        <h2 className="text-xl font-bold" id="mock-scores-title">Điểm {points.length} lần thi thử của bạn</h2>
        <dl className="mt-5 grid grid-cols-3 gap-3 lg:grid-cols-1 lg:gap-4">
          {[['Gần nhất', latest], ['Cao nhất', best], ['Trung bình', average]].map(([label, value]) => (
            <div key={label}>
              <dt className="text-ice-muted">{label}</dt>
              <dd className="text-3xl font-extrabold tabular-nums text-ice-navy">{formatScore(value)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <ScoreChart label="Điểm từng lần thi thử" points={points} />
    </section>
  )
}

export function MockExamPage() {
  const guest = useGuestMode()
  const { openReview, reviewingId, reviewError } = useMockReview()

  return (
    <ExamListPage
      defaultMinutes={EXAM.minutes}
      description={`Như phòng thi máy tính: đăng nhập, ${EXAM.minutes} phút đếm ngược, hết giờ tự nộp.${guest ? ' Thi xong biết điểm ngay.' : ' Mỗi đề chỉ thi một lần nên hãy chọn lúc rảnh trọn tiếng.'}`}
      errorMessage="Không thể tải danh sách đề thi. Vui lòng thử lại."
      fallbackTitle="Danh sách đề thi thử"
      mode="MOCK"
      renderActions={({ exam, title, score, unfinished, expired }) => (expired ? (
        <p className="font-semibold text-ice-muted">Đã dùng lượt thi</p>
      ) : score === null ? (
        <Button
          aria-label={`${unfinished ? 'Vào thi tiếp' : 'Vào phòng thi'}: ${title}`}
          className="max-sm:w-full sm:px-6"
          size="sm"
          state={{ examTitle: title }}
          to={`/thi-thu/${encodeURIComponent(exam.id)}/vao-phong`}
        >
          {unfinished ? 'Vào thi tiếp' : 'Vào phòng thi'}
        </Button>
      ) : (
        <Button
          aria-label={`Xem lại bài thi: ${title}`}
          className="max-sm:w-full"
          disabled={reviewingId === exam.id}
          onClick={() => openReview(exam.id)}
          size="sm"
          variant="white"
        >
          {reviewingId === exam.id ? 'Đang mở...' : 'Xem lại bài thi'}
        </Button>
      ))}
      title="Thi thử"
    >
      {!guest && <MockScores />}
      {reviewError && (
        <p className="mb-6 rounded-2xl bg-ice-wrong-soft px-5 py-4 font-medium text-ice-wrong" role="alert">{reviewError}</p>
      )}
    </ExamListPage>
  )
}
