import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Button, ErrorNote, PageLoading } from '../components/ui'
import { getApiErrorMessage, getPracticeSubmissionReview } from '../services/api'
import { ExamResultPage } from './ExamResultPage'

export function PracticeReviewPage() {
  const { submissionId } = useParams()
  const [retry, setRetry] = useState(0)
  const [loaded, setLoaded] = useState(null)
  const requestKey = `${submissionId}:${retry}`
  const current = loaded?.key === requestKey ? loaded : null

  useEffect(() => {
    let active = true
    getPracticeSubmissionReview(submissionId)
      .then((result) => {
        if (active) setLoaded({ key: requestKey, result })
      })
      .catch((error) => {
        if (active) setLoaded({ key: requestKey, error: getApiErrorMessage(error, 'Không thể tải chi tiết bài làm.') })
      })
    return () => { active = false }
  }, [submissionId, requestKey])

  if (!current) return <PageLoading />
  if (current.error) {
    return (
      <div className="shell py-10">
        <ErrorNote message={current.error} onRetry={() => setRetry((value) => value + 1)} title="Chưa mở được bài làm" />
        <p className="mt-6 text-center"><Button to="/luyen-de" variant="white">Về danh sách luyện đề</Button></p>
      </div>
    )
  }

  return (
    <ExamResultPage
      resultOverride={current.result}
      returnLabel="Về các lần làm đề này"
      returnTo={`/luyen-de/${encodeURIComponent(current.result.examId)}/lich-su`}
    />
  )
}
