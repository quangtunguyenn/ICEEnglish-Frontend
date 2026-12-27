import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ExamGate } from '../components/exam/ExamGate'
import { ExamRoomState } from '../components/exam/ExamRoomState'
import { ExamWorkspace } from '../components/exam/ExamWorkspace'
import { getQuestionStatus, QuestionReview } from '../components/exam/QuestionReview'
import { ExamIdentityBar } from '../components/ExamIdentityBar'
import { Icon } from '../components/Icon'
import { ResultOverview } from '../components/ResultOverview'
import { ConfirmDialog, SubmitConfirmationDialog } from '../components/SubmitConfirmationDialog'
import { Button } from '../components/ui'
import { useExamTimer } from '../hooks/useExamTimer'
import { useExamFullscreen } from '../hooks/useExamFullscreen'
import { useGuestMode } from '../hooks/useGuestMode'
import {
  getApiErrorMessage,
  getGuestHomeworkAnswers,
  getGuestVideoLearningContent,
  getVideoHomework,
  getVideoHomeworkAnswerUrl,
  getVideoHomeworkAnswers,
  startGuestHomework,
  startVideoHomework,
  submitGuestHomework,
  submitVideoHomework,
} from '../services/api'
import { exitFullscreenIfNeeded } from '../utils/fullscreen'
import { getExamStartedAt } from '../utils/examHeader'
import { scrollExamQuestionIntoView, scrollToElement } from '../utils/navigationScroll'

function getHomeworkParts(homework) {
  const source = Array.isArray(homework)
    ? [{ questions: homework }]
    : Array.isArray(homework?.parts) && homework.parts.length > 0
      ? homework.parts
      : [{
          ...homework,
          questions: homework?.questions || homework?.items || [],
        }]

  return source.map((part, partIndex) => ({
    ...part,
    id: part.id || part.partId || `homework-part-${partIndex}`,
    title: part.title || part.passageTitle,
    passageText: part.passageText || part.passage_text || part.passage || '',
    questions: (Array.isArray(part.questions) ? part.questions : [part])
      .map((question, questionIndex) => ({
        ...question,
        id: question.id || question.questionId || question.question_id,
        orderIndex: question.orderIndex || question.order_index || questionIndex + 1,
      }))
      .filter((question) => question.id),
  }))
}

function getExamId(homework) {
  return homework?.examId || homework?.exam_id || homework?.id
}

function getSubmissionId(submission) {
  return submission?.submissionId ||
    submission?.submission_id ||
    submission?.submission?.id ||
    submission?.id
}

