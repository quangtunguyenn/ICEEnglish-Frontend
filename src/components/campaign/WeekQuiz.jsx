import { useEffect, useRef, useState } from 'react'
import { estimateScore, formatScore, getMark, gradeAnswers, MIN_ANSWERED } from '../../campaign/score'
import { track } from '../../services/analytics'
import { getMySchool, getRun, isWeekly, saveMySchool, saveRun, sendEntry } from '../../services/campaign'
import { getQuizMistakes } from '../../study/pack'
import { saveQuiz } from '../../study/store'
import { Icon } from '../Icon'
import { Bubble, Button } from '../ui'
import { ExamText, Options } from './QuestionCard'
import { SchoolStep } from './SchoolStep'
import { ScoreCard } from './ScoreCard'

const newRun = (round) => ({ answers: round.questions.map(() => null), index: 0, startedAt: null, seconds: 0, step: 'questions', mark: null })
const countAnswered = (answers) => answers.filter(Boolean).length
const formatClock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

function useSecondsLeft(startedAt, limit, running) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!running) return undefined
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [running])
  return startedAt ? Math.max(0, Math.ceil(limit - (Math.max(now, startedAt) - startedAt) / 1000)) : limit
}

/** Bảng chọn câu: ô vàng là câu đang làm, ô xanh là câu đã chọn. */
function Progress({ answers, index, onJump }) {
  if (answers.length > 12) {
    return (
      <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-ice-sky">
        <span className="block h-full rounded-full bg-ice-gold transition-[width]" style={{ width: `${((index + 1) / answers.length) * 100}%` }} />
      </div>
    )
  }
  return (
    <ol aria-label="Các câu" className="flex gap-1">
      {answers.map((answer, position) => (
        <li className="flex-1" key={position}>
          <button
            aria-current={position === index ? 'step' : undefined}
            aria-label={`Câu ${position + 1}${answer ? ', đã chọn' : ', chưa làm'}`}
            className="grid h-7 w-full place-items-center disabled:cursor-default"
            disabled={!answers[0]}
            onClick={() => onJump(position)}
            type="button"
          >
            <span className={`h-2 w-full rounded-full ${position === index ? 'bg-ice-gold' : answer ? 'bg-ice-blue' : 'bg-ice-line'}`} />
          </button>
        </li>
      ))}
    </ol>
  )
}

