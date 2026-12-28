import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ExamGate } from './exam/ExamGate'
import { ExamWorkspace } from './exam/ExamWorkspace'
import { ExamIdentityBar } from './ExamIdentityBar'
import { Icon } from './Icon'
import { ConfirmDialog, SubmitConfirmationDialog } from './SubmitConfirmationDialog'
import { Button } from './ui'
import { useExamFullscreen } from '../hooks/useExamFullscreen'
import { exitFullscreenIfNeeded } from '../utils/fullscreen'

const RESUBMIT_DELAY = 4000

function formatTime(seconds) {
  return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`
}

function SaveStatus({ status, dirty }) {
  if (dirty || !status || status.error) return null
  return <p className="flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-ice-right" role="status"><Icon name="check" strokeWidth={3} /> {status.message}</p>
}

export function ExamTakeView({
  exam, partIndex, answers, isMock,
  remainingSeconds, submitting,
  error, markedQuestions,
  questionCount, answeredCount, questionRefs, chooseAnswer, toggleMark,
  handleSaveDraft, handleSubmit, goToQuestion, goToNextPart, goToPreviousPart,
  candidateName = 'Thí sinh', candidateSbd = '—', examStartedAt,
  trackingError, retryTracking, submitClosed = false,
  saveStatus, hasUnsavedChanges, timerStorageWarning,
}) {
  const navigate = useNavigate()
  const [dialog, setDialog] = useState('')
  const { enterExam, fullscreenError, fullscreenUnavailable, hasStarted, securityWarning } = useExamFullscreen()
  const autoSubmitStartedRef = useRef(false)
  const timeUp = isMock && remainingSeconds === 0

  // Hết giờ thì nộp ngay. Mất mạng đúng lúc đó thì cứ vài giây thử lại, tới khi máy chủ nhận hoặc báo quá hạn.
  useEffect(() => {
    if (!timeUp || submitting || submitClosed) return undefined
    const wait = autoSubmitStartedRef.current ? RESUBMIT_DELAY : 0
    const timer = window.setTimeout(() => {
      autoSubmitStartedRef.current = true
      setDialog('')
      void handleSubmit()
    }, wait)
    return () => window.clearTimeout(timer)
  }, [handleSubmit, submitClosed, submitting, timeUp])

  async function leaveExam() {
    handleSaveDraft()
    try {
      await exitFullscreenIfNeeded()
    } catch {
      // Trình duyệt không cho thoát toàn màn hình thì vẫn rời trang bình thường.
    }
    navigate(isMock ? '/thi-thu' : '/luyen-de')
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white">
      <ExamIdentityBar candidateName={candidateName} candidateSbd={candidateSbd} examStartedAt={examStartedAt} onExit={() => setDialog('exit')} title={exam.title || exam.examTitle}>
        {isMock && (
          <span
            aria-label="Thời gian còn lại"
            className={`flex items-center gap-1.5 text-xl font-extrabold tabular-nums sm:text-2xl ${remainingSeconds < 300 ? 'text-ice-gold' : 'text-white'}`}
            role="timer"
          >
            <Icon className="max-sm:hidden" name="clock" />
            {formatTime(remainingSeconds)}
          </span>
        )}
        <Button disabled={submitting} onClick={() => setDialog('submit')} size="sm">{submitting ? 'Đang nộp...' : 'Nộp bài'}</Button>
      </ExamIdentityBar>
      {trackingError && (
        <div className="shrink-0 bg-ice-gold-100 px-4 py-2 text-ice-gold-800" role="alert">
          Không thể ghi nhận thời gian phần đang làm: {trackingError} Thời gian từng phần có thể chưa chính xác.{' '}
          <button className="font-bold underline underline-offset-4" onClick={retryTracking} type="button">Thử lại</button>
        </div>
      )}
      {timerStorageWarning && <p className="shrink-0 bg-ice-gold-100 px-4 py-2 text-ice-gold-800" role="alert">{timerStorageWarning}</p>}
      {saveStatus?.error && <p className="shrink-0 bg-ice-gold-100 px-4 py-2 text-ice-gold-800" role="alert">{saveStatus.message}</p>}
      {error && <p className="shrink-0 bg-ice-wrong-soft px-4 py-2 font-medium text-ice-wrong" role="alert">{error}</p>}
      {timeUp && !submitClosed && (
        <p className="shrink-0 bg-ice-gold-100 px-4 py-2 text-ice-gold-800" role="status">
          Hết giờ. Bài đang được nộp, bạn giữ nguyên trang này nhé.
        </p>
      )}
      <ExamWorkspace
        allowHighlight={!isMock}
        answers={answers}
        disabled={submitting || timeUp}
        markedQuestions={markedQuestions}
        onAnswer={chooseAnswer}
        onGoToQuestion={goToQuestion}
        onNextPart={goToNextPart}
        onPreviousPart={goToPreviousPart}
        onSave={handleSaveDraft}
        onSubmit={() => setDialog('submit')}
        onToggleMark={toggleMark}
        partIndex={partIndex}
        parts={exam.parts}
        questionRefs={questionRefs}
        status={<SaveStatus dirty={hasUnsavedChanges} status={saveStatus} />}
      />
      {dialog === 'submit' && (
        <SubmitConfirmationDialog
          onCancel={() => setDialog('')}
          onConfirm={() => {
            setDialog('')
            handleSubmit()
          }}
          unansweredCount={Math.max(0, questionCount - answeredCount)}
        />
      )}
      {dialog === 'exit' && (
        <ConfirmDialog
          cancelLabel="Làm tiếp"
          confirmLabel="Lưu và rời đi"
          onCancel={() => setDialog('')}
          onConfirm={leaveExam}
          stay
          title="Rời phòng thi?"
        >
          Bài làm được lưu trên máy này, vào lại đề là làm tiếp được.
          {isMock && <strong className="text-ice-wrong"> Đồng hồ vẫn chạy khi bạn rời đi, hết giờ mà chưa nộp là mất lượt thi này.</strong>}
        </ConfirmDialog>
      )}
      {!submitting && !dialog && !timeUp && (!hasStarted || securityWarning || fullscreenError) && (
        <ExamGate
          facts={`${questionCount} câu${isMock ? `, còn ${formatTime(remainingSeconds)}` : ', không giới hạn giờ'}`}
          fullscreenError={fullscreenError}
          fullscreenUnavailable={fullscreenUnavailable}
          onEnter={enterExam}
          exitLabel={isMock ? 'Rời phòng thi' : undefined}
          onExit={hasStarted ? undefined : isMock ? () => setDialog('exit') : leaveExam}
          securityWarning={securityWarning}
        />
      )}
    </div>
  )
}
