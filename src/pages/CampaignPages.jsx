import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { estimateScore, formatScore, getExtraNeeded } from '../campaign/score'
import { decodeSlip } from '../campaign/slip'
import { formatDay, formatSession, getCalendarUrl, isPast } from '../campaign/time'
import { ClassProgress } from '../components/campaign/ClassInvite'
import { ReserveForm, SeatSteps } from '../components/campaign/ReserveForm'
import { QuizLoading, WeekQuiz } from '../components/campaign/WeekQuiz'
import { Icon } from '../components/Icon'
import { BackLink, Bubble, Button, ErrorNote, PageHeader, PageLoading, StateNote } from '../components/ui'
import { CONTACT, COURSE, EXAM, formatPrice } from '../config/site'
import { track } from '../services/analytics'
import { getApiErrorMessage } from '../services/api'
import { cancelSeat, getClass, getPastRound, getRun, getSeat, getSeatId, isWeekly, saveMySchool, saveSeatId, useCampaign } from '../services/campaign'
import { useSite } from '../services/site'

function useLoad(load, key) {
  const [state, setState] = useState({ key: null, data: null, error: null })
  const [attempt, setAttempt] = useState(0)
  const current = `${key}:${attempt}`
  useEffect(() => {
    if (!key) return undefined
    let active = true
    load(key)
      .then((data) => { if (active) setState({ key: current, data, error: null }) })
      .catch((error) => { if (active) setState({ key: current, data: null, error }) })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current])
  const fresh = state.key === current
  return { data: fresh ? state.data : null, error: fresh ? state.error : null, loading: !fresh, retry: () => setAttempt((value) => value + 1) }
}

/* ── Vé giữ chỗ ── */

const isUuid = (value) => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)

