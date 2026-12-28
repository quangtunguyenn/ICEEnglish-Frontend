import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useMatch, useNavigate, useParams } from 'react-router-dom'
import { ExamRoomState } from '../components/exam/ExamRoomState'
import { ExamTakeView } from '../components/ExamTakeView'
import { useConsultationInvite } from '../components/ConsultationInvite'
import { toPartLogs, useExamTimer } from '../hooks/useExamTimer'
import { useActivePartTracking } from '../hooks/useActivePartTracking'
import {
  getApiErrorMessage,
  getGuestExam,
  getGuestExamAnswerUrl,
  setGuestExamActivePart,
  startGuestExam,
  submitGuestExam,
} from '../services/api'
import { applyDisplayNumbers } from '../utils/examNumbering'
import { getExamCandidate, getExamStartedAt } from '../utils/examHeader'
import { exitFullscreenIfNeeded } from '../utils/fullscreen'
import { createDeadline, getServerRemainingMs } from '../utils/serverTime'
import { scrollExamQuestionIntoView } from '../utils/navigationScroll'

function getGuestAttemptKey(examId) {
  return `iceenglish:guest-exam:${encodeURIComponent(String(examId))}`
}

// Lượt làm của khách sống khoảng một ngày trên máy chủ, giữ bản nháp lâu hơn cũng không nộp được.
const DRAFT_LIFE = 24 * 3600000

/** Bản nháp ở localStorage nên mở lại bằng thẻ khác, hay lỡ đóng trình duyệt, vẫn làm tiếp được. */
function readGuestAttempt(examId) {
  const key = getGuestAttemptKey(examId)
  try {
    const parsed = JSON.parse(localStorage.getItem(key))
    if (parsed?.submissionId && parsed.answers && typeof parsed.answers === 'object' && Date.now() - parsed.savedAt < DRAFT_LIFE) return parsed
    localStorage.removeItem(key)
  } catch {
    try { localStorage.removeItem(key) } catch { /* Trình duyệt chặn bộ nhớ. */ }
  }
  return null
}

function writeGuestAttempt(examId, draft) {
  localStorage.setItem(getGuestAttemptKey(examId), JSON.stringify({ ...draft, savedAt: Date.now() }))
}

