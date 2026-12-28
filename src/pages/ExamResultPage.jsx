import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Navigate, useLocation, useParams } from 'react-router-dom'
import { Mascot } from '../components/Brand'
import { useConsultationInvite } from '../components/ConsultationInvite'
import { getQuestionStatus, PassageReview, QuestionReview } from '../components/exam/QuestionReview'
import { Icon } from '../components/Icon'
import { ResultOverview } from '../components/ResultOverview'
import { ExamPack } from '../components/study/ExamPack'
import { Button, PageLoading, StateNote } from '../components/ui'
import { COURSE, EXAM, formatPrice, formatScore } from '../config/site'
import { useGuestMode } from '../hooks/useGuestMode'
import { getApiErrorMessage, getExamAnswersRevealed, getGuestExamPartLogs, getSubmissionPartLogs, getSubmissionReview } from '../services/api'
import { buildNumberMap, renumberText } from '../utils/examNumbering'
import { scrollToElement } from '../utils/navigationScroll'
import { describePace, isBelievable } from '../utils/partTime'
import { formatPracticeSubmissionDate } from '../utils/practiceHistory'

const EMPTY_PART_LOGS = []

function formatDate(value) {
  if (!value) return '—'
  if (!Number.isFinite(Date.parse(value))) return 'Không xác định'
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(value))
}

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  if (!minutes) return `${rest} giây`
  return rest ? `${minutes} phút ${rest} giây` : `${minutes} phút`
}

function validDuration(value, minimum = 0) {
  return Number.isSafeInteger(value) && value >= minimum
}

function formatPartName(name, displayNumber) {
  const label = `Phần ${displayNumber}`
  const title = typeof name === 'string' ? name.trim() : ''
  if (!title || /^(?:part|phần)$/i.test(title)) return label
  if (/^(?:part|phần)\s*\d+\b/i.test(title)) return title.replace(/^(?:part|phần)\s*\d+\b/i, label)
  return `${label}: ${title}`
}

const PACE_TEXT = {
  even: () => 'Vừa đúng thời gian gợi ý',
  slow: (gap) => `Chậm hơn gợi ý ${gap}`,
  fast: (gap) => `Nhanh hơn gợi ý ${gap}`,
  strong: (gap) => `Nhanh hơn gợi ý ${gap} mà vẫn chắc tay`,
  rushed: (gap) => `Sớm hơn gợi ý ${gap} nhưng sai nhiều. Lần sau đọc kỹ hơn, vẫn đủ giờ.`,
}

/** Một phần của đề: đúng mấy câu, làm mất bao lâu so với thời gian gợi ý. `answered` bằng 0 là chưa làm phần này. */
function PartSummary({ part, displayNumber, name, questions, answered }) {
  const actual = part.timeSpentSeconds
  const recommended = part.recommendedTimeSeconds
  const hasRecommended = validDuration(recommended)
  const skipped = answered === 0
  const hasActual = validDuration(actual) && !skipped && isBelievable(actual, hasRecommended ? recommended : 0)
  const scale = hasActual && hasRecommended ? Math.max(actual, recommended) * 1.08 : 0
  const correct = questions?.filter((question) => question.isCorrect === true).length
  const pace = hasActual && hasRecommended ? describePace({ actual, recommended, correct, total: questions?.length }) : null
  const actualText = skipped ? 'Chưa làm phần này'
    : hasActual ? formatDuration(actual)
      : actual == null ? 'Chưa ghi nhận' : validDuration(actual) ? 'Không tính được thời gian' : 'Dữ liệu không hợp lệ'

  return (
    <article className="grid gap-x-10 gap-y-3 border-b border-ice-line py-5 last:border-0 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:items-center">
      <div>
        <h3 className="text-lg font-bold leading-snug">{formatPartName(name, displayNumber)}</h3>
        {questions?.length > 0 && <p className="mt-1">Đúng <strong className="text-ice-navy">{correct}/{questions.length}</strong> câu</p>}
      </div>
      <div>
        <p className="flex flex-wrap items-baseline justify-between gap-x-4">
          <strong className="text-lg text-ice-navy">{actualText}</strong>
          <span className="text-ice-muted">{hasRecommended ? `Gợi ý ${formatDuration(recommended)}` : recommended == null ? 'Chưa có gợi ý' : 'Dữ liệu không hợp lệ'}</span>
        </p>
        {pace && (
          <>
            {scale > 0 && (
              <div aria-hidden="true" className="relative mt-2 h-2.5 rounded-full bg-ice-sky">
                <span className="absolute inset-y-0 left-0 rounded-full bg-ice-navy" style={{ width: `${(actual / scale) * 100}%` }} />
                <span className="absolute -inset-y-1 w-1 rounded-full bg-ice-gold ring-2 ring-white" style={{ left: `${(recommended / scale) * 100}%` }} />
              </div>
            )}
            <p className="mt-2 text-sm font-semibold text-ice-muted">
              {PACE_TEXT[pace.kind](formatDuration(pace.seconds ?? 0))}
            </p>
          </>
        )}
      </div>
    </article>
  )
}

