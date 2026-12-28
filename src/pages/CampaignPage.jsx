import { useState } from 'react'
import { Link } from 'react-router-dom'
import { hasPassages, STYLES } from '../campaign/score'
import { formatDay, formatSession, isPast } from '../campaign/time'
import { Character, getCharacter, getCharacterRatio } from '../components/campaign/Character'
import { Popup } from '../components/campaign/Popup'
import { SchoolBoard } from '../components/campaign/SchoolBoard'
import { SchoolInvite } from '../components/campaign/SchoolInvite'
import { WeekScores } from '../components/campaign/WeekScores'
import { QuizLoading, WeekQuiz } from '../components/campaign/WeekQuiz'
import { Icon } from '../components/Icon'
import { Bubble, Button, FoldEdge } from '../components/ui'
import { COURSE } from '../config/site'
import { useMotion } from '../hooks/useMotion'
import { DEFAULT_SCHOOLS, getRun, getWeekScores, isWeekly, useCampaign } from '../services/campaign'

const FRIENDS = DEFAULT_SCHOOLS.map((school) => ({ school, id: getCharacter(school) }))

const RULES = [
  ['Tính số bạn, không tính điểm', 'Trường nào nhiều bạn làm bài nhất thì được vinh danh và lên sóng tập kế tiếp. ICE không hiện tên hay điểm của ai.'],
  ['Mỗi bạn một lượt mỗi tập', 'Giờ khóa sổ ghi ở từng tập. Sau giờ đó bài vẫn mở để làm bù, nhưng không tính vào bảng trường.'],
  ['Trường đang lên sóng nghỉ đua một tập', 'Để trường khác có cơ hội. Tập sau nữa lại đua như thường.'],
  ['Trường nào cũng tham gia được', 'Không thấy trường mình trong năm ô đầu thì bấm “Trường khác” rồi tìm tên. Trường em vẫn lên bảng như thường.'],
]

function animateCampaign({ gsap }) {
  gsap.from('[data-week-line]', {
    scaleX: 0,
    ease: 'none',
    scrollTrigger: { trigger: '[data-week]', start: 'top 80%', end: 'top 30%', scrub: 0.4 },
  })
}

function Opening({ campaign, onInvite }) {
  const { round, nextOpensOn } = campaign
  const weekly = isWeekly(round)
  return (
    <section className="on-navy relative overflow-hidden bg-ice-navy text-white">
      <div aria-hidden="true" className="absolute inset-0 bg-bubbles bg-[length:22rem] opacity-[0.07]" />
      <div className="shell relative grid items-end gap-x-12 gap-y-8 pb-[clamp(3.5rem,8vw,7rem)] pt-7 sm:pt-12 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="lg:pb-10">
          <h1 className="display-1 text-white">Giả sử <span className="block text-ice-gold">mai thi…</span></h1>
          <p className="lead mt-5 max-w-lg text-white/85">Mỗi tập một tình huống, một bài làm, một con số: nếu mai thi thật, em được mấy điểm? Trường nào đông bạn làm nhất thì lên sóng tập kế tiếp.</p>
          <p className="mt-4 min-h-7 text-lg font-semibold text-ice-gold">
            {weekly ? (round.week ? `Tập ${round.week}: ${round.title}` : round.title) : nextOpensOn ? `Bài đầu tiên mở ${formatDay(nextOpensOn)}. Giờ em làm thử được rồi.` : ''}
          </p>
          <div className="mt-6 flex flex-col gap-3.5 sm:flex-row">
            <Button size="lg" to="#bai-tuan">{weekly ? 'Làm bài tập này' : 'Làm thử 5 câu'}</Button>
            {weekly && <Button className="sm:min-h-15 sm:px-7" onClick={onInvite} variant="line"><Icon name="users" /> Rủ trường em</Button>}
          </div>
        </div>
        <div aria-hidden="true" className="flex items-end justify-center">
          {FRIENDS.map(({ id }, index) => (
            <span className="character-hop -mx-[1.2%] min-w-0" key={id} style={{ animationDelay: `${index * 0.35}s`, flex: `${getCharacterRatio(id)} 1 0` }}>
              <Character className="h-auto w-full" eager id={id} />
            </span>
          ))}
        </div>
      </div>
      <FoldEdge className="text-ice-mist" />
    </section>
  )
}