export function GuestExamTakePage() {
  const { examId } = useParams()
  const isMockRoute = Boolean(useMatch('/thi-thu/:examId'))
  const navigate = useNavigate()
  const promptConsultation = useConsultationInvite()
  const [exam, setExam] = useState(null)
  const [submissionId, setSubmissionId] = useState('')
  const [answers, setAnswers] = useState({})
  const [partIndex, setPartIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submitClosed, setSubmitClosed] = useState(false)
  const [attemptLost, setAttemptLost] = useState(false)
  const [warning, setWarning] = useState('')
  const [saveStatus, setSaveStatus] = useState(null)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [retry, setRetry] = useState({ count: 0, fresh: false })
  const [remainingSeconds, setRemainingSeconds] = useState(0)
  const [examStartedAt, setExamStartedAt] = useState('')
  const [markedQuestions, setMarkedQuestions] = useState({})
  const [questionPositions, setQuestionPositions] = useState({})
  const timerDeadlineRef = useRef(null)
  const startRequestRef = useRef(null)
  const submitInFlightRef = useRef(false)
  const questionRefs = useRef({})
  const activePart = exam?.parts?.[partIndex]
  const activePartId = activePart?.id || activePart?.partId
  const sendActivePart = useCallback(
    (partId) => setGuestExamActivePart(examId, partId, submissionId),
    [examId, submissionId],
  )
  const { trackingError, retryTracking } = useActivePartTracking(submissionId ? activePartId : null, sendActivePart)
  const activePartKey = activePart?.id || activePart?.partId || String(partIndex)
  const { getPartTimes, restorePartTimes } = useExamTimer(activePart?.id)
  const candidate = useMemo(() => getExamCandidate(true), [])
  const isMock = isMockRoute || String(exam?.mode || '').toUpperCase() === 'MOCK'

  useEffect(() => {
    let active = true
    async function loadExam() {
      setLoading(true)
      setError('')
      setWarning('')
      setExam(null)
      setSubmissionId('')
      setAnswers({})
      timerDeadlineRef.current = null
      try {
        setAttemptLost(false)
        const saved = retry.fresh ? null : readGuestAttempt(examId)
        let started
        try {
          const requestKey = `${examId}:${retry.count}`
          if (startRequestRef.current?.key !== requestKey) {
            startRequestRef.current = {
              key: requestKey,
              promise: startGuestExam(examId, saved?.submissionId),
            }
          }
          started = await startRequestRef.current.promise
        } catch (requestError) {
          if (saved && [404, 409].includes(requestError?.response?.status)) {
            localStorage.removeItem(getGuestAttemptKey(examId))
            if (active) setAttemptLost(true)
            throw new Error('Lượt làm trước đã hết giờ hoặc đã nộp rồi. Bạn bắt đầu lượt mới nhé.')
          }
          throw requestError
        }

        const attemptId = started?.submissionId || started?.submission_id
        if (!attemptId) throw new Error('Không thể bắt đầu lượt làm bài lúc này. Vui lòng thử lại.')

        let deadlineAt = null
        if (isMockRoute || String(started.mode).toUpperCase() === 'MOCK') {
          if (!Number.isFinite(Date.parse(started?.serverNow)) || !Number.isFinite(Date.parse(started?.expiresAt))) {
            throw new Error('Không thể xác định thời hạn thi từ hệ thống. Vui lòng thử lại.')
          }
          deadlineAt = createDeadline(getServerRemainingMs(started))
        }
        const detail = await getGuestExam(examId, attemptId)
        if (!active) return
        const parts = applyDisplayNumbers(detail?.parts || started?.parts || [])
        if (!parts.length) throw new Error('Đề mẫu chưa có phần thi để hiển thị.')
        const loadedExam = {
          ...started,
          ...detail,
          parts,
          mode: started.mode || detail.mode,
          examId: detail.examId || started.examId || examId,
        }
        const startedAt = getExamStartedAt(started.startedAt)
        if (isMockRoute || String(loadedExam.mode).toUpperCase() === 'MOCK') {
          if (deadlineAt === null) {
            throw new Error('Đề thi thử không có thời lượng hợp lệ.')
          }
          timerDeadlineRef.current = deadlineAt
          setRemainingSeconds(Math.ceil(deadlineAt() / 1000))
        }
        setSubmissionId(attemptId)
        setExam(loadedExam)
        setExamStartedAt(startedAt)
        const restoredAnswers = saved?.submissionId === attemptId ? saved.answers : {}
        setAnswers(restoredAnswers)
        const restoredTimes = (saved?.submissionId === attemptId && saved.partTimes) || {}
        restorePartTimes(restoredTimes)
        try {
          writeGuestAttempt(examId, { submissionId: attemptId, answers: restoredAnswers, partTimes: restoredTimes })
          if (saved?.submissionId === attemptId) {
            setSaveStatus({ error: false, message: 'Đã khôi phục bài đang làm dở' })
          }
        } catch {
          setWarning('Không lưu được lượt làm tạm thời trên trình duyệt; tránh tải lại trang.')
        }
      } catch (requestError) {
        if (active && requestError?.response?.status === 403) {
          promptConsultation()
          navigate(isMockRoute ? '/thi-thu' : '/luyen-de', { replace: true })
        } else if (active) setError(getApiErrorMessage(requestError, 'Không thể tải đề mẫu. Vui lòng thử lại.'))
      } finally {
        if (active) setLoading(false)
      }
    }

    loadExam()
    return () => { active = false }
  }, [examId, isMockRoute, restorePartTimes, retry])

  useEffect(() => {
    if (!isMock || !timerDeadlineRef.current) return
    const updateRemaining = () => {
      setRemainingSeconds(Math.ceil(timerDeadlineRef.current() / 1000))
    }
    const timerId = window.setInterval(updateRemaining, 250)
    return () => window.clearInterval(timerId)
  }, [isMock, exam])

  const questionItems = useMemo(
    () => exam?.parts?.flatMap((part, index) =>
      (part.questions || []).map((question) => ({ ...question, partIndex: index })),
    ) || [],
    [exam],
  )
  const questionCount = questionItems.length
  const answeredCount = questionItems.filter((question) => answers[question.id] != null).length

  useEffect(() => {
    const question = activePart?.questions?.[questionPositions[activePartKey] || 0]
    scrollExamQuestionIntoView(questionRefs.current[question?.id])
  }, [activePart, activePartKey, questionPositions])

  const handleSubmit = useCallback(async () => {
    if (submitInFlightRef.current || !exam || !submissionId) return
    submitInFlightRef.current = true
    setSubmitting(true)
    setError('')
    try {
      const result = await submitGuestExam(examId, submissionId, {
        answers: questionItems.map((question) => ({
          questionId: question.id,
          selectedOpt: answers[question.id] ?? null,
        })),
        partLogs: toPartLogs(getPartTimes()),
      })
      let answerUrl = ''
      let answerUrlError = ''
      try {
        const answerResponse = await getGuestExamAnswerUrl(examId, submissionId)
        answerUrl = typeof answerResponse === 'string'
          ? answerResponse
          : answerResponse?.answer_url || answerResponse?.answerUrl || ''
      } catch (answerError) {
        if (answerError?.response?.status !== 404) {
          answerUrlError = getApiErrorMessage(answerError, 'Không thể tải liên kết đáp án.')
        }
      }
      const guestResult = { ...result, examId, submissionId, guest: true, answerUrl, answerUrlError, resultMode: isMock ? 'mock' : 'practice' }
      try {
        localStorage.removeItem(getGuestAttemptKey(examId))
      } catch {
        setWarning('Đã nộp bài nhưng không thể xóa bản làm tạm trên trình duyệt.')
      }
      try {
        sessionStorage.setItem('exam-result:khach', JSON.stringify(guestResult))
      } catch {
        setWarning('Đã nộp bài; kết quả chỉ còn trên trang hiện tại và sẽ mất khi tải lại.')
      }
      const submissionWarnings = []
      try {
        await exitFullscreenIfNeeded()
      } catch {
        submissionWarnings.push('Đã nộp bài nhưng trình duyệt không thể thoát chế độ toàn màn hình.')
      }
      navigate('/ket-qua/khach', { state: { result: guestResult, guest: true, submissionWarnings } })
    } catch (requestError) {
      const closed = isMock && requestError?.response?.status === 409
      if (closed) setSubmitClosed(true)
      setError(closed
        ? 'Đã quá hạn nộp nên lượt này không được chấm. Bạn về danh sách và làm lại đề, hoặc chọn đề khác nhé.'
        : `${getApiErrorMessage(requestError, 'Không thể nộp bài.')} Bài làm vẫn còn trên máy này, bạn thử nộp lại nhé.`)
    } finally {
      submitInFlightRef.current = false
      setSubmitting(false)
    }
  }, [answers, exam, examId, getPartTimes, isMock, navigate, questionItems, submissionId])

  function goToQuestion(nextPartIndex, questionIndex) {
    const part = exam.parts[nextPartIndex]
    if (!part?.questions?.length) return
    const key = part.id || part.partId || String(nextPartIndex)
    setQuestionPositions((current) => ({
      ...current,
      [key]: Math.min(questionIndex, part.questions.length - 1),
    }))
    setPartIndex(nextPartIndex)
  }

  function chooseAnswer(questionId, selectedOpt) {
    if (submitting) return
    const nextAnswers = { ...answers, [questionId]: selectedOpt }
    setAnswers(nextAnswers)
    setHasUnsavedChanges(true)
    if (!submissionId) return
    try {
      writeGuestAttempt(examId, { submissionId, answers: nextAnswers, partTimes: getPartTimes() })
      setHasUnsavedChanges(false)
      setSaveStatus({ error: false, message: 'Đã lưu trên máy này' })
      setWarning('')
    } catch {
      setWarning('Không lưu được câu trả lời tạm thời trên trình duyệt; tránh tải lại trang.')
    }
  }

  function handleSaveDraft() {
    if (!submissionId || submitting) return
    try {
      writeGuestAttempt(examId, { submissionId, answers, partTimes: getPartTimes() })
      setHasUnsavedChanges(false)
      setSaveStatus({ error: false, message: 'Đã lưu trên máy này' })
    } catch {
      setSaveStatus({ error: true, message: 'Không lưu được trên máy. Bộ nhớ có thể bị từ chối hoặc đã hết dung lượng.' })
    }
  }

  function toggleMark(questionId) {
    setMarkedQuestions((current) => ({ ...current, [questionId]: !current[questionId] }))
  }

  function goToAdjacentPart(nextPartIndex) {
    const part = exam.parts[nextPartIndex]
    if (!part) return
    const key = part.id || part.partId || String(nextPartIndex)
    goToQuestion(nextPartIndex, questionPositions[key] ?? 0)
  }

  if (loading) return <ExamRoomState />
  if (!exam || !activePart) {
    return (
      <ExamRoomState
        backLabel={isMockRoute ? 'Về danh sách thi thử' : 'Về danh sách đề'}
        backTo={isMockRoute ? '/thi-thu' : '/luyen-de'}
        error={error || 'Đề này chưa có câu hỏi. Bạn chọn đề khác nhé.'}
        onRetry={() => setRetry(({ count }) => ({ count: count + 1, fresh: attemptLost }))}
        retryLabel={attemptLost ? 'Bắt đầu lượt mới' : 'Thử lại'}
      />
    )
  }

  return (
    <ExamTakeView
      activePart={activePart} activePartKey={activePartKey} answers={answers}
      answeredCount={answeredCount} chooseAnswer={chooseAnswer} error={error} exam={exam}
      candidateName={candidate.fullName} candidateSbd={candidate.studentIrn} examStartedAt={examStartedAt}
      goToNextPart={() => goToAdjacentPart(partIndex + 1)}
      goToPreviousPart={() => goToAdjacentPart(partIndex - 1)}
      goToQuestion={goToQuestion} guest handleSaveDraft={handleSaveDraft} handleSubmit={handleSubmit}
      hasUnsavedChanges={hasUnsavedChanges} isGeneralExam={!isMock} isMock={isMock}
      markedQuestions={markedQuestions}
      partIndex={partIndex} questionCount={questionCount}
      questionItems={questionItems} questionRefs={questionRefs} remainingSeconds={remainingSeconds}
      saveStatus={saveStatus} submitting={submitting} timerStorageWarning={warning} toggleMark={toggleMark}
      trackingError={trackingError} retryTracking={retryTracking}
      submitClosed={submitClosed}
    />
  )
}
