import { useState } from 'react'
import { Link } from 'react-router-dom'
import { EMPTY_BOARD, getStanding } from '../../campaign/board'
import { estimateScore, formatDuration, formatScore, getExtraNeeded, getSkill, getStyle, getWeakSkills, gradeAnswers, MIN_ANSWERED, STYLES, suggestTarget } from '../../campaign/score'
import { formatSession, isPast } from '../../campaign/time'
import { COURSE, formatPrice } from '../../config/site'
import { track } from '../../services/analytics'
import { askTeacher, getMySchool, getSeatId, isWeekly, OTHER_SCHOOL, saveMySchool } from '../../services/campaign'
import { getApiErrorMessage } from '../../services/api'
import { Icon } from '../Icon'
import { Bubble, Button } from '../ui'
import { Character } from './Character'
import { InviteFriends } from './InviteFriends'
import { ExamText, Options } from './QuestionCard'
import { ReserveForm } from './ReserveForm'
import { SchoolRanks } from './SchoolRanks'
import { SendParents } from './SendParents'
import { Popup } from './Popup'

const ENROLL = '/ghi-danh'
const TAKES_EXAM = [['YES', 'Có'], ['MAYBE', 'Đang tính'], ['NO', 'Không']]

function Estimate({ correct, answered }) {
  if (answered < MIN_ANSWERED) {
    return (
      <>
        <p className="text-lg font-semibold">Tập này em đúng</p>
        <p className="mt-1 text-[clamp(3.4rem,16vw,5rem)] font-extrabold leading-none tracking-tight text-ice-navy">{correct}/{answered} <span className="text-[0.42em]">câu</span></p>
        <p className="mt-2">Vài câu thì chưa đoán được điểm thi. Muốn biết mai thi được mấy điểm, em làm thử đề 40 câu nhé.</p>
      </>
    )
  }
  const { exact, score, low, high, atLeast } = estimateScore(correct, answered)
  if (atLeast) {
    return (
      <>
        <p className="text-lg font-semibold">Nếu mai thi, em được khoảng</p>
        <p className="mt-1 text-[clamp(2.6rem,12vw,4rem)] font-extrabold leading-none tracking-tight text-ice-navy">{formatScore(low)} trở lên</p>
        <p className="mt-2">Em đúng hết rồi. Bài ngắn chưa đo được trần của em, thử đề trọn 40 câu nhé.</p>
      </>
    )
  }
  return (
    <>
      <p className="text-lg font-semibold">{exact ? 'Đề này em được' : 'Nếu mai thi, em được khoảng'}</p>
      <p className="mt-1 text-[clamp(3.4rem,16vw,5rem)] font-extrabold leading-none tracking-tight text-ice-navy">{formatScore(score)} <span className="text-[0.42em]">điểm</span></p>
      {!exact && <p className="mt-2 text-lg"><strong className="text-ice-navy">Ước lượng:</strong> có thể từ {formatScore(low)} tới {formatScore(high)} điểm</p>}
    </>
  )
}

function describeStanding({ school, position, board }) {
  if (school === OTHER_SCHOOL) return `Đã đếm em vào ${board.total} bạn làm tập này.`
  const first = position === 1 ? `Em mở hàng cho trường ${school}!` : `Em là bạn thứ ${position} của trường ${school}.`
  if (board.resting === school) return `${first} Trường em đông nhất tập trước nên đang lên sóng tập này và nghỉ đua.`
  const standing = getStanding(board, school)
  if (!standing) return first
  const place = `Trường em đang ${standing.tied ? 'đồng hạng' : 'hạng'} ${standing.rank}`
  return standing.gap ? `${first} ${place}, thêm ${standing.gap} bạn nữa là bằng ${standing.next}.` : `${first} ${place}.`
}

/** Em vừa được đếm vào đâu, và cả bảng trường của tập. */
function SchoolResult({ round, receipt }) {
  const board = receipt?.board ?? round.board ?? EMPTY_BOARD
  if (!board.total) return null
  return (
    <section aria-labelledby="ranks-title" className="panel px-5 py-5 sm:p-7">
      <h3 className="text-xl font-extrabold" id="ranks-title">Trường nào đông nhất tập này?</h3>
      {round.winner && <p className="mt-1 font-semibold text-ice-navy">Trường được vinh danh: {round.winner}</p>}
      {receipt?.counted && receipt.board && <p className="mt-2 flex items-start gap-2.5 rounded-xl bg-ice-sky px-4 py-3 font-semibold leading-snug text-ice-navy"><Icon className="mt-0.5 shrink-0" name="flag" /> {describeStanding(receipt)}</p>}
      <div className="mt-5"><SchoolRanks board={board} mine={receipt?.school ?? getMySchool().school} /></div>
      <p className="mt-3 text-sm text-ice-muted">Đếm số bạn, không đếm điểm.{!isPast(round.closesAt) && ` Khóa sổ ${formatSession(round.closesAt)}, trường đông nhất lên sóng tập kế tiếp.`}</p>
    </section>
  )
}