function EpisodePlan({ round, sessionAt }) {
  const closesAt = isWeekly(round) && !isPast(round.closesAt) ? round.closesAt : null
  const steps = [
    ['Mở tập mới', 'Làm bài của tập', 'Mỗi tập có một đề ngắn hoặc trọn đề. Em chọn trường, làm bài rồi biết Điểm giả sử.'],
    [closesAt ? `Trước ${formatSession(closesAt)}` : 'Trước giờ khóa sổ', 'Rủ trường em cùng làm', 'Bảng xếp hạng đếm số bạn của từng trường đã làm tập đó.'],
    ['Tập kế tiếp', 'Trường đông nhất lên sóng', 'Trường đông bạn nhất được vinh danh ở đây và xuất hiện trong video kế tiếp.'],
  ]
  return (
    <section aria-labelledby="week-plan-title" className="bg-white py-14 sm:py-24">
      <div className="shell">
        <h2 className="display-2 max-w-2xl" data-reveal id="week-plan-title">Một tập chơi như thế nào?</h2>
        <div className="relative mt-10" data-week>
          <span aria-hidden="true" className="absolute left-0 right-[26%] top-5.5 h-1.5 rounded-full bg-ice-sky max-lg:hidden" />
          <span aria-hidden="true" className="absolute left-0 right-[26%] top-5.5 h-1.5 origin-left rounded-full bg-ice-gold max-lg:hidden" data-week-line />
          <ol className="relative grid gap-8 lg:grid-cols-3 lg:gap-12">
            {steps.map(([when, title, text], index) => (
              <li className="flex gap-4 lg:block" key={title}>
                <Bubble on="gold" size="3.2rem">{index + 1}</Bubble>
                <div>
                  <p className="font-bold text-ice-blue lg:mt-5">{when}</p>
                  <h3 className="mt-0.5 text-2xl font-extrabold leading-tight">{title}</h3>
                  <p className="mt-2 leading-relaxed">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        {sessionAt && (
          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4 rounded-3xl bg-ice-gold-100 p-5 sm:p-7">
            <p className="min-w-60 flex-1 text-lg leading-snug"><strong className="block text-ice-navy">Buổi chữa chung: {formatSession(sessionAt)}</strong> Thầy ICE chữa online, miễn phí. Giữ chỗ để nhận đường vào lớp.</p>
            <Button to="/giu-cho" variant="navy">Giữ chỗ</Button>
          </div>
        )}
      </div>
    </section>
  )
}

/** Các trường từng đông nhất, tập mới đứng trước. */
function Honours({ campaign }) {
  const { round, past } = campaign
  const winners = [...(isWeekly(round) ? [round] : []), ...past].filter((item) => item.winner)
  if (!winners.length) return null
  return (
    <section aria-labelledby="honours-title" className="py-14 sm:py-24">
      <div className="shell">
        <h2 className="display-2" data-reveal id="honours-title">Trường được vinh danh</h2>
        <p className="lead mt-4 max-w-xl" data-reveal>Trường có nhiều bạn làm bài nhất của từng tập.</p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {winners.map((item) => (
            <li className="panel flex items-center gap-4 p-4 sm:p-5" key={item.week}>
              <span aria-hidden="true" className="grid h-20 w-16 shrink-0 place-items-center">{getCharacter(item.winner) ? <Character className="h-20 w-auto max-w-none" id={getCharacter(item.winner)} /> : <Icon className="text-ice-gold-600" name="cap" size="2.6rem" />}</span>
              <p className="min-w-0"><span className="text-ice-muted">Tập {item.week}</span><strong className="block text-xl font-extrabold leading-tight text-ice-navy">{item.winner}</strong></p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Rules() {
  return (
    <section aria-labelledby="rules-title" className="py-14 sm:py-24">
      <div className="shell grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
        <h2 className="display-2" data-reveal id="rules-title">Luật chơi, bốn dòng</h2>
        <ul className="grid gap-x-10 gap-y-7 sm:grid-cols-2" data-reveal="0.1">
          {RULES.map(([title, text]) => (
            <li key={title}><h3 className="text-xl font-extrabold leading-snug">{title}</h3><p className="mt-1.5 leading-relaxed">{text}</p></li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Friends() {
  return (
    <section aria-labelledby="friends-title" className="bg-white py-14 sm:py-24">
      <div className="shell">
        <h2 className="display-2" data-reveal id="friends-title">Năm bạn trong video</h2>
        <p className="lead mt-4 max-w-xl" data-reveal>Làm xong bài, em sẽ biết mình làm bài giống bạn nào.</p>
        <ul className="-mx-5 mt-8 flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5 pb-3 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-6 lg:overflow-visible lg:px-0">
          {FRIENDS.map(({ id, school }) => (
            <li className="flex w-44 shrink-0 snap-start flex-col rounded-3xl bg-ice-mist px-4 pb-5 pt-6 text-center lg:w-auto" key={id}>
              <Character className="mx-auto h-44 w-auto" id={id} />
              <h3 className="mt-4 text-xl font-extrabold">{STYLES[id].name}</h3>
              <p className="font-semibold text-ice-navy">{STYLES[id].trait}</p>
              <p className="mt-1 text-[0.95rem] text-ice-muted">{school}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm leading-relaxed text-ice-muted">Nhân vật và tình huống là giả định, không đại diện cho nhà trường.</p>
      </div>
    </section>
  )
}

/** Danh sách không tải đáp án các tập cũ nên chỉ nhắc số câu đã làm. */
function Weeks({ campaign }) {
  const { round, past, nextOpensOn } = campaign
  const weeks = [...(isWeekly(round) ? [{ ...round, questionCount: round.questions.length }] : []), ...past]
  if (!weeks.length) return null
  return (
    <section aria-labelledby="weeks-title" className="py-14 sm:py-24">
      <div className="shell">
        <h2 className="display-2" data-reveal id="weeks-title">Tất cả các tập</h2>
        <ul className="mt-8 grid gap-3">
          {weeks.map((item) => {
            const run = getRun({ week: item.week, questions: { length: item.questionCount } })
            const done = run?.step === 'score'
            const isCurrent = item.week === round?.week
            return (
              <li key={item.week}>
                <Link className="panel flex min-h-20 items-center gap-4 p-4 transition-transform hover:-translate-y-0.5 hover:bg-ice-gold-50 sm:px-6" to={`/gia-su/${item.week}`}>
                  <Bubble on={done ? 'right' : isCurrent ? 'gold' : undefined} size="2.8rem">{done ? <Icon name="check" strokeWidth={3} /> : item.week}</Bubble>
                  <span className="min-w-0 flex-1"><span className="block text-lg font-bold leading-snug text-ice-navy">{item.title}</span><span className="text-ice-muted">{isCurrent ? 'Đang mở' : formatDay(item.opensOn)} · {item.topic || `${item.questionCount} câu`}{done && ` · đã làm ${run.answers.filter(Boolean).length} câu`}</span></span>
                  <Icon className="text-ice-muted" name="chevronRight" />
                </Link>
              </li>
            )
          })}
        </ul>
        {nextOpensOn && <p className="mt-5 text-ice-muted">Bài kế tiếp mở {formatDay(nextOpensOn)}.</p>}
      </div>
    </section>
  )
}

/** Trang riêng của chiến dịch. Trang chủ chỉ giữ bài của tập mới nhất, còn luật chơi, bảng trường đầy đủ và các tập cũ ở đây. */
export function CampaignPage() {
  const campaign = useCampaign()
  const pageRef = useMotion(animateCampaign)
  const [inviting, setInviting] = useState(false)
  const { round, status } = campaign
  const weekly = isWeekly(round)
  const scores = getWeekScores([...campaign.past.map((item) => item.week), ...(weekly ? [round.week] : [])])
  return (
    <div className="overflow-x-clip" ref={pageRef}>
      <Opening campaign={campaign} onInvite={() => setInviting(true)} />
      <section aria-label={weekly ? 'Bài của tập này' : 'Bài làm thử'} className="scroll-mt-4 pb-14 pt-4 sm:pb-24" id="bai-tuan">
        <div className="shell"><div className={`mx-auto ${hasPassages(round) ? 'max-w-6xl' : 'max-w-2xl'}`}>{status === 'ready' ? <WeekQuiz key={round.week} round={round} /> : <QuizLoading />}</div></div>
      </section>
      {weekly && <SchoolBoard campaign={campaign} />}
      <WeekScores scores={scores} />
      <EpisodePlan round={round} sessionAt={campaign.nextSessionAt} />
      <Honours campaign={campaign} />
      <Rules />
      <Friends />
      <Weeks campaign={campaign} />
      <section aria-labelledby="join-title" className="on-navy relative overflow-hidden bg-ice-navy py-14 text-white sm:py-20">
        <div aria-hidden="true" className="absolute inset-0 bg-bubbles bg-[length:22rem] opacity-[0.07]" />
        <div className="shell relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between" data-reveal>
          <div>
            <h2 className="display-2 text-white" id="join-title">Muốn được thầy chữa đều mỗi tuần?</h2>
            <p className="lead mt-3 max-w-xl text-white/85">{COURSE.name}: {COURSE.examsPerWeek} đề được chữa và {COURSE.extraClassesPerWeek} buổi extra class mỗi tuần, học tới ngày thi.</p>
          </div>
          <Button className="shrink-0" size="lg" to={COURSE.path}>Xem lớp học</Button>
        </div>
      </section>
      {inviting && <Popup onClose={() => setInviting(false)} title="Rủ trường em"><SchoolInvite round={round} /></Popup>}
    </div>
  )
}
