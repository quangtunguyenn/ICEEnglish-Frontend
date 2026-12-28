import { useEffect, useRef, useState } from 'react'
import { EMPTY_BOARD } from '../../campaign/board'
import { estimateScore, formatScore, getMark, getNeeded, gradeAnswers, hasPassages, MIN_ANSWERED } from '../../campaign/score'
import { isPast } from '../../campaign/time'
import { track } from '../../services/analytics'
import { getMySchool, getRun, isWeekly, saveMySchool, saveRun, sendEntry, updateBoard, useCampaign } from '../../services/campaign'
import { getQuizMistakes } from '../../study/pack'
import { saveQuiz } from '../../study/store'
import { Icon } from '../Icon'
import { Bubble, Button } from '../ui'
import { ExamText, Options } from './QuestionCard'
import { QuestionMap } from './QuestionMap'
import { SchoolRanks } from './SchoolRanks'
import { SchoolStep } from './SchoolStep'
import { ScoreCard } from './ScoreCard'

const SAVE_EVERY = 5
const LONG = 12
const newRun = (round) => ({ answers: round.questions.map(() => null), index: 0, startedAt: null, used: 0, seconds: 0, step: 'questions', mark: null, flags: [], shown: [] })
const openRun = (round) => ({ ...newRun(round), ...getRun(round) })
const countAnswered = (answers) => answers.filter(Boolean).length
const formatClock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