function ShareResult({ score, examTitle, path }) {
  const [copied, setCopied] = useState(false)

  async function share() {
    const text = `Mình được ${formatScore(score)} điểm ${examTitle} trên ICE English. Bạn thử xem được mấy điểm?`
    const url = `${window.location.origin}${path}`
    try {
      if (navigator.share) await navigator.share({ text, url })
      else {
        await navigator.clipboard.writeText(`${text} ${url}`)
        setCopied(true)
      }
    } catch {
      // Người dùng đóng bảng chia sẻ thì thôi.
    }
  }

  return (
    <Button onClick={share} variant="line">
      <Icon name={copied ? 'check' : 'share'} /> {copied ? 'Đã chép lời mời' : 'Rủ bạn làm thử'}
    </Button>
  )
}

/** Khách vừa biết điểm: quy số câu chưa đúng ra điểm và chỉ cách lấy lại. */
function CourseInvite({ missed, total }) {
  const points = total > 0 ? (missed * 10) / total : 0
  return (
    <aside className="relative mt-6 overflow-hidden rounded-3xl bg-ice-gold p-6 text-ice-navy sm:p-9">
      <div className="relative z-10 sm:max-w-[68%]">
        <h2 className="display-3">
          {missed > 0 ? `${missed} câu chưa đúng là ${formatScore(points)} điểm đang chờ em.` : !total ? 'Câu nào chưa chắc, có giảng viên chữa cho em.' : `Đúng hết! Giữ phong độ này tới ${EXAM.dateLabel} nhé.`}
        </h2>
        <p className="mt-3 max-w-xl text-lg leading-relaxed">
          Ở {COURSE.name}, mỗi tuần em làm {COURSE.examsPerWeek} đề {COURSE.examSet} được giảng viên sửa, rồi có {COURSE.extraClassesPerWeek} buổi extra class online để hỏi lại đúng những câu này.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button to="/giu-cho" variant="navy">Học thử một buổi miễn phí</Button>
          <Button to={COURSE.path} variant="white">Xem khóa {formatPrice(COURSE.price)}</Button>
        </div>
      </div>
      <Mascot className="absolute -bottom-3 right-3 hidden h-56 w-auto sm:block" pose="chitay" sizes="21rem" />
    </aside>
  )
}

function Note({ children, ...props }) {
  return <p className="mt-4 rounded-2xl bg-ice-gold-100 px-5 py-4 text-ice-gold-800" {...props}>{children}</p>
}

function readStoredResult(submissionId) {
  const stored = sessionStorage.getItem(`exam-result:${submissionId}`)
  if (!stored) return null

  try {
    return JSON.parse(stored)
  } catch {
    return null
  }
}

function groupQuestionsByPart(result, partTimeLogs) {
  const details = result?.details || []
  const logByPartId = new Map(partTimeLogs.map((part, index) => [String(part.partId), { ...part, position: index }]))
  const translations = new Map(
    (result?.partTranslations || []).map((part) => [part.partId, part]),
  )
  const partPosition = (part) => part.displayIndex ?? part.orderIndex ?? 0
  const parts = [...(result?.parts || [])].sort(
    (first, second) => partPosition(first) - partPosition(second),
  )
  const groups = new Map(parts.map((part) => [part.partId, {
    key: part.partId,
    name: part.partName || logByPartId.get(String(part.partId))?.partName,
    partType: part.partType || part.part_type || '',
    passageText: part.passageText || part.passage_text || '',
    translate: translations.get(part.partId)?.translate || '',
    questions: [],
  }]))

  details.forEach((question) => {
    const key = question.partId || 'ungrouped'
    if (!groups.has(key)) {
      const translation = translations.get(key)
      groups.set(key, {
        key,
        name: translation?.partName || logByPartId.get(String(key))?.partName || '',
        partType: translation?.partType || question.partType || question.part_type || '',
        passageText: translation?.passage_text || translation?.passageText || '',
        translate: translation?.translate || '',
        questions: [],
      })
    }
    groups.get(key).questions.push(question)
  })

  const populatedGroups = [...groups.values()].filter((group) => group.questions.length > 0)
  if (populatedGroups.every((group) => logByPartId.has(String(group.key)))) {
    populatedGroups.sort((first, second) =>
      logByPartId.get(String(first.key)).position - logByPartId.get(String(second.key)).position,
    )
  }
  return populatedGroups
    .map((group) => {
      const map = buildNumberMap(group.questions)
      return {
        ...group,
        name: renumberText(group.name, map),
        passageText: renumberText(group.passageText, map),
        questions: [...group.questions]
          .sort((first, second) => (first.orderIndex ?? 0) - (second.orderIndex ?? 0))
          .map((question) => ({
            ...question,
            content: renumberText(question.content, map),
            explanation: renumberText(question.explanation, map),
          })),
      }
    })
}

