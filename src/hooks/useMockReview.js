import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage, getMockReview } from '../services/api'

/** Mở lại bài thi thử đã nộp trên trang kết quả. */
export function useMockReview() {
  const navigate = useNavigate()
  const [reviewingId, setReviewingId] = useState('')
  const [reviewError, setReviewError] = useState('')

  async function openReview(examId) {
    setReviewingId(examId)
    setReviewError('')
    try {
      const review = await getMockReview(examId)
      const reviewId = review.submissionId || examId
      const reviewResult = { ...review, resultMode: 'mock' }
      sessionStorage.setItem(`exam-result:${reviewId}`, JSON.stringify(reviewResult))
      navigate(`/ket-qua/${reviewId}`, { state: { result: reviewResult } })
    } catch (error) {
      setReviewError(getApiErrorMessage(error, 'Không thể mở bài thi này. Vui lòng thử lại.'))
    } finally {
      setReviewingId('')
    }
  }

  return { openReview, reviewingId, reviewError }
}