function FirstAnswer({ question, picked, onNext }) {
  const right = picked === question.answer
  const ref = useRef(null)
  // Trên điện thoại lời giải nằm dưới mép màn hình, chọn xong thì cuộn vừa đủ để thấy.
  useEffect(() => { ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [])
  return (
    <div className="animate-rise mt-4 scroll-mb-24 border-t-2 border-dashed border-ice-line pt-4" ref={ref} role="status">
      <p className={`text-lg font-extrabold ${right ? 'text-ice-right' : 'text-ice-wrong'}`}>{right ? 'Đúng rồi!' : `Chưa đúng, đáp án là ${question.answer}`}</p>
      <ExamText className="mt-1 !font-sans leading-relaxed !text-ice-text">{question.explanation}</ExamText>
      <Button className="mt-4 w-full sm:w-auto" onClick={onNext} variant="navy">Làm tiếp để biết điểm <Icon name="arrowRight" /></Button>
    </div>
  )
}

/** Điểm tạm của đề dài, để em biết mình đang ở đâu mà không phải dừng bài. */
function MarkNote({ mark }) {
  const { score, low, high, atLeast } = estimateScore(mark.correct, mark.answered)
  return (
    <p className="animate-pop mt-2.5 rounded-xl bg-ice-gold-100 px-4 py-2.5 leading-snug" key={mark.answered} role="status">
      Điểm tạm sau {mark.answered} câu, ước lượng: <strong className="text-ice-navy">{atLeast ? `từ ${formatScore(low)} trở lên` : `${formatScore(score)} (từ ${formatScore(low)} tới ${formatScore(high)})`}</strong>
    </p>
  )
}

/** Trên điện thoại, nút trợ lý tạm ẩn khi bài làm đang ở trên màn hình để không đè lên đáp án (xem ChatWidget). */
function useQuietChat(ref) {
  useEffect(() => {
    const root = document.documentElement
    const observer = new IntersectionObserver(([entry]) => { root.toggleAttribute('data-quiz', entry.isIntersecting) }, { rootMargin: '-20% 0px -10% 0px' })
    if (ref.current) observer.observe(ref.current)
    return () => {
      observer.disconnect()
      root.removeAttribute('data-quiz')
    }
  }, [ref])
}

/**
 * Bài của tuần. Câu 1 báo đúng sai ngay vì đó là câu trong video; từ câu 2 làm như thi, xem lời giải ở cuối.
 * Không xin gì trước khi có điểm.
 */
export function WeekQuiz({ round, schools }) {
  const [run, setRun] = useState(() => getRun(round) ?? newRun(round))
  const cardRef = useRef(null)
  useQuietChat(cardRef)
  const movedRef = useRef(false)
  const limit = round.minutes * 60
  const { answers, index, startedAt, step } = run
  const question = round.questions[index]
  const answered = countAnswered(answers)
  const secondsLeft = useSecondsLeft(startedAt, limit, step === 'questions' && Boolean(startedAt))
  const isTimeOver = Boolean(startedAt) && secondsLeft === 0
  const isFirstRevealed = index === 0 && Boolean(answers[0])
  const passage = question.passage ? round.passages?.[question.passage] : ''

  function update(changes) {
    setRun((current) => {
      const next = { ...current, ...changes }
      saveRun(round, next)
      return next
    })
  }

  useEffect(() => {
    if (!movedRef.current) return
    const card = cardRef.current
    card?.focus({ preventScroll: true })
    if ((card?.getBoundingClientRect().top ?? 0) < 60) card.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [index, step])

  function finish(finalAnswers = answers) {
    movedRef.current = true
    const seconds = Math.min(limit, Math.max(1, Math.round((Date.now() - startedAt) / 1000)))
    const { mistakes, passages } = getQuizMistakes(round, finalAnswers)
    saveQuiz(mistakes, passages)
    if (!isWeekly(round)) track('mini_test_finished')
    // Bạn vào bằng link lớp thì đã biết trường rồi, không hỏi lại.
    const known = getMySchool().school
    const { answered: total, correct } = gradeAnswers(round.questions, finalAnswers)
    update({ answers: finalAnswers, seconds, result: { answered: total, correct }, step: isWeekly(round) && !known ? 'school' : 'score' })
    if (isWeekly(round) && known) sendInBackground({ answers: finalAnswers, seconds })
  }

  function sendInBackground(entry) {
    const classCode = getMySchool().classCode || ''
    sendEntry(round, entry).then((receipt) => update({ receipt, sent: true, classCode })).catch(() => update({ sent: false }))
  }

  // Hết giờ thì chấm luôn; chưa đủ 5 câu thì cho làm tiếp chứ không vứt bài đi.
  useEffect(() => {
    if (step === 'questions' && isTimeOver && answered >= MIN_ANSWERED) finish()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTimeOver, answered, step])

  // Lần trước mất mạng, hoặc đóng trang trước khi gửi xong, thì gửi lại khi mở trang. Vào bằng link lớp sau khi đã
  // làm bài thì gửi thêm một lần để lớp được tính; máy chủ vẫn chỉ tính mỗi bạn một lượt.
  useEffect(() => {
    if (!isWeekly(round) || run.step !== 'score') return
    if (run.sent !== true || (getMySchool().classCode || '') !== (run.classCode || '')) sendInBackground(run)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function pick(letter) {
    if (isFirstRevealed) return
    if (!startedAt) track(isWeekly(round) ? 'week_started' : 'mini_test_started')
    const next = answers.map((answer, position) => (position === index ? letter : answer))
    update({ answers: next, startedAt: startedAt ?? Date.now(), mark: getMark(round.questions, next, run.mark) })
  }

  function go(position) {
    movedRef.current = true
    update({ index: position })
  }

  function finishSchool(choice) {
    if (choice) saveMySchool(choice)
    movedRef.current = true
    update({ step: 'score' })
    sendInBackground(run)
  }

  if (step === 'score') {
    return (
      <div className="scroll-mt-20 outline-none" ref={cardRef} tabIndex={-1}>
        <ScoreCard onRestart={() => { movedRef.current = true; update({ ...newRun(round), receipt: undefined, sent: undefined }) }} round={round} run={run} />
      </div>
    )
  }

  const isLast = index === answers.length - 1
  return (
    <div className="sheet scroll-mt-20 px-4 pb-3 pt-3 text-ice-text outline-none sm:p-7" ref={cardRef} tabIndex={-1}>
      {step === 'school' ? <SchoolStep onDone={finishSchool} onSkip={() => finishSchool(null)} schools={schools} /> : (
        <>
          <div className="mb-2 flex items-center justify-between gap-3 text-[0.95rem]">
            <p><strong className="text-ice-navy">Câu {index + 1}/{answers.length}</strong>{index === 0 && round.videoUrl ? <span className="text-ice-muted"> · câu trong video</span> : null}</p>
            <p className="flex shrink-0 items-center gap-1.5 font-semibold tabular-nums text-ice-navy">
              <Icon name="clock" size="1rem" /> <span className="sr-only">Còn lại</span>{isTimeOver ? 'Hết giờ' : formatClock(secondsLeft)}
            </p>
          </div>
          <Progress answers={answers} index={index} onJump={go} />
          {run.mark && <MarkNote mark={run.mark} />}
          <div className="animate-fade mt-2.5" key={index}>
            {passage && (
              <details className="mb-4 rounded-xl bg-ice-mist px-4" open>
                <summary className="flex min-h-11 items-center font-bold text-ice-navy">Bài đọc</summary>
                <ExamText className="max-h-72 overflow-y-auto pb-4 text-[1.08rem] leading-relaxed">{passage}</ExamText>
              </details>
            )}
            <ExamText className="text-[1.15rem] font-bold leading-snug sm:text-[1.3rem]">{question.text}</ExamText>
            <div className="mt-3"><Options onPick={pick} picked={answers[index]} question={question} revealed={isFirstRevealed} /></div>
            {isFirstRevealed && <FirstAnswer onNext={() => go(Math.max(1, answers.findIndex((answer) => !answer)))} picked={answers[0]} question={question} />}
          </div>
          {index > 0 && (
            <div className="mt-4 flex items-center gap-2">
              <Button aria-label="Câu trước" className="!px-3.5" onClick={() => go(index - 1)} variant="white"><Icon name="arrowLeft" /></Button>
              {isLast
                ? <Button className="flex-1" disabled={answered < MIN_ANSWERED} onClick={() => finish()}>Xem Điểm giả sử</Button>
                : <Button className="flex-1" onClick={() => go(index + 1)} variant="navy">{answers[index] ? 'Câu tiếp' : 'Để sau'} <Icon name="arrowRight" /></Button>}
            </div>
          )}
          <div className="mt-3 flex min-h-11 items-center justify-center text-center text-[0.95rem]">
            {index > 0 && !isLast && answered >= MIN_ANSWERED
              ? <button className="link min-h-11" onClick={() => finish()} type="button">Xem điểm luôn với {answered} câu đã làm</button>
              : isLast && answered < MIN_ANSWERED
                ? <p className="text-ice-muted">Cần ít nhất {MIN_ANSWERED} câu, em đã làm {answered}.</p>
                : <p className="flex items-center gap-2 text-ice-muted">{answers.length > MIN_ANSWERED ? `Từ câu ${MIN_ANSWERED} là xem được điểm` : `Xong ${MIN_ANSWERED} câu là có điểm`}</p>}
          </div>
        </>
      )}
    </div>
  )
}

/** Khung chờ cao bằng thẻ câu hỏi để trang không giật khi bài về tới. */
export function QuizLoading() {
  return (
    <div aria-label="Đang tải câu hỏi" className="sheet px-4 py-4 sm:p-7" role="status">
      <div className="skeleton h-5 w-2/3" />
      <div className="skeleton mt-4 h-14" />
      <div className="mt-4 grid gap-2 sm:grid-cols-2">{[1, 2, 3, 4].map((key) => <div className="flex h-12 items-center gap-3 rounded-xl border-2 border-ice-line px-3" key={key}><Bubble size="2rem" /></div>)}</div>
      <div className="h-14" />
    </div>
  )
}