/** Nút chính của tập có khi chỉ rủ bạn hay gửi ba mẹ; em vừa biết điểm vẫn cần thấy lối sang học thử và lớp học. */
function TrialInvite({ wrong, hasSeat, onReserve }) {
  return (
    <section aria-labelledby="trial-title" className="rounded-3xl bg-ice-navy px-5 py-6 text-white sm:p-8">
      <h3 className="text-2xl font-extrabold leading-tight text-white" id="trial-title">{wrong > 0 ? 'Biết mình sai rồi. Giờ nghe thầy chữa thử một buổi.' : 'Đúng hết rồi. Giờ thử sức với trọn đề.'}</h3>
      <p className="mt-2 leading-relaxed text-white/85">Miễn phí. Em thi trọn một đề có tính giờ, rồi vào buổi chữa chung online, hỏi thầy ICE được ngay.</p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-5">
        {hasSeat ? <Button to="/ve">Mở vé học thử của em</Button> : <Button onClick={onReserve}>Học thử miễn phí</Button>}
        <Link className="inline-flex min-h-11 items-center justify-center font-semibold text-ice-gold underline-offset-4 hover:underline" to={COURSE.path}>Xem lớp {formatPrice(COURSE.price)}, học tới ngày thi</Link>
      </div>
    </section>
  )
}

/** Hỏi sau khi đã có điểm để không cản đường vào bài. */
function AskExam({ onTell }) {
  const [asked, setAsked] = useState(() => !getMySchool().takesExam)
  const [thanks, setThanks] = useState(false)
  if (!asked) return null
  if (thanks) return <p className="font-semibold text-ice-right" role="status">ICE ghi nhận rồi, cảm ơn em.</p>
  function tell(takesExam) {
    saveMySchool({ takesExam })
    setThanks(true)
    onTell()
  }
  return (
    <div role="group" aria-labelledby="takes-exam-title">
      <p className="font-bold text-ice-navy" id="takes-exam-title">Em có thi tốt nghiệp môn Anh không? <button className="sr-only" onClick={() => setAsked(false)} type="button">Bỏ qua</button></p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {TAKES_EXAM.map(([value, label]) => <button className="min-h-12 rounded-xl border-2 border-ice-line bg-white px-1 text-[0.95rem] font-semibold text-ice-navy hover:border-ice-navy hover:bg-ice-gold-50" key={value} onClick={() => tell(value)} type="button">{label}</button>)}
      </div>
    </div>
  )
}

/** `hideBlank`: em còn làm tiếp được thì không lộ đáp án của câu chưa làm. */
function Review({ round, answers, hideBlank }) {
  const blank = answers.filter((answer) => !answer).length
  return (
    <>
    {hideBlank && blank > 0 && <p className="mt-3 text-ice-muted">{blank} câu em chưa làm chưa hiện đáp án, để em còn làm tiếp.</p>}
    <ol className="mt-4 grid gap-6">
      {round.questions.map((question, index) => {
        const picked = answers[index]
        if (!picked && hideBlank) return null
        const right = picked === question.answer
        const passage = question.passage && round.passages?.[question.passage]
        const isNewPassage = passage && question.passage !== round.questions[index - 1]?.passage
        return (
          <li className="border-t border-ice-line pt-5" key={index}>
            <p className="mb-2 flex items-center gap-2 font-bold text-ice-navy">
              <Bubble on={!picked ? undefined : right ? 'right' : 'wrong'} size="1.7rem">{picked && <Icon name={right ? 'check' : 'close'} size="0.9rem" strokeWidth={3.5} />}</Bubble>
              Câu {index + 1} <span className="font-medium text-ice-muted">· {getSkill(question).label}{!picked && ' · chưa làm'}</span>
            </p>
            {isNewPassage && <ExamText className="mb-3 max-h-64 overflow-y-auto rounded-xl bg-ice-mist p-4 leading-relaxed" scroll>{passage}</ExamText>}
            <ExamText className="mb-3 text-[1.12rem] font-bold leading-snug">{question.text}</ExamText>
            <Options picked={picked} question={question} revealed />
            <ExamText className="mt-3 !font-sans leading-relaxed !text-ice-text">{question.explanation}</ExamText>
          </li>
        )
      })}
    </ol>
    </>
  )
}