function Ticket({ seat, fresh, onCancelled }) {
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const over = seat.sessionAt && isPast(seat.sessionAt, Date.now() - 2 * 3600000)
  const calendar = seat.sessionAt && getCalendarUrl({
    title: 'ICE English: thầy chữa đề online',
    details: `Mở vé để vào lớp: ${window.location.origin}/ve#${seat.id}`,
    startsAt: seat.sessionAt,
  })

  async function cancel() {
    try {
      await cancelSeat(seat.id)
      onCancelled()
    } catch (failure) {
      setError(getApiErrorMessage(failure, 'Chưa xóa được, em thử lại nhé.'))
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="display-3">{fresh ? `${seat.name} ơi, em có chỗ rồi!` : `Vé của ${seat.name}`}</h1>
      <p className="mt-2 leading-relaxed">{fresh ? 'ICE sẽ nhắn Zalo cho em. Lưu trang này lại để quay về làm đề và vào lớp.' : 'Mọi thứ em cần cho buổi thi thử cuối tuần nằm ở đây.'}</p>
      <div className="mt-6 grid gap-5">
        <section aria-labelledby="ticket-exam" className="sheet px-5 py-6 sm:p-8">
          <h2 className="flex items-center gap-3 text-xl font-extrabold" id="ticket-exam"><Bubble on={seat.examTotal ? 'right' : 'gold'} size="2.2rem">{seat.examTotal ? <Icon name="check" size="1.1rem" strokeWidth={3} /> : 1}</Bubble> Thi trọn đề</h2>
          {seat.examTotal ? (
            <p className="mt-3 text-lg">Em đã nộp: đúng <strong className="text-ice-navy">{seat.examCorrect}/{seat.examTotal}</strong> câu. Tới buổi chữa, thầy chữa những câu nhiều bạn sai nhất.</p>
          ) : seat.examId ? (
            <>
              <p className="mt-3 leading-relaxed">{seat.examTitle}{seat.examMinutes ? `, ${seat.examMinutes} phút, có tính giờ` : ''}. Chọn lúc rảnh và làm một mạch như thi thật{seat.examClosesAt && !isPast(seat.examClosesAt) ? `. Nộp trước ${formatSession(seat.examClosesAt)} để thầy kịp xem` : ''}.</p>
              <Button className="mt-5" size="lg" to={`/luyen-de/${encodeURIComponent(seat.examId)}`}>{seat.examStarted ? 'Làm tiếp' : 'Vào thi'}</Button>
            </>
          ) : (
            <>
              <p className="mt-3 leading-relaxed">Trong lúc chờ đề của tuần, em làm một đề miễn phí trước để có câu hỏi thầy.</p>
              <Button className="mt-5" to="/thi-thu">Chọn đề thi thử</Button>
            </>
          )}
        </section>
        <section aria-labelledby="ticket-session" className="sheet px-5 py-6 sm:p-8">
          <h2 className="flex items-center gap-3 text-xl font-extrabold" id="ticket-session"><Bubble on="gold" size="2.2rem">2</Bubble> Buổi chữa online</h2>
          {seat.sessionAt ? <p className="mt-3 text-2xl font-extrabold text-ice-navy">{formatSession(seat.sessionAt)}</p> : <p className="mt-3 text-lg">ICE sẽ nhắn giờ học qua Zalo cho em.</p>}
          {over ? <p className="mt-2 leading-relaxed">Buổi này đã xong. Em muốn dự buổi tuần này thì xóa vé cũ rồi giữ chỗ mới nhé.</p> : (
            <div className="mt-5 flex flex-wrap gap-3">
              {seat.sessionUrl && <Button href={seat.sessionUrl} rel="noreferrer" target="_blank"><Icon name="play" /> Vào lớp</Button>}
              {calendar && <Button href={calendar} rel="noreferrer" target="_blank" variant="white"><Icon name="calendar" /> Thêm vào lịch</Button>}
            </div>
          )}
          {!seat.sessionUrl && !over && <p className="mt-3 text-ice-muted">Đường vào lớp hiện ở đây trước giờ học. Em quay lại trang này là thấy.</p>}
        </section>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-ice-muted">
        {confirming ? (
          <>
            <p>Xóa tên và số Zalo của em khỏi ICE, vé này không dùng được nữa.</p>
            <Button onClick={cancel} size="sm" variant="navy">Xóa vé</Button>
            <Button onClick={() => setConfirming(false)} size="sm" variant="white">Giữ lại</Button>
          </>
        ) : <button className="link min-h-11" onClick={() => setConfirming(true)} type="button">Hủy chỗ và xóa thông tin của em</button>}
        {error && <p className="font-semibold text-ice-wrong" role="alert">{error}</p>}
      </div>
    </div>
  )
}

export function SeatPage() {
  const { hash, state } = useLocation()
  const navigate = useNavigate()
  const linked = hash.slice(1)
  const id = isUuid(linked) ? linked : getSeatId()
  const { data, error, loading, retry } = useLoad(getSeat, id)
  const missing = error?.response?.status === 404

  useEffect(() => { track('seat_viewed') }, [])
  useEffect(() => {
    if (data && data.id !== getSeatId()) saveSeatId(data.id)
    if (missing && id === getSeatId()) saveSeatId(null)
  }, [data, missing, id])

  if (id && loading) return <PageLoading />
  return (
    <div className="shell pb-16 pt-7 sm:pt-10">
      {data ? <Ticket fresh={Boolean(state?.fresh)} onCancelled={() => navigate('/giu-cho', { replace: true })} seat={data} />
        : error && !missing ? <ErrorNote message={getApiErrorMessage(error, 'Máy chủ đang bận.')} onRetry={retry} title="Chưa mở được vé" />
          : <StateNote action={<Button to="/giu-cho">Giữ chỗ miễn phí</Button>} title="Em chưa có vé nào trên máy này">Mở lại đường dẫn ICE nhắn qua Zalo, hoặc giữ một chỗ mới.</StateNote>}
    </div>
  )
}

export function ReservePage() {
  const { nextSessionAt } = useCampaign()
  return (
    <div className="shell pb-16 pt-7 sm:pt-12">
      <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-2 lg:gap-16">
        <div>
          <h1 className="display-2">Thi thử cuối tuần, có thầy chữa</h1>
          <p className="lead mb-7 mt-4">Miễn phí. Em thi trọn một đề có tính giờ, rồi gặp thầy ICE online để chữa đúng chỗ mình sai.</p>
          <SeatSteps sessionAt={nextSessionAt} />
        </div>
        <div className="panel self-start p-5 sm:p-7"><h2 className="text-2xl font-extrabold">Giữ chỗ của em</h2><ReserveForm compact={false} /></div>
      </div>
    </div>
  )
}

/* ── Link lớp ── */

export function ClassPage() {
  const { code } = useParams()
  const campaign = useCampaign()
  const { data: room, error, retry } = useLoad(getClass, code)

  useEffect(() => { track('class_visited') }, [])
  useEffect(() => { if (room) saveMySchool({ school: room.school, classCode: room.code }) }, [room])

  if (error?.response?.status === 404) {
    return <div className="shell py-10"><StateNote action={<Button to="/">Làm bài tuần này</Button>} title="Không tìm thấy lớp này">Có thể link bị gõ thiếu. Em vẫn làm bài được như bình thường.</StateNote></div>
  }
  const ready = campaign.status === 'ready' && (room || error)
  return (
    <div className="shell pb-16 pt-6 sm:pt-10">
      <div className="mx-auto max-w-2xl">
        {room ? (
          <header>
            <h1 className="display-3">Lớp {room.name}, {room.school}</h1>
            <p className="mb-4 mt-2 text-lg leading-snug">Giả sử mai thi, em được mấy điểm? Làm thử {campaign.round?.questions.length ?? 10} câu, không cần đăng nhập.</p>
            <ClassProgress room={room} />
          </header>
        ) : error ? <ErrorNote message={getApiErrorMessage(error)} onRetry={retry} title="Chưa tải được lớp" /> : <div className="skeleton h-28" />}
        <div className="mt-6">{ready ? <WeekQuiz key={campaign.round.week} round={campaign.round} schools={campaign.schools} /> : <QuizLoading />}</div>
      </div>
    </div>
  )
}

/* ── Các tuần đã qua ── */

export function WeeksPage() {
  const { round, past, nextOpensOn, status } = useCampaign()
  const weeks = [...(isWeekly(round) ? [{ ...round, questionCount: round.questions.length }] : []), ...past]
  return (
    <div className="shell pb-16">
      <PageHeader description="Mỗi thứ Hai một tình huống, một bài ngắn, một con số. Bài cũ vẫn mở để em làm bù." title="Giả sử mai thi" />
      {status === 'loading' ? <PageLoading /> : weeks.length ? (
        <ul className="grid gap-3">
          {weeks.map((item) => {
            const run = getRun({ week: item.week, questions: { length: item.questionCount } })
            const done = run?.step === 'score'
            const isCurrent = item.week === round?.week
            return (
              <li key={item.week}>
                <Link className="panel flex min-h-20 items-center gap-4 p-4 hover:bg-ice-gold-50 sm:px-6" to={`/gia-su/${item.week}`}>
                  <Bubble on={done ? 'right' : isCurrent ? 'gold' : undefined} size="2.8rem">{done ? <Icon name="check" strokeWidth={3} /> : item.week}</Bubble>
                  <span className="min-w-0 flex-1"><span className="block text-lg font-bold leading-snug text-ice-navy">{item.title}</span><span className="text-ice-muted">{isCurrent ? 'Tuần này' : formatDay(item.opensOn)} · {item.topic || `${item.questionCount} câu`}{done && ` · ${describeRun(run, item)}`}</span></span>
                  <Icon className="text-ice-muted" name="chevronRight" />
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <StateNote action={<Button to="/">Làm thử 5 câu</Button>} title="Bài đầu tiên sắp mở">{nextOpensOn ? `Hẹn em ${formatDay(nextOpensOn)}.` : 'Trong lúc chờ, em thử 5 câu có sẵn trên trang chủ.'}</StateNote>
      )}
      {weeks.length > 0 && nextOpensOn && <p className="mt-5 text-ice-muted">Bài kế tiếp mở {formatDay(nextOpensOn)}.</p>}
    </div>
  )
}

/** Trang danh sách không tải đáp án các tuần cũ nên chỉ nhắc số câu đã làm. */
const describeRun = (run) => `đã làm ${run.answers.filter(Boolean).length} câu`

export function PastWeekPage() {
  const { week } = useParams()
  const { schools } = useCampaign()
  const { data: round, error, loading, retry } = useLoad(getPastRound, week)
  return (
    <div className="shell pb-16 pt-5">
      <div className="mx-auto max-w-2xl">
        <BackLink to="/gia-su">Các tuần khác</BackLink>
        {loading ? <PageLoading /> : error ? (
          <ErrorNote message={getApiErrorMessage(error, 'Bài này chưa mở.')} onRetry={retry} />
        ) : (
          <>
            <h1 className="display-3 mt-2">{round.title}</h1>
            <p className="mb-5 mt-1 text-ice-muted">Tuần {round.week} · {round.questions.length} câu · {round.minutes} phút</p>
            {round.questions.length ? <WeekQuiz round={round} schools={schools} /> : <StateNote action={<Button to="/">Về trang chủ</Button>} title="Tuần này không có bài làm" />}
          </>
        )}
      </div>
    </div>
  )
}

/* ── Phiếu cho ba mẹ ── */

const CONTACT_TEXT = 'Chào ICE, tôi vừa xem phiếu Điểm giả sử của con và muốn hỏi thêm về lớp.'

function Slip({ slip }) {
  const { info } = useSite()
  const estimate = estimateScore(slip.correct, slip.answered)
  const extra = slip.target ? getExtraNeeded(estimate.score, slip.target) : 0
  const child = slip.name || 'Con'
  const [copied, setCopied] = useState('')
  const zalo = info.zalo && (/^https:/.test(info.zalo) ? info.zalo : `https://zalo.me/${info.zalo}`)

  return (
    <article className="mx-auto max-w-2xl">
      <header>
        <h1 className="display-3">Phiếu Điểm giả sử môn Tiếng Anh</h1>
        <p className="mt-2 text-lg">{[slip.name && `Bạn ${slip.name}`, slip.school && `trường ${slip.school}`].filter(Boolean).join(', ') || 'Bài làm trên website ICE English'}</p>
        <p className="text-ice-muted">{slip.source && `${slip.source}, `}{slip.answered} câu, làm ngày {new Date(slip.at).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</p>
      </header>
      <section aria-label="Điểm" className="sheet mt-6 grid gap-6 px-5 py-6 sm:grid-cols-2 sm:p-8">
        <div>
          <p className="font-semibold">{estimate.exact ? 'Điểm đề này' : 'Nếu thi hôm nay, ước lượng'}</p>
          <p className="mt-1 text-5xl font-extrabold tracking-tight text-ice-navy">{estimate.atLeast ? `từ ${formatScore(estimate.low)}` : formatScore(estimate.score)}</p>
          <p className="mt-2">{estimate.exact ? '' : estimate.atLeast ? 'Đúng hết bài này, cần đề dài hơn để đo.' : `có thể từ ${formatScore(estimate.low)} tới ${formatScore(estimate.high)}`} Đúng {slip.correct}/{slip.answered} câu.</p>
        </div>
        {slip.target && (
          <div className="sm:border-l-2 sm:border-dashed sm:border-ice-line sm:pl-6">
            <p className="font-semibold">Mục tiêu của con</p>
            <p className="mt-1 text-5xl font-extrabold tracking-tight text-ice-navy">{formatScore(slip.target)}</p>
            {extra > 0 && <p className="mt-2">Cần đúng thêm khoảng {extra} câu trong đề {EXAM.questions} câu.</p>}
          </div>
        )}
      </section>
      {slip.weak.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-extrabold">Những dạng còn sai</h2>
          <ul className="mt-3 grid gap-2.5">{slip.weak.map((item) => <li className="flex items-center justify-between gap-4 rounded-xl bg-white px-4 py-3 font-semibold text-ice-navy shadow-panel" key={item.label}><span>{item.label}</span><span className="shrink-0 tabular-nums">đúng {item.correct}/{item.total}</span></li>)}</ul>
        </section>
      )}
      <section className="mt-8">
        <h2 className="text-xl font-extrabold">ICE giúp {slip.name || 'con'} bằng cách nào</h2>
        <ul className="mt-3 grid gap-3">
          {[`${COURSE.examsPerWeek} đề mỗi tuần, làm và được giảng viên ICE chữa online`, `${COURSE.extraClassesPerWeek} buổi học thêm mỗi tuần để củng cố, giải đáp, mở rộng`, `Học phí ${formatPrice(COURSE.price)}, đóng một lần, học tới ngày thi`].map((text) => (
            <li className="flex gap-3 text-lg leading-snug" key={text}><Bubble on="navy" size="1.7rem"><Icon name="check" size="0.9rem" strokeWidth={3.5} /></Bubble>{text}</li>
          ))}
        </ul>
      </section>
      <section className="on-navy mt-8 rounded-3xl bg-ice-navy p-6 text-white sm:p-8">
        <h2 className="text-2xl font-extrabold text-white">Mời anh chị xem một buổi thầy chữa đề</h2>
        <p className="mt-2 text-lg leading-relaxed text-white/85">Online, 20:00 Chủ nhật, miễn phí. Xem lớp dạy thế nào rồi hẵng quyết định.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          {zalo && <Button href={zalo} onClick={() => navigator.clipboard?.writeText(CONTACT_TEXT).then(() => setCopied('Đã chép sẵn lời nhắn, anh chị dán vào khung chat.')).catch(() => {})} rel="noreferrer" target="_blank">Nhắn hỏi thầy</Button>}
          <Button href={`tel:${CONTACT.phones[0].tel}`} variant={zalo ? 'line' : 'gold'}><Icon name="phone" /> Gọi {CONTACT.phones[0].label}</Button>
          <Button to="/phu-huynh" variant="line">Trang cho phụ huynh</Button>
        </div>
        <p aria-live="polite" className="mt-3 font-semibold empty:hidden">{copied}</p>
      </section>
      <p className="mt-6 text-sm leading-relaxed text-ice-muted">Điểm là ước lượng từ một bài ngắn, không phải cam kết điểm thi. {child === 'Con' ? 'Con' : `Bạn ${child}`} tự gửi phiếu này; nội dung nằm trong đường dẫn và không lưu trên máy chủ của ICE.</p>
    </article>
  )
}

export function SlipPage() {
  const { hash } = useLocation()
  const slip = useMemo(() => decodeSlip(hash.slice(1)), [hash])
  useEffect(() => { track('slip_viewed') }, [])
  return (
    <div className="shell pb-16 pt-7 sm:pt-12">
      {slip ? <Slip slip={slip} /> : <StateNote action={<Button to="/">Làm bài tuần này</Button>} title="Phiếu này không mở được">Đường dẫn có thể bị cắt mất một đoạn khi gửi. Bạn nhờ con gửi lại phiếu nhé.</StateNote>}
    </div>
  )
}