/** Số câu đã chọn đáp án của một phần, `undefined` khi không có chi tiết từng câu. */
function countAnswered(groups, partId) {
  const group = groups.find((item) => String(item.key) === String(partId))
  return group?.questions.filter((question) => question.selectedOpt).length
}

export function ExamResultPage({ resultOverride, returnTo, returnLabel }) {
  const { submissionId } = useParams()
  const location = useLocation()
  const promptConsultation = useConsultationInvite()
  const isGuest = useGuestMode()
  const local = resultOverride || location.state?.result || readStoredResult(submissionId)
  const [remote, setRemote] = useState({ id: null, result: null, error: null })
  const [remoteRetry, setRemoteRetry] = useState(0)
  // Mở đường dẫn ở thẻ khác hay máy khác: kết quả vẫn nằm trên tài khoản.
  const needsRemote = !local && !isGuest && Boolean(submissionId) && submissionId !== 'khach'
  const result = local || (remote.id === submissionId ? remote.result : null)
  const guest = location.state?.guest === true || result?.guest === true ||
    (isGuest && submissionId === 'khach')
  const requiresLogin = isGuest && !guest
  const examId = result?.examId || result?.exam_id
  const isHomework = result?.resultMode === 'homework' || location.state?.returnTo?.startsWith('/bai-hoc')
  const embeddedPartLogs = Array.isArray(result?.partTimeLogs) &&
    result.partTimeLogs.every((part) => part && typeof part === 'object' && part.partId)
    ? result.partTimeLogs : null
  const guestSubmissionId = guest ? result?.submissionId : null
  const needsGuestLogs = guest && !embeddedPartLogs && Boolean(examId) && Boolean(guestSubmissionId)
  const [partLogsRetry, setPartLogsRetry] = useState(0)
  const partLogsKey = !isHomework && needsGuestLogs ? `guest:${examId}:${guestSubmissionId}:${partLogsRetry}`
    : !isHomework && !guest && !requiresLogin && submissionId ? `student:${submissionId}:${partLogsRetry}` : ''
  const [partLogsState, setPartLogsState] = useState(null)
  const [answerReveal, setAnswerReveal] = useState(null)
  const [filter, setFilter] = useState('all')
  const currentPartLogs = partLogsState?.key === partLogsKey ? partLogsState : null
  const partTimeLogs = currentPartLogs?.logs || embeddedPartLogs || EMPTY_PART_LOGS
  const partLogsLoading = Boolean(partLogsKey && !currentPartLogs)
  const partLogsError = currentPartLogs?.error || ''
  const orderedPartLogs = useMemo(() => {
    const indexes = partTimeLogs.map((part) => part.displayIndex)
    if (!indexes.every(Number.isSafeInteger) || new Set(indexes).size !== indexes.length) return partTimeLogs
    return [...partTimeLogs].sort((first, second) => first.displayIndex - second.displayIndex)
  }, [partTimeLogs])

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [])

  useEffect(() => {
    if (!needsRemote) return undefined
    let active = true
    getSubmissionReview(submissionId)
      .then((review) => { if (active) setRemote({ id: submissionId, result: review, error: null }) })
      .catch((error) => { if (active) setRemote({ id: submissionId, result: null, error }) })
    return () => { active = false }
  }, [needsRemote, remoteRetry, submissionId])

  useEffect(() => {
    if (!examId || guest || requiresLogin) return

    let active = true
    getExamAnswersRevealed(examId)
      .then((revealed) => {
        if (active) setAnswerReveal({ examId, revealed, error: '' })
      })
      .catch(() => {
        if (active) setAnswerReveal({ examId, revealed: false, error: 'Không thể xác minh trạng thái công bố đáp án.' })
      })

    return () => {
      active = false
    }
  }, [examId, guest, requiresLogin])

  useEffect(() => {
    if (!partLogsKey) return
    let active = true
    const request = guest
      ? getGuestExamPartLogs(examId, guestSubmissionId)
      : getSubmissionPartLogs(submissionId)
    request
      .then((logs) => { if (active) setPartLogsState({ key: partLogsKey, logs, error: '' }) })
      .catch((requestError) => {
        if (active) setPartLogsState({ key: partLogsKey, logs: null, error: getApiErrorMessage(requestError, 'Không thể tải thời gian làm bài.') })
      })
    return () => { active = false }
  }, [examId, guest, guestSubmissionId, partLogsKey, submissionId])

  const currentAnswerReveal = answerReveal?.examId === examId ? answerReveal : null
  const answersRevealed = guest || currentAnswerReveal?.revealed === true
  const answerParts = useMemo(() => groupQuestionsByPart(result, orderedPartLogs), [result, orderedPartLogs])
  const answerPartNames = new Map(answerParts.map((part) => [String(part.key), part.name]))
  const logPartNumbers = new Map(orderedPartLogs.map((part, index) => [String(part.partId), index + 1]))
  const hasCompleteLogOrder = answerParts.every((group) => logPartNumbers.has(String(group.key)))
  const answerPartIndexes = answerParts.map((group) =>
    result?.parts?.find((part) => String(part.partId) === String(group.key))?.displayIndex,
  )
  const hasAnswerPartOrder = hasCompleteLogOrder ||
    (answerPartIndexes.every(Number.isSafeInteger) && new Set(answerPartIndexes).size === answerPartIndexes.length)
  const resultParts = result?.parts || []
  const resultPartIndexes = resultParts.map((part) => part.displayIndex)
  const resultPartNumbers = resultPartIndexes.every(Number.isSafeInteger) && new Set(resultPartIndexes).size === resultPartIndexes.length
    ? new Map([...resultParts].sort((first, second) => first.displayIndex - second.displayIndex)
      .map((part, index) => [String(part.partId), index + 1]))
    : new Map()
  const waitForAnswerOrder = answerParts.length > 1 && partLogsLoading && !hasAnswerPartOrder
  const isMock = result?.resultMode === 'mock' || String(result?.mode || '').toUpperCase() === 'MOCK'
  const backTo = returnTo || location.state?.returnTo || (isHomework ? '/bai-hoc' : isMock ? '/thi-thu' : '/luyen-de')
  const backLabel = returnLabel || (isHomework || location.state?.returnTo ? 'Quay lại bài học' : isMock ? 'Về danh sách thi thử' : 'Về danh sách luyện đề')

  if (requiresLogin) {
    return <Navigate replace to="/dang-nhap" state={{ from: { pathname: location.pathname, search: location.search } }} />
  }

  if (!result && needsRemote && remote.id !== submissionId) return <PageLoading />
  if (!result && needsRemote && remote.error?.response?.status !== 404) {
    return (
      <div className="shell py-10">
        <StateNote
          action={<Button onClick={() => { setRemote({ id: null, result: null, error: null }); setRemoteRetry(remoteRetry + 1) }} variant="navy">Thử lại</Button>}
          title="Chưa mở được kết quả"
        >
          {getApiErrorMessage(remote.error, 'Máy chủ đang bận. Kết quả của em vẫn còn, thử lại sau ít phút nhé.')}
        </StateNote>
      </div>
    )
  }
  if (!result) {
    return (
      <div className="shell py-10">
        <StateNote action={<Button to={backTo} variant="navy">{backLabel}</Button>} title="Không tìm thấy kết quả">
          Kết quả này không còn lưu trên máy. Đã có tài khoản thì em đăng nhập rồi mở lại nhé.
        </StateNote>
      </div>
    )
  }

  const examTitle = result.examTitle || (isHomework ? 'Bài tập' : isMock ? 'Bài thi thử' : 'Bài luyện đề')
  const questions = answerParts.flatMap((part) => part.questions)
  const missed = questions.filter((question) => question.isCorrect !== true)
  const dots = questions
    .map((question, index) => ({
      id: `cau-${question.questionId ?? index}`,
      number: question.displayNumber ?? question.orderIndex ?? index + 1,
      status: answersRevealed ? getQuestionStatus(question) : question.selectedOpt ? 'done' : 'blank',
    }))
    .sort((first, second) => first.number - second.number)
  const numberedParts = answerParts.map((part, index) => ({
    ...part,
    title: isHomework
      ? part.name
      : part.key === 'ungrouped' ? '' : formatPartName(
        part.name,
        (hasCompleteLogOrder ? logPartNumbers.get(String(part.key)) : resultPartNumbers.get(String(part.key))) ?? index + 1,
      ),
  }))
  const shownParts = answersRevealed && filter === 'missed'
    ? numberedParts
      .map((part) => ({ ...part, questions: part.questions.filter((question) => question.isCorrect !== true) }))
      .filter((part) => part.questions.length)
    : numberedParts
  const totalIncorrect = result.totalIncorrect ?? missed.length

  function openQuestion(dot) {
    setFilter('all')
    window.setTimeout(() => scrollToElement(dot.id, { smooth: true }), 30)
  }

  return (
    <div className="shell pb-16 lg:pb-24">
      <ResultOverview
        backLabel={backLabel}
        backTo={backTo}
        blank={questions.filter((question) => !question.selectedOpt).length}
        correct={result.totalCorrect}
        dots={waitForAnswerOrder ? [] : dots}
        incorrect={totalIncorrect}
        onSelect={openQuestion}
        score={result.score}
        subtitle={
          <>
            {examTitle}{' '}
            <span className="whitespace-nowrap">
              Nộp lúc <time dateTime={result.submittedAt}>{resultOverride ? formatPracticeSubmissionDate(result.submittedAt) : formatDate(result.submittedAt)}</time>
            </span>
          </>
        }
        title={isHomework ? 'Kết quả bài tập' : isMock ? 'Kết quả thi thử' : 'Kết quả luyện đề'}
        total={result.totalQuestions}
      >
        {!isHomework && !isMock && examId && <Button to={`/luyen-de/${encodeURIComponent(examId)}`}>Làm lại đề này</Button>}
        {!isHomework && Number.isFinite(Number(result.score ?? NaN)) && (
          <ShareResult examTitle={examTitle} path={isMock ? '/thi-thu' : '/luyen-de'} score={result.score} />
        )}
      </ResultOverview>

      {location.state?.submissionWarnings?.map((warning) => <Note key={warning}>{warning}</Note>)}

      {guest && result.answerUrl && (
        <p className="mt-6">
          <Button href={result.answerUrl} rel="noreferrer" target="_blank" variant="white">Xem file đáp án chi tiết <Icon name="external" /></Button>
        </p>
      )}
      {guest && result.answerUrlError && <Note>{result.answerUrlError}</Note>}

      {!isHomework && questions.length > 0 && !waitForAnswerOrder && (
        <ExamPack
          answersRevealed={answersRevealed}
          attemptId={guest ? result.submissionId : submissionId ?? result.submissionId}
          mode={isMock ? 'MOCK' : 'PRACTICE'}
          parts={answerParts}
          result={result}
        />
      )}

      {guest && !isHomework && <CourseInvite missed={totalIncorrect} total={result.totalQuestions ?? questions.length} />}

      {!isHomework && (
        <section className="mt-12">
          <h2 className="display-3">Từng phần của bài</h2>
          <p className="mt-2 max-w-2xl leading-relaxed text-ice-muted">
            Vạch vàng là thời gian gợi ý. Lúc em rời trang hay để máy nghỉ thì không tính.
          </p>
          {partLogsLoading && <p className="mt-4 text-ice-muted" role="status">Đang tải thời gian làm bài...</p>}
          {partLogsError && (
            <p className="mt-4 rounded-2xl bg-ice-wrong-soft px-5 py-4 font-medium text-ice-wrong" role="alert">
              {partLogsError}{' '}
              <button className="font-bold underline underline-offset-4" onClick={() => setPartLogsRetry((value) => value + 1)} type="button">Thử lại</button>
            </p>
          )}
          {!partLogsLoading && !partLogsError && partTimeLogs.length === 0 && (
            <p className="mt-4 text-ice-muted">Chưa có dữ liệu thời gian cho bài làm này.</p>
          )}
          {orderedPartLogs.length > 0 && (
            <div className="panel mt-5 px-5 py-1 sm:px-8">
              {orderedPartLogs.map((part, index) => (
                <PartSummary
                  displayNumber={index + 1}
                  key={part.partId}
                  name={answerPartNames.get(String(part.partId)) || part.partName}
                  answered={countAnswered(answerParts, part.partId)}
                  part={part}
                  questions={answersRevealed ? answerParts.find((group) => String(group.key) === String(part.partId))?.questions : undefined}
                />
              ))}
            </div>
          )}
        </section>
      )}

      <section className="mt-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="display-3">{answersRevealed ? 'Đáp án chi tiết' : 'Bài làm của em'}</h2>
          {answersRevealed && missed.length > 0 && missed.length < questions.length && (
            <div aria-label="Lọc câu hỏi" className="grid grid-cols-2 gap-1 rounded-xl bg-ice-sky p-1" role="group">
              {[['all', `Tất cả (${questions.length})`], ['missed', `Chưa đúng (${missed.length})`]].map(([value, label]) => (
                <button
                  aria-pressed={filter === value}
                  className={`min-h-11 rounded-lg px-4 font-bold ${filter === value ? 'bg-white text-ice-navy shadow-sm' : 'text-ice-muted'}`}
                  key={value}
                  onClick={() => setFilter(value)}
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        {!guest && !currentAnswerReveal && examId && (
          <p className="mt-3 text-ice-muted" role="status">Đang kiểm tra trạng thái công bố đáp án...</p>
        )}
        {currentAnswerReveal && !answersRevealed && (
          <Note>{currentAnswerReveal.error || 'Đề này chưa công bố đáp án. Khi thầy cô mở đáp án, câu đúng sai và lời giải sẽ hiện ở đây.'}</Note>
        )}
        {!examId && !answersRevealed && <Note>Không xác định được đề thi nên đáp án được ẩn.</Note>}
        {answerParts.length > 1 && !partLogsLoading && !hasAnswerPartOrder && (
          <Note>Không thể xác minh đầy đủ thứ tự các phần của lượt làm này.</Note>
        )}
        {waitForAnswerOrder && <p className="mt-3 text-ice-muted" role="status">Đang xác định thứ tự các phần của lượt làm...</p>}
        {answerParts.length === 0 && <p className="mt-3 text-ice-muted">Chưa có chi tiết câu trả lời.</p>}
        {!waitForAnswerOrder && shownParts.map((part) => (
          <section className="panel mt-6 p-5 sm:p-8" key={part.key}>
            {part.title && <h3 className="mb-4 text-xl font-bold">{part.title}</h3>}
            <div className={part.passageText ? 'grid gap-x-10 gap-y-2 *:min-w-0 lg:grid-cols-2' : 'max-w-3xl'}>
              {part.passageText && <PassageReview text={part.passageText} translation={part.translate} />}
              <div>
                {part.questions.map((question) => (
                  <QuestionReview id={`cau-${question.questionId}`} key={question.questionId} question={question} showAnswer={answersRevealed}>
                    {!location.state?.hideVideos && !isHomework && (
                      <RelatedLessons guest={guest} onLockedClick={promptConsultation} question={question} />
                    )}
                  </QuestionReview>
                ))}
              </div>
            </div>
          </section>
        ))}
      </section>
    </div>
  )
}

/** Bài giảng ôn lại đúng phần kiến thức của câu hỏi, nếu thầy cô có gắn. */
function RelatedLessons({ question, guest, onLockedClick }) {
  const single = question.relatedVideo || question.related_video
  const several = question.relatedVideos || question.related_videos
  const videos = several?.length ? several : single ? [single] : []
  if (!videos.length) return null

  const links = videos.map((video, index) => {
    const id = video?.videoId ?? video?.video_id ?? video?.id
    const title = video?.videoTitle || video?.video_title || video?.title
    const hasId = id != null && String(id).trim() !== ''
    const label = `Xem lại bài${title ? `: ${title}` : ''}`
    if (guest && !(video?.accessible === true && hasId)) {
      return <Button key={hasId ? id : `video-${index}`} onClick={() => onLockedClick?.(title)} size="sm" variant="white">{label}</Button>
    }
    if (!hasId) return <p className="font-medium text-ice-gold-700" key={`video-${index}`}>Chưa mở được bài giảng{title ? ` ${title}` : ''}.</p>
    return <Button key={id} size="sm" state={{ selectedTitle: title }} to={`/bai-hoc?bai=${encodeURIComponent(id)}`} variant="white">{label}</Button>
  })
  return <div className="mt-4 flex flex-wrap items-center gap-3">{links}</div>
}