export function HomeworkPage() {
  const { videoId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const guest = useGuestMode()
  const [homework, setHomework] = useState(() => guest ? null : location.state?.homework || null)
  const [submission, setSubmission] = useState(null)
  const [answers, setAnswers] = useState({})
  const [markedQuestions, setMarkedQuestions] = useState({})
  const [partIndex, setPartIndex] = useState(0)
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0)
  const [loading, setLoading] = useState(() => guest || !location.state?.homework)
  const [submitting, setSubmitting] = useState(false)
  const [dialog, setDialog] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [answerUrl, setAnswerUrl] = useState('')
  const [answerLoading, setAnswerLoading] = useState(false)
  const [answerError, setAnswerError] = useState('')
  const { enterExam, fullscreenError, fullscreenUnavailable, hasStarted, securityWarning } = useExamFullscreen()
  const startRequestedForRef = useRef(null)
  const questionRefs = useRef({})

  useLayoutEffect(() => {
    if (result) window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [result])

  useEffect(() => {
    if (!guest && location.state?.homework) return

    const request = guest
      ? getGuestVideoLearningContent(videoId).then((content) => content?.homework || null)
      : getVideoHomework(videoId)
    request
      .then(setHomework)
      .catch((requestError) => setError(
        getApiErrorMessage(requestError, 'Không thể tải bài tập về nhà.'),
      ))
      .finally(() => setLoading(false))
  }, [guest, location.state, videoId])

  useEffect(() => {
    const examId = getExamId(homework)
    if (!examId || startRequestedForRef.current === examId) return
    startRequestedForRef.current = examId
    setLoading(true)

    const request = guest ? startGuestHomework(videoId) : startVideoHomework(videoId)
    request
      .then((startedSubmission) => {
        const submissionId = getSubmissionId(startedSubmission)
        if (!submissionId) {
          throw new Error('Không thể bắt đầu bài tập lúc này. Vui lòng thử lại.')
        }
        const startedAt = getExamStartedAt(startedSubmission.startedAt)
        setSubmission({ ...startedSubmission, submissionId, examId, startedAt })
      })
      .catch((requestError) => setError(
        getApiErrorMessage(requestError, 'Không thể bắt đầu bài tập. Vui lòng thử lại.'),
      ))
      .finally(() => setLoading(false))
  }, [guest, homework, videoId])

  const parts = useMemo(() => getHomeworkParts(homework), [homework])
  const activePart = parts[partIndex]
  const questionItems = useMemo(
    () => parts.flatMap((part, currentPartIndex) =>
      part.questions.map((question) => ({ ...question, partIndex: currentPartIndex })),
    ),
    [parts],
  )
  const answeredCount = questionItems.filter((question) => answers[question.id] != null).length
  useEffect(() => {
    const question = activePart?.questions[activeQuestionIndex]
    if (question) {
      scrollExamQuestionIntoView(questionRefs.current[question.id])
    }
  }, [activePart, activeQuestionIndex])

  function goToQuestion(nextPartIndex, questionIndex) {
    const part = parts[nextPartIndex]
    if (!part?.questions.length) return
    setPartIndex(nextPartIndex)
    setActiveQuestionIndex(Math.min(questionIndex, part.questions.length - 1))
  }

  async function handleSubmit() {
    if (!questionItems.length || !submission || submitting) return

    setSubmitting(true)
    setError('')
    try {
      const examId = getExamId(homework)
      const answerPayload = {
        answers: questionItems.map((question) => ({
          questionId: question.id,
          selectedOpt: answers[question.id] ?? null,
        })),
      }
      const submittedResult = guest
        ? await submitGuestHomework(videoId, submission.submissionId, answerPayload)
        : await submitVideoHomework({
            ...answerPayload,
            submissionId: submission.submissionId,
            exam_id: examId,
          })
      const completionKey = `video-homework-completed:${guest ? 'guest:' : ''}${videoId}:${examId}`
      const submittedAnswerUrl = getVideoHomeworkAnswerUrl(submittedResult)
      setAnswerError('')
      try {
        sessionStorage.setItem(completionKey, submittedAnswerUrl || 'completed')
      } catch {
        setAnswerError('Đã nộp bài nhưng trình duyệt không lưu được trạng thái hoàn thành.')
      }
      setAnswerUrl(submittedAnswerUrl)
      setAnswerLoading(true)
      const answerRequest = guest
        ? getGuestHomeworkAnswers(videoId, submission.submissionId)
        : getVideoHomeworkAnswers(examId)
      answerRequest
        .then((answerResponse) => {
          const fetchedAnswerUrl = getVideoHomeworkAnswerUrl(answerResponse)
          setAnswerUrl(fetchedAnswerUrl)
          try {
            sessionStorage.setItem(completionKey, fetchedAnswerUrl || 'completed')
          } catch {
            setAnswerError('Đã tải kết quả nhưng không thể lưu trạng thái hoàn thành trên trình duyệt.')
          }
        })
        .catch((requestError) => {
          // 404 nghĩa là bài không có file đáp án riêng; lời giải từng câu vẫn ở bên dưới.
          if (!submittedAnswerUrl && requestError.response?.status !== 404) {
            setAnswerError(getApiErrorMessage(requestError, 'Không thể tải đáp án chi tiết.'))
          }
        })
        .finally(() => setAnswerLoading(false))
      try {
        await exitFullscreenIfNeeded()
      } catch {
        setAnswerError((current) => [
          current,
          'Đã nộp bài nhưng trình duyệt không thể thoát chế độ toàn màn hình.',
        ].filter(Boolean).join(' '))
      }
      setResult(submittedResult)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Nộp bài tập thất bại. Vui lòng thử lại.'))
    } finally {
      setSubmitting(false)
    }
  }

  const lessonPath = `/bai-hoc?bai=${encodeURIComponent(videoId)}`
  const title = location.state?.title || homework?.title || 'Bài tập'

  async function leaveHomework() {
    try {
      await exitFullscreenIfNeeded()
    } catch {
      // Trình duyệt không cho thoát toàn màn hình thì vẫn rời trang bình thường.
    }
    navigate(lessonPath)
  }

  if (result) {
    const details = result.details || []
    const missed = details.filter((detail) => detail.isCorrect !== true)
    return (
      <div className="shell pb-16 lg:pb-24">
        <ResultOverview
          backLabel="Quay lại bài học"
          backTo={lessonPath}
          blank={details.filter((detail) => !detail.selectedOpt).length}
          correct={result.totalCorrect ?? 0}
          dots={details.map((detail, index) => ({
            id: `cau-${detail.questionId || index}`,
            number: detail.orderIndex || index + 1,
            status: getQuestionStatus(detail),
          }))}
          incorrect={result.totalIncorrect ?? missed.length}
          onSelect={(dot) => scrollToElement(dot.id, { smooth: true })}
          score={result.score}
          subtitle={title}
          title="Kết quả bài tập"
          total={result.totalQuestions ?? questionItems.length}
        />
        {(answerUrl || answerLoading) && (
          <p className="mt-6">
            {answerUrl
              ? <Button href={answerUrl} rel="noreferrer" target="_blank" variant="white">Xem file đáp án chi tiết <Icon name="external" /></Button>
              : <span className="text-ice-muted" role="status">Đang tải đáp án...</span>}
          </p>
        )}
        {answerError && <p className="mt-6 rounded-2xl bg-ice-gold-100 px-5 py-4 text-ice-gold-800" role="alert">{answerError}</p>}
        <section className="mt-12">
          <h2 className="display-3">Đáp án chi tiết</h2>
          {!details.length && <p className="mt-3 text-ice-muted">Chưa có chi tiết câu trả lời.</p>}
          {details.length > 0 && (
            <div className="panel mt-6 px-5 py-2 sm:px-8">
              {details.map((detail, index) => (
                <QuestionReview
                  id={`cau-${detail.questionId || index}`}
                  key={detail.questionId || index}
                  number={detail.orderIndex || index + 1}
                  question={detail}
                  showAnswer
                />
              ))}
            </div>
          )}
        </section>
      </div>
    )
  }

  if (loading || (getExamId(homework) && !submission && !error)) return <ExamRoomState message="Đang mở bài tập..." />

  if (!submission || !activePart?.questions.length) {
    return (
      <ExamRoomState
        backLabel="Quay lại bài học"
        backTo={lessonPath}
        error={error || 'Bài tập này chưa có câu hỏi.'}
        onRetry={error ? () => window.location.reload() : undefined}
      />
    )
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white">
      <ExamIdentityBar exitLabel="Rời bài tập" onExit={() => setDialog('exit')} showIdentity={false} title={title}>
        <HomeworkPartTimer partId={activePart.id} />
        <Button disabled={submitting} onClick={() => setDialog('submit')} size="sm">{submitting ? 'Đang nộp...' : 'Nộp bài'}</Button>
      </ExamIdentityBar>
      {error && <p className="shrink-0 bg-ice-wrong-soft px-4 py-2 font-medium text-ice-wrong" role="alert">{error}</p>}
      <ExamWorkspace
        answers={answers}
        disabled={submitting}
        markedQuestions={markedQuestions}
        onAnswer={(questionId, selectedOpt) => setAnswers((current) => ({ ...current, [questionId]: selectedOpt }))}
        onGoToQuestion={goToQuestion}
        onNextPart={() => goToQuestion(partIndex + 1, 0)}
        onPreviousPart={() => goToQuestion(partIndex - 1, 0)}
        onSubmit={() => setDialog('submit')}
        onToggleMark={(questionId) => setMarkedQuestions((current) => ({ ...current, [questionId]: !current[questionId] }))}
        partIndex={partIndex}
        parts={parts}
        questionRefs={questionRefs}
      />
      {dialog === 'submit' && (
        <SubmitConfirmationDialog
          onCancel={() => setDialog('')}
          onConfirm={() => {
            setDialog('')
            handleSubmit()
          }}
          unansweredCount={Math.max(0, questionItems.length - answeredCount)}
        />
      )}
      {dialog === 'exit' && (
        <ConfirmDialog
          cancelLabel="Làm tiếp"
          confirmLabel="Rời đi"
          onCancel={() => setDialog('')}
          onConfirm={leaveHomework}
          stay
          title="Rời bài tập?"
        >
          Bài tập chưa nộp sẽ <strong className="text-ice-wrong">không được lưu lại</strong>.
        </ConfirmDialog>
      )}
      {!submitting && !dialog && (!hasStarted || securityWarning || fullscreenError) && (
        <ExamGate
          facts={`${questionItems.length} câu`}
          fullscreenError={fullscreenError}
          fullscreenUnavailable={fullscreenUnavailable}
          onEnter={enterExam}
          onExit={hasStarted ? undefined : leaveHomework}
          securityWarning={securityWarning}
        />
      )}
    </div>
  )
}

function HomeworkPartTimer({ partId }) {
  const { partTimes } = useExamTimer(partId)
  const seconds = partTimes[partId] || 0

  return (
    <span aria-label="Thời gian làm phần này" className="flex items-center gap-1.5 text-lg font-bold tabular-nums sm:text-xl" role="timer">
      <Icon className="max-sm:hidden" name="clock" />
      {Math.floor(seconds / 60).toString().padStart(2, '0')}:{(seconds % 60).toString().padStart(2, '0')}
    </span>
  )
}