function AskTeacher({ week, sessionAt }) {
  const [text, setText] = useState('')
  const [status, setStatus] = useState({ sending: false, done: false, error: '' })
  async function submit(event) {
    event.preventDefault()
    if (!text.trim()) return
    setStatus({ sending: true, done: false, error: '' })
    try {
      await askTeacher(week, text.trim())
      setStatus({ sending: false, done: true, error: '' })
    } catch (error) {
      setStatus({ sending: false, done: false, error: getApiErrorMessage(error, 'Chưa gửi được, em thử lại nhé.') })
    }
  }
  if (status.done) return <p className="font-semibold text-ice-right" role="status">Đã gửi. {sessionAt && !isPast(sessionAt) ? `Thầy đọc trước buổi chữa chung ${formatSession(sessionAt)}.` : 'Thầy ICE sẽ đọc câu hỏi của em.'}</p>
  return (
    <form onSubmit={submit}>
      <label className="font-bold text-ice-navy" htmlFor="ask-teacher">Em muốn thầy chữa kỹ chỗ nào?</label>
      <div className="mt-2 flex gap-2">
        <input autoComplete="off" className="field min-w-0 flex-1" id="ask-teacher" maxLength={200} onChange={(event) => setText(event.target.value)} placeholder="Ví dụ: câu 4 sao không chọn B?" value={text} />
        <Button disabled={status.sending || !text.trim()} type="submit" variant="navy">Gửi</Button>
      </div>
      {status.error && <p className="mt-2 font-semibold text-ice-wrong" role="alert">{status.error}</p>}
    </form>
  )
}

