import { useState } from 'react'
import { Link } from 'react-router-dom'
import { estimateScore, formatDuration, formatScore, getExtraNeeded, getSkill, getStyle, getWeakSkills, gradeAnswers, STYLES, suggestTarget } from '../../campaign/score'
import { track } from '../../services/analytics'
import { askTeacher, getMySchool, getSeatId, isWeekly, OTHER_SCHOOL } from '../../services/campaign'
import { getApiErrorMessage } from '../../services/api'
import { shareLink } from '../../utils/share'
import { Icon } from '../Icon'
import { Bubble, Button } from '../ui'
import { Character } from './Character'
import { ClassInvite } from './ClassInvite'
import { ExamText, Options } from './QuestionCard'
import { ReserveForm } from './ReserveForm'
import { SendParents } from './SendParents'
import { Popup } from './Popup'

const ENROLL = '/ghi-danh'

function Estimate({ correct, answered }) {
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

function SchoolPosition({ receipt }) {
  if (!receipt?.counted || receipt.school === OTHER_SCHOOL) return null
  return (
    <p className="mt-4 flex items-center gap-2.5 rounded-xl bg-ice-sky px-4 py-3 font-semibold text-ice-navy">
      <Icon name="flag" />
      {receipt.position === 1 ? `Em mở hàng cho trường ${receipt.school} tuần này.` : `Em là bạn thứ ${receipt.position} của trường ${receipt.school} có điểm tuần này.`}
    </p>
  )
}

function Review({ round, answers }) {
  return (
    <ol className="mt-4 grid gap-6">
      {round.questions.map((question, index) => {
        const picked = answers[index]
        const right = picked === question.answer
        const passage = question.passage && round.passages?.[question.passage]
        const isNewPassage = passage && question.passage !== round.questions[index - 1]?.passage
        return (
          <li className="border-t border-ice-line pt-5" key={index}>
            <p className="mb-2 flex items-center gap-2 font-bold text-ice-navy">
              <Bubble on={!picked ? undefined : right ? 'right' : 'wrong'} size="1.7rem">{picked && <Icon name={right ? 'check' : 'close'} size="0.9rem" strokeWidth={3.5} />}</Bubble>
              Câu {index + 1} <span className="font-medium text-ice-muted">· {getSkill(question).label}{!picked && ' · chưa làm'}</span>
            </p>
            {isNewPassage && <ExamText className="mb-3 max-h-64 overflow-y-auto rounded-xl bg-ice-mist p-4 leading-relaxed">{passage}</ExamText>}
            <ExamText className="mb-3 text-[1.12rem] font-bold leading-snug">{question.text}</ExamText>
            <Options picked={picked} question={question} revealed />
            <ExamText className="mt-3 !font-sans leading-relaxed !text-ice-text">{question.explanation}</ExamText>
          </li>
        )
      })}
    </ol>
  )
}

function AskTeacher({ week }) {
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
  if (status.done) return <p className="font-semibold text-ice-right" role="status">Đã gửi. Thầy đọc trước buổi chữa Chủ nhật.</p>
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
export function ScoreCard({ round, run, onRestart }) {
  const [popup, setPopup] = useState('')
  const [open, setOpen] = useState(false)
  const [shared, setShared] = useState('')
  const { answers, seconds, receipt } = run
  const { answered, correct, wrong } = gradeAnswers(round.questions, answers)
  const estimate = estimateScore(correct, answered)
  const weak = getWeakSkills(round.questions, answers)
  const style = STYLES[getStyle({ questions: round.questions, answers, seconds, minutes: round.minutes })]
  const styleId = Object.keys(STYLES).find((id) => STYLES[id] === style)
  const target = suggestTarget(estimate.score)
  const extra = getExtraNeeded(estimate.score, target)
  const hasSeat = Boolean(getSeatId())
  const canReserve = isWeekly(round)

  const seatAction = { label: hasSeat ? 'Mở vé của em' : 'Giữ chỗ thi trọn đề', ...(hasSeat ? { to: '/ve' } : { onClick: () => setPopup('seat') }) }
  const actions = {
    EXAM: canReserve ? seatAction : { label: 'Làm đề 40 câu miễn phí', to: '/luyen-de' },
    TEACHER: canReserve ? { ...seatAction, label: hasSeat ? 'Mở vé của em' : 'Giữ chỗ gặp thầy Chủ nhật' } : { label: 'Xem lớp của ICE', to: '/khoa-hoc/ice-masterclass' },
    CLASS: { label: 'Mời cả lớp vào làm', onClick: () => setPopup('class') },
    PARENTS: { label: 'Gửi phiếu cho ba mẹ', onClick: () => setPopup('parents') },
    JOIN: { label: 'Xem lớp Masterclass', to: ENROLL, onClick: () => track('join_tapped') },
  }
  const mainKey = actions[round.mainButton] ? round.mainButton : 'EXAM'
  const { label, ...main } = actions[mainKey]

  async function share() {
    track('score_shared')
    const result = await shareLink({ title: 'Giả sử mai thi, em được mấy điểm?', text: 'Giả sử mai thi, bạn được mấy điểm? Mình vừa thử xong, vào làm coi ai hơn:', url: `${window.location.origin}/gia-su?nguon=ban` })
    setShared(result === 'copied' ? 'Đã chép link, dán gửi bạn nhé.' : result === 'failed' ? 'Máy không cho chép tự động. Em gửi bạn: iceenglish.vn' : '')
  }

  return (
    <div className="grid gap-4 text-ice-text">
      <section aria-labelledby="score-title" className="sheet animate-rise overflow-hidden px-5 py-6 sm:p-8">
        <h2 className="sr-only" id="score-title">Điểm giả sử của em</h2>
        <Estimate answered={answered} correct={correct} />
        <p className="mt-2 text-ice-muted">Đúng {correct}/{answered} câu · {formatDuration(seconds)}{round.source && ` · ${round.source}`}</p>
        <SchoolPosition receipt={receipt} />

        <div className="mt-5 flex items-end gap-4 rounded-2xl bg-ice-gold-100 px-4 pt-4">
          <Character className="h-28 w-auto shrink-0 sm:h-36" eager id={styleId} />
          <div className="self-center pb-4">
            <p className="font-extrabold leading-snug text-ice-navy">{style.title} <span className="block font-semibold">{style.trait}</span></p>
            <p className="mt-1 text-[0.95rem] leading-relaxed">{style.text}</p>
          </div>
        </div>
        <p className="mt-1.5 text-sm text-ice-muted">Kết quả cho vui, dựa vào tốc độ và số câu đúng.</p>

        {weak.length > 0 && <p className="mt-4 text-lg leading-snug"><strong className="text-ice-navy">Hay sai:</strong> {weak.map((item) => `${item.label.toLocaleLowerCase('vi-VN')} (đúng ${item.correct}/${item.total})`).join(', ')}</p>}
        {!estimate.atLeast && extra > 0 && <p className="mt-1 leading-relaxed">Muốn lên {formatScore(target)}, em cần đúng thêm khoảng {extra} câu trong đề 40 câu.</p>}

        <div className="mt-6">
          {round.inviteLine && <p className="mb-3 text-lg font-semibold leading-snug text-ice-navy">{round.inviteLine}</p>}
          <Button className="w-full" size="lg" {...main}>{label}</Button>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {mainKey !== 'CLASS' && canReserve && <Button onClick={() => setPopup('class')} size="sm" variant="white"><Icon name="users" /> Mời cả lớp</Button>}
            {(mainKey === 'CLASS' || !canReserve) && <Button onClick={share} size="sm" variant="white"><Icon name="share" /> Rủ bạn</Button>}
            {mainKey !== 'PARENTS' ? <Button onClick={() => setPopup('parents')} size="sm" variant="white"><Icon name="mail" /> Gửi ba mẹ</Button> : <Button onClick={share} size="sm" variant="white"><Icon name="share" /> Rủ bạn</Button>}
          </div>
          <p aria-live="polite" className="mt-2 font-semibold text-ice-right empty:hidden">{shared}</p>
        </div>
      </section>

      <section className="panel px-5 py-5 sm:p-7">
        {wrong > 0 && <p className="mb-3 leading-relaxed"><strong className="text-ice-navy">{wrong} câu sai đã vào sổ của em.</strong> Mai mở <Link className="link" to="/on-tap">Ôn tập</Link>, ICE hỏi lại đúng mấy câu này.</p>}
        <button aria-expanded={open} className="flex min-h-12 w-full items-center justify-between gap-3 text-left text-lg font-bold text-ice-navy" onClick={() => setOpen(!open)} type="button">
          Xem lời giải từng câu <Icon className={`transition-transform ${open ? 'rotate-180' : ''}`} name="chevronDown" />
        </button>
        {open && <Review answers={answers} round={round} />}
        {canReserve && <div className="mt-4 border-t border-ice-line pt-5"><AskTeacher week={round.week} /></div>}
        {!canReserve && <button className="link mt-2 min-h-11" onClick={onRestart} type="button">Làm lại từ đầu</button>}
      </section>

      {popup === 'class' && <Popup onClose={() => setPopup('')} title="Mời cả lớp"><ClassInvite week={round.week} /></Popup>}
      {popup === 'seat' && <Popup onClose={() => setPopup('')} title="Thi thử cuối tuần, có thầy chữa"><ReserveForm scoreNote={`${estimate.atLeast ? 'từ ' : ''}${formatScore(estimate.atLeast ? estimate.low : estimate.score)} (${correct}/${answered} câu, tuần ${round.week})`} /></Popup>}
      {popup === 'parents' && (
        <Popup onClose={() => setPopup('')} title="Gửi phiếu cho ba mẹ">
          <SendParents slip={{ school: getMySchool().school === OTHER_SCHOOL ? '' : getMySchool().school, source: round.source || round.title || 'Bài của ICE', correct, answered, weak, at: Date.now() }} suggested={target} />
        </Popup>
      )}
    </div>
  )
}