/** Chỉ đếm lúc trang đang mở trên màn hình: đóng trang rồi trong ngày mở lại thì còn nguyên số phút. */
function useActiveSeconds(initial, running) {
  const used = useRef(initial)
  const [seconds, setSeconds] = useState(Math.floor(initial))
  useEffect(() => {
    if (!running) return undefined
    let last = Date.now()
    const timer = window.setInterval(() => {
      const now = Date.now()
      // Máy ngủ rồi thức dậy thì nhịp đầu dài bất thường, không tính phần đó.
      if (!document.hidden) used.current += Math.min(Math.max(0, now - last), 3000) / 1000
      last = now
      setSeconds(Math.floor(used.current))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running])
  function reset() {
    used.current = 0
    setSeconds(0)
  }
  return { seconds, used, reset }
}

/** Bài ngắn: mỗi câu một vạch. Vạch vàng là câu đang làm, vạch xanh là câu đã chọn. */
function Progress({ answers, index, onJump }) {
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

function Explanation({ question, picked, onNext, label }) {
  const right = picked === question.answer
  const ref = useRef(null)
  // Trên điện thoại lời giải nằm dưới mép màn hình, chọn xong thì cuộn vừa đủ để thấy.
  useEffect(() => { ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [])
  return (
    <div className="animate-rise mt-4 scroll-mb-24 border-t-2 border-dashed border-ice-line pt-4" ref={ref} role="status">
      <p className={`text-lg font-extrabold ${right ? 'text-ice-right' : 'text-ice-wrong'}`}>{right ? 'Đúng rồi!' : `Chưa đúng, đáp án là ${question.answer}`}</p>
      <ExamText className="mt-1 !font-sans leading-relaxed !text-ice-text">{question.explanation}</ExamText>
      <Button className="mt-4 w-full sm:w-auto" onClick={onNext} variant="navy">{label} <Icon name="arrowRight" /></Button>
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
 * Bài của một tập, từ một câu tới cả đề 40 câu. Em chọn trường trước, một chạm, rồi vào câu 1. Câu 1 báo đúng sai ngay
 * vì đó là câu trong video; từ câu 2 làm như thi, xem lời giải ở cuối. Không bao giờ đòi tài khoản hay số điện thoại.
 * `classSchool`: trường của lớp khi em vào bằng link lớp, khỏi hỏi lại. `showRanks`: hiện bảng trường dưới bài, dùng ở
 * trang không có bảng trường riêng; nộp bài rồi thì bảng đã nằm trong phần kết quả.
 */
export function WeekQuiz({ round, classSchool = '', showRanks = false }) {
  const { schools, moreSchools } = useCampaign()
  const [run, setRun] = useState(() => openRun(round))
  const [school, setSchool] = useState(() => classSchool || getMySchool().school)
  const [picking, setPicking] = useState(false)
  const cardRef = useRef(null)
  useQuietChat(cardRef)
  const movedRef = useRef(false)
  const weekly = isWeekly(round)
  const limit = round.minutes * 60
  const { answers, index, startedAt, step, flags, shown } = run
  const total = answers.length
  const needed = getNeeded(total)
  const question = round.questions[index]
  const answered = countAnswered(answers)
  // Tập đã khóa sổ thì trường không còn được đếm, khỏi hỏi.
  const askSchool = weekly && step === 'questions' && (picking || (!school && !isPast(round.closesAt)))
  const [timing, setTiming] = useState(() => Boolean(startedAt) && step === 'questions' && run.used < limit)
  const { seconds, used, reset } = useActiveSeconds(run.used, timing && !askSchool)
  const isTimeOver = Boolean(startedAt) && seconds >= limit
  const isRevealed = Boolean(answers[index]) && (index === 0 || shown.includes(index))
  const passage = question.passage ? round.passages?.[question.passage] : ''
  const isWide = hasPassages(round)
  const blank = answers.findIndex((answer) => !answer)

  function update(changes) {
    setRun((current) => {
      const next = { ...current, ...changes, used: used.current }
      saveRun(round, next)
      return next
    })
  }

  // Ghi lại số giây đã dùng, để đóng trang giữa chừng vẫn mở lại đúng chỗ.
  const savePoint = Math.floor(seconds / SAVE_EVERY)
  useEffect(() => {
    if (timing) saveRun(round, { ...run, used: used.current })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savePoint])

  useEffect(() => {
    if (!movedRef.current) return
    const card = cardRef.current
    card?.focus({ preventScroll: true })
    if ((card?.getBoundingClientRect().top ?? 0) < 60) card.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [index, step, askSchool])

  function finish(finalAnswers = answers) {
    movedRef.current = true
    setTiming(false)
    const spent = Math.min(limit, Math.max(1, Math.round(used.current)))
    const { mistakes, passages } = getQuizMistakes(round, finalAnswers)
    saveQuiz(mistakes, passages)
    if (!weekly) track('mini_test_finished')
    const { answered: count, correct } = gradeAnswers(round.questions, finalAnswers)
    update({ answers: finalAnswers, seconds: spent, result: { answered: count, correct }, step: 'score', sent: false })
    if (weekly) sendInBackground({ answers: finalAnswers, seconds: spent })
  }

  function sendInBackground(entry) {
    const classCode = getMySchool().classCode || ''
    sendEntry(round, entry).then((receipt) => {
      update({ receipt, sent: true, classCode })
      updateBoard(round.week, receipt?.board)
    }).catch(() => update({ sent: false }))
  }

  // Hết giờ thì chấm luôn; chưa đủ câu thì cho làm tiếp chứ không vứt bài đi.
  useEffect(() => {
    if (step === 'questions' && isTimeOver && answered >= needed) finish()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTimeOver, answered, step])

  // Lần trước mất mạng, hoặc đóng trang trước khi gửi xong, thì gửi lại khi mở trang. Vào bằng link lớp sau khi đã
  // làm bài thì gửi thêm một lần để lớp được tính; máy chủ vẫn chỉ tính mỗi bạn một lượt.
  useEffect(() => {
    if (!weekly || run.step !== 'score') return
    if (run.sent !== true || (getMySchool().classCode || '') !== (run.classCode || '')) sendInBackground(run)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function pick(letter) {
    if (isRevealed) return
    if (!startedAt) {
      track(weekly ? 'week_started' : 'mini_test_started')
      setTiming(true)
    }
    const next = answers.map((answer, position) => (position === index ? letter : answer))
    update({ answers: next, startedAt: startedAt ?? Date.now(), mark: getMark(round.questions, next, run.mark) })
  }

  function go(position) {
    movedRef.current = true
    update({ index: position })
  }

  function pickSchool(choice) {
    // Đổi sang trường khác thì link lớp cũ không còn đúng nữa.
    saveMySchool({ school: choice, ...(school && choice !== school && { classCode: '' }) })
    setSchool(choice)
    setPicking(false)
    movedRef.current = true
  }

  /** Làm tiếp phần còn bỏ trống. Câu nào đã xem lời giải thì giữ nguyên lựa chọn. */
  function resume() {
    movedRef.current = true
    setTiming(true)
    update({ step: 'questions', index: blank, shown: answers.flatMap((answer, position) => (answer ? [position] : [])) })
  }

  function restart() {
    movedRef.current = true
    reset()
    setTiming(false)
    update({ ...newRun(round), receipt: undefined, sent: undefined })
  }

  if (step === 'score') {
    return (
      <div className="mx-auto max-w-2xl scroll-mt-20 outline-none" ref={cardRef} tabIndex={-1}>
        <ScoreCard onRestart={restart} onResume={blank >= 0 && !isTimeOver ? resume : null} onTellExam={() => sendInBackground(run)} round={round} run={run} />
      </div>
    )
  }

  const ranks = showRanks && round.board?.total > 0 && <section aria-labelledby="past-ranks" className="panel mx-auto mt-6 max-w-2xl px-5 py-5 text-ice-text sm:p-7">
    <h2 className="text-xl font-extrabold" id="past-ranks">{round.board.total} bạn đã làm tập này</h2>
    {round.winner && <p className="mt-1 font-semibold text-ice-navy">Trường của tuần: {round.winner}</p>}
    <div className="mt-5"><SchoolRanks board={round.board} limit={10} mine={school} /></div>
  </section>

  if (askSchool) {
    return (
      <>
      <div className="sheet mx-auto max-w-2xl scroll-mt-20 px-4 pb-3 pt-4 text-ice-text outline-none sm:p-7" ref={cardRef} tabIndex={-1}>
        <SchoolStep board={round.board ?? EMPTY_BOARD} current={school} facts={`${total} câu, ${round.minutes} phút`} moreSchools={moreSchools} onPick={pickSchool} schools={schools} />
      </div>
      {ranks}
      </>
    )
  }

  const isLast = index === total - 1
  const canFinish = answered >= needed
  const finishLabel = total < MIN_ANSWERED ? 'Xem kết quả' : 'Xem Điểm giả sử'
  const nextBlank = blank < 0 ? null : blank
  const narrow = isWide ? 'mx-auto w-full max-w-2xl' : ''
  return (
    <>
    <div className="sheet scroll-mt-20 px-4 pb-3 pt-3 text-ice-text outline-none sm:p-7" ref={cardRef} tabIndex={-1}>
      <div className="@container">
        <div className="mb-2 flex items-center justify-between gap-3 text-[0.95rem]">
          <p><strong className="text-ice-navy">Câu {index + 1}/{total}</strong>{index === 0 && round.videoUrl ? <span className="text-ice-muted"> · câu trong video</span> : null}</p>
          <p className="flex shrink-0 items-center gap-1.5 font-semibold tabular-nums text-ice-navy">
            <Icon name="clock" size="1rem" /> <span className="sr-only">Còn lại</span>{isTimeOver ? 'Hết giờ' : formatClock(Math.max(0, limit - seconds))}
          </p>
        </div>
        {total > LONG
          ? <QuestionMap answers={answers} flags={flags} index={index} onFlag={() => update({ flags: flags.includes(index) ? flags.filter((item) => item !== index) : [...flags, index] })} onJump={go} />
          : total > 1 && <Progress answers={answers} index={index} onJump={go} />}
        {run.mark?.answered === answered && <MarkNote mark={run.mark} />}
        <div className={passage ? 'mt-2.5 grid items-start gap-x-8 @3xl:grid-cols-2' : `mt-2.5 ${narrow}`}>
          {passage && (
            <details className="group mb-4 rounded-xl bg-ice-mist px-4 @3xl:mb-0" key={question.passage} open>
              <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-bold text-ice-navy">Bài đọc <span className="flex items-center gap-1 text-[0.95rem] font-semibold text-ice-blue"><span className="group-open:hidden">Mở ra</span><span className="hidden group-open:inline">Thu gọn</span><Icon className="transition-transform group-open:rotate-180" name="chevronDown" size="1rem" /></span></summary>
              <ExamText className="max-h-60 overflow-y-auto pb-4 text-[1.08rem] leading-relaxed @3xl:max-h-[min(34rem,62vh)] @3xl:pr-2">{passage}</ExamText>
            </details>
          )}
          <div className="min-w-0">
          <div className="animate-fade" key={index}>
            <ExamText className="text-[1.15rem] font-bold leading-snug sm:text-[1.3rem]">{question.text}</ExamText>
            <div className="mt-3"><Options onPick={pick} picked={answers[index]} question={question} revealed={isRevealed} /></div>
            {isRevealed && (nextBlank === null
              ? <Explanation label={finishLabel} onNext={() => finish()} picked={answers[index]} question={question} />
              : <Explanation label={index === 0 && answered < needed ? 'Làm tiếp để biết điểm' : 'Làm tiếp'} onNext={() => go(nextBlank)} picked={answers[index]} question={question} />)}
          </div>
          {index > 0 && (
            <div className="mt-4 flex items-center gap-2">
              <Button aria-label="Câu trước" className="!px-3.5" onClick={() => go(index - 1)} variant="white"><Icon name="arrowLeft" /></Button>
              {isLast
                ? <Button className="flex-1" disabled={!canFinish} onClick={() => finish()}>{finishLabel}</Button>
                : <Button className="flex-1" onClick={() => go(index + 1)} variant="navy">{answers[index] ? 'Câu tiếp' : 'Để sau'} <Icon name="arrowRight" /></Button>}
            </div>
          )}
          <div className="mt-3 flex min-h-11 flex-wrap items-center justify-center gap-x-5 text-center text-[0.95rem]">
            {isLast && index > 0 && nextBlank !== null && nextBlank !== index
              ? <button className="link min-h-11" onClick={() => go(nextBlank)} type="button">Còn {total - answered} câu chưa làm, quay lại câu {nextBlank + 1}</button>
              : index > 0 && !isLast && canFinish
                ? <button className="link min-h-11" onClick={() => finish()} type="button">Xem điểm luôn với {answered} câu đã làm</button>
                : <p className="text-ice-muted">{total > MIN_ANSWERED ? `Từ câu ${MIN_ANSWERED} là xem được điểm` : total === MIN_ANSWERED ? `Xong ${MIN_ANSWERED} câu là có điểm` : 'Làm xong là có kết quả ngay'}</p>}
            {weekly && school && !isPast(round.closesAt) && <p className="text-ice-muted">{school} <button className="link min-h-11 px-1" onClick={() => setPicking(true)} type="button">Đổi trường</button></p>}
          </div>
          </div>
        </div>
      </div>
    </div>
    {ranks}
    </>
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