/** Điểm giả sử và một việc nên làm tiếp. Mọi thứ khác nhỏ hơn để em không phải chọn giữa quá nhiều nút. */
export function ScoreCard({ round, run, onRestart, onResume, onTellExam }) {
  const [popup, setPopup] = useState('')
  const [open, setOpen] = useState(false)
  const { answers, seconds, receipt } = run
  const { answered, correct, wrong } = gradeAnswers(round.questions, answers)
  const estimate = estimateScore(correct, answered)
  const weak = getWeakSkills(round.questions, answers)
  const missedReading = round.questions.some((question, index) => answers[index] && answers[index] !== question.answer && /^READING/.test(question.type ?? ''))
  const style = STYLES[getStyle({ questions: round.questions, answers, seconds, minutes: round.minutes })]
  const styleId = Object.keys(STYLES).find((id) => STYLES[id] === style)
  const target = suggestTarget(estimate.score)
  const extra = getExtraNeeded(estimate.score, target)
  const hasSeat = Boolean(getSeatId())
  const canReserve = isWeekly(round)
  const hasScore = answered >= MIN_ANSWERED
  const left = answers.length - answered
  const result = hasScore ? `${estimate.atLeast ? 'từ ' : ''}${formatScore(estimate.atLeast ? estimate.low : estimate.score)} (${correct}/${answered} câu, tập ${round.week})` : `${correct}/${answered} câu, tập ${round.week}`

  const seatAction = { label: hasSeat ? 'Mở vé của em' : 'Giữ chỗ thi trọn đề', ...(hasSeat ? { to: '/ve' } : { onClick: () => setPopup('seat') }) }
  const actions = {
    EXAM: canReserve ? seatAction : { label: 'Làm đề 40 câu miễn phí', to: '/luyen-de' },
    TEACHER: canReserve ? { ...seatAction, label: hasSeat ? 'Mở vé của em' : 'Giữ chỗ buổi chữa chung' } : { label: 'Xem lớp của ICE', to: '/khoa-hoc/ice-masterclass' },
    PARENTS: { label: 'Gửi phiếu cho ba mẹ', onClick: () => setPopup('parents') },
    JOIN: { label: 'Xem lớp Masterclass', to: ENROLL, onClick: () => track('join_tapped') },
  }
  // Phiếu cho ba mẹ cần một điểm ước lượng, bài vài câu thì chưa có.
  const invites = round.mainButton === 'CLASS'
  const mainKey = actions[round.mainButton] && (hasScore || round.mainButton !== 'PARENTS') ? round.mainButton : 'EXAM'
  const { label, ...main } = actions[mainKey]

  return (
    <div className="grid gap-4 text-ice-text">
      <section aria-labelledby="score-title" className="sheet animate-rise overflow-hidden px-5 py-6 sm:p-8">
        <h2 className="sr-only" id="score-title">Điểm giả sử của em</h2>
        <Estimate answered={answered} correct={correct} />
        <p className="mt-2 text-ice-muted">{hasScore && `Đúng ${correct}/${answered} câu · `}{formatDuration(seconds)}{round.source && ` · ${round.source}`}</p>
        {onResume && left > 0 && (
          <div className="mt-4 rounded-2xl border-2 border-dashed border-ice-line px-4 py-3">
            <p className="leading-snug">Em còn {left} câu chưa làm. {answers.length >= 40 ? 'Làm trọn đề thì ra đúng điểm, không phải ước lượng.' : 'Làm thêm thì con số chắc hơn.'}</p>
            <Button className="mt-2.5 w-full" onClick={onResume} variant="navy">Làm tiếp {left} câu <Icon name="arrowRight" /></Button>
          </div>
        )}

        {hasScore && <><div className="mt-5 flex items-end gap-4 rounded-2xl bg-ice-gold-100 px-4 pt-4">
          <Character className="h-28 w-auto shrink-0 sm:h-36" eager id={styleId} />
          <div className="self-center pb-4">
            <p className="font-extrabold leading-snug text-ice-navy">{style.title} <span className="block font-semibold">{style.trait}</span></p>
            <p className="mt-1 text-[0.95rem] leading-relaxed">{style.text}</p>
          </div>
        </div>
        <p className="mt-1.5 text-sm text-ice-muted">Kết quả cho vui, dựa vào tốc độ và số câu đúng.</p></>}

        {hasScore && weak.length > 0 && <p className="mt-4 text-lg leading-snug"><strong className="text-ice-navy">Hay sai:</strong> {weak.map((item) => `${item.label.toLocaleLowerCase('vi-VN')} (đúng ${item.correct}/${item.total})`).join(', ')}</p>}
        {hasScore && !estimate.atLeast && extra > 0 && <p className="mt-1 leading-relaxed">Muốn lên {formatScore(target)}, em cần đúng thêm khoảng {extra} câu trong đề 40 câu.</p>}

        <div className="mt-6">
          {round.inviteLine && <p className="mb-3 text-lg font-semibold leading-snug text-ice-navy">{round.inviteLine}</p>}
          {invites ? <InviteFriends className="w-full" round={round} size="lg" /> : <Button className="w-full" size="lg" {...main}>{label}</Button>}
          <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2">
            {!invites && <InviteFriends round={round} size="sm" variant="white" />}
            {hasScore && mainKey !== 'PARENTS' && <Button onClick={() => setPopup('parents')} size="sm" variant="white"><Icon name="mail" /> Gửi ba mẹ</Button>}
          </div>
        </div>
      </section>

      {(invites || (mainKey !== 'JOIN' && !(canReserve && (mainKey === 'EXAM' || mainKey === 'TEACHER')))) && <TrialInvite hasSeat={hasSeat} onReserve={() => setPopup('seat')} wrong={wrong} />}

      {canReserve && <SchoolResult receipt={receipt} round={round} />}

      <section className="panel px-5 py-5 sm:p-7">
        {wrong > 0 && <p className="mb-3 leading-relaxed"><strong className="text-ice-navy">{wrong} câu sai đã vào sổ của em.</strong> Mai mở <Link className="link" to="/on-tap">Ôn tập</Link>, ICE hỏi lại đúng mấy câu này.{missedReading && <> Câu đọc hiểu thì luyện thêm ở <Link className="link" to="/doc-hieu">Chuyến tàu đọc hiểu</Link>, bài nào cũng chỉ ra bẫy.</>}</p>}
        <button aria-expanded={open} className="flex min-h-12 w-full items-center justify-between gap-3 text-left text-lg font-bold text-ice-navy" onClick={() => setOpen(!open)} type="button">
          Xem lời giải từng câu <Icon className={`transition-transform ${open ? 'rotate-180' : ''}`} name="chevronDown" />
        </button>
        {open && <Review answers={answers} hideBlank={Boolean(onResume)} round={round} />}
        {canReserve && <div className="mt-4 grid gap-6 border-t border-ice-line pt-5"><AskExam onTell={onTellExam} /><AskTeacher sessionAt={round.sessionAt} week={round.week} /></div>}
        {!canReserve && <button className="link mt-2 min-h-11" onClick={onRestart} type="button">Làm lại từ đầu</button>}
      </section>

      {popup === 'seat' && <Popup onClose={() => setPopup('')} title="Thi thử, có thầy chữa chung"><ReserveForm scoreNote={result} /></Popup>}
      {popup === 'parents' && (
        <Popup onClose={() => setPopup('')} title="Gửi phiếu cho ba mẹ">
          <SendParents slip={{ school: getMySchool().school === OTHER_SCHOOL ? '' : getMySchool().school, source: round.source || round.title || 'Bài của ICE', correct, answered, weak, at: Date.now() }} suggested={target} />
        </Popup>
      )}
    </div>
  )
}
