import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Mascot } from '../components/Brand'
import { Icon } from '../components/Icon'
import { ScorePicker } from '../components/ScorePicker'
import { KeepProgress, ReminderButton } from '../components/study/StudyBits'
import { Bubble, Button, PageHeader, PageLoading } from '../components/ui'
import { CLASS_WEEK, COURSE, EXAM, formatPrice, formatScore } from '../config/site'
import { STRATEGIES } from '../config/strategies'
import { getTopic, TOPICS } from '../content/vocabulary/topics'
import { useNow } from '../hooks/useNow'
import { useSession } from '../hooks/useSession'
import { useStudy } from '../hooks/useStudy'
import { track } from '../services/analytics'
import { EXAM_DAY, formatDay, toDay } from '../study/dates'
import { listHistory } from '../study/progress'
import { buildRoadmap, getTopicGoal, getWeekProgress, PACES, PHASES } from '../study/roadmap'
import { setGoal } from '../study/store'

const CURRENT = [3, 4, 5, 6, 7, 8, 9]
const TARGETS = [5, 6, 7, 8, 9, 10]
const TOPIC_SIZES = Object.fromEntries(TOPICS.map((topic) => [topic.id, topic.count]))
const clamp = (value, low, high) => Math.max(low, Math.min(high, value))

/** Mức hiện tại: trung bình ba đề gần nhất sau khi đặt mục tiêu, chưa làm đề nào thì lấy điểm em tự khai. */
function getLevel(goal, history) {
  const scores = listHistory(history).filter((item) => Number.isFinite(item.score)).slice(0, 3).map((item) => item.score)
  return scores.length
    ? { level: Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 100) / 100, exams: scores.length }
    : { level: goal.current, exams: 0 }
}

function getStartingPoint(params, goal, history) {
  const asked = Number(params.get('tu'))
  const latest = listHistory(history)[0]?.score
  const current = CURRENT.includes(asked) ? asked : goal?.current ?? (Number.isFinite(latest) ? clamp(Math.round(latest), 3, 9) : 5)
  const wanted = Number(params.get('len'))
  const target = TARGETS.includes(wanted) ? wanted : goal?.target ?? clamp(current + 2, 5, 10)
  return { current, target: Math.max(target, current + 1), minutes: goal?.minutes ?? 20 }
}

function GoalForm({ initial, latestScore, onSave, onCancel }) {
  const [form, setForm] = useState(initial)
  const set = (changes) => setForm((current) => ({ ...current, ...changes }))
  return (
    <form
      className="panel grid max-w-2xl gap-8 p-5 *:min-w-0 sm:p-8"
      onSubmit={(event) => { event.preventDefault(); onSave(form) }}
    >
      <div>
        <ScorePicker label="Điểm tiếng Anh hiện tại" name="roadmap-current" onChange={(current) => set({ current, target: Math.max(form.target, Math.min(10, current + 1)) })} value={form.current} values={CURRENT} />
        {Number.isFinite(latestScore) && <p className="mt-3 text-ice-muted">Đề gần nhất trên website em được {formatScore(latestScore)} điểm.</p>}
      </div>
      <ScorePicker disabledBelow={form.current} label="Điểm em muốn đạt" name="roadmap-target" onChange={(target) => set({ target })} value={form.target} values={TARGETS} />
      <fieldset>
        <legend className="mb-3 font-bold text-ice-navy">Mỗi ngày em dành được bao lâu?</legend>
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {PACES.map((pace) => (
            <label className="flex min-h-14 items-center justify-center rounded-2xl border-2 border-ice-line px-2 text-center font-bold text-ice-navy has-checked:border-ice-gold has-checked:bg-ice-gold-100 has-focus-visible:outline-3 has-focus-visible:outline-ice-blue hover:border-ice-gold" key={pace.minutes}>
              <input checked={form.minutes === pace.minutes} className="sr-only" name="roadmap-minutes" onChange={() => set({ minutes: pace.minutes })} type="radio" value={pace.minutes} />
              {pace.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" type="submit">Lập lộ trình của mình</Button>
        {onCancel && <Button onClick={onCancel} variant="white">Thôi, giữ như cũ</Button>}
      </div>
    </form>
  )
}

function Task({ done, title, children, to, action }) {
  return (
    <li className="flex items-center gap-4 border-b border-ice-line py-4 last:border-0">
      <Bubble on={done ? 'gold' : undefined} size="2.4rem">{done && <Icon name="check" size="1.1rem" strokeWidth={3.4} />}<span className="sr-only">{done ? 'Đã xong' : 'Chưa xong'}</span></Bubble>
      <div className="min-w-0 flex-1">
        <p className="font-bold leading-snug text-ice-navy">{title}</p>
        <p className="mt-0.5 leading-snug text-ice-muted">{children}</p>
      </div>
      {to && <Button className="max-sm:px-3" size="sm" to={to} variant={done ? 'white' : 'navy'}>{action}</Button>}
    </li>
  )
}

function ThisWeek({ week, study, count }) {
  const state = getWeekProgress(week, study, TOPIC_SIZES)
  const strategy = STRATEGIES.find((item) => item.id === week.strategy)
  return (
    <section aria-labelledby="this-week-title" className="panel p-5 sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="display-3" id="this-week-title">Tuần này</h2>
        <p className="text-ice-muted">Tuần {week.index + 1}/{count}, từ {formatDay(week.from)} tới {formatDay(week.to)}</p>
      </div>
      <p className="mt-1 font-semibold text-ice-gold-700">Chặng {PHASES[week.phase].title.toLocaleLowerCase('vi-VN')}: xong {state.done}/{state.total} việc</p>
      <ul className="mt-3">
        {state.topics.map(({ id, done }) => (
          <Task action="Học" done={done} key={id} title={`Từ vựng: ${getTopic(id).title}`} to={`/tu-vung/${id}`}>
            {done ? 'Đã lưu đủ để ôn' : `Lưu hoặc học ít nhất ${getTopicGoal(getTopic(id).count)} từ`}
          </Task>
        ))}
        <Task action="Ôn" done={state.reviewDays >= week.reviewDays} title={`Ôn thẻ ${week.reviewDays} ngày`} to="/on-tap">
          Đã ôn {state.reviewDays} ngày trong tuần
        </Task>
        <Task action="Làm đề" done={state.exams >= week.exams} title={`Làm ${week.exams} đề`} to={week.phase === 'de' || week.phase === 'rut' ? '/thi-thu' : '/luyen-de'}>
          Đã nộp {state.exams} đề. Hết đề mới thì làm lại đề cũ sau hai tuần.
        </Task>
      </ul>
      {strategy && (
        <p className="mt-4 rounded-2xl bg-ice-gold-50 px-5 py-4 leading-relaxed">
          <strong className="text-ice-navy">Tập trung tuần này:</strong> {strategy.title.toLocaleLowerCase('vi-VN')}. <Link className="link" to={`/cach-lam-bai#${strategy.id}`}>Xem cách làm</Link>
        </p>
      )}
    </section>
  )
}

function PhaseBar({ roadmap, currentWeek }) {
  return (
    <ol className="mt-5 grid gap-3 sm:flex sm:gap-1.5">
      {Object.entries(PHASES).filter(([id]) => roadmap.phases[id] > 0).map(([id, phase]) => {
        const weeks = roadmap.weeks.filter((week) => week.phase === id)
        const active = weeks.some((week) => week.index === currentWeek)
        const past = weeks.at(-1).index < currentWeek
        return (
          <li className="min-w-0" key={id} style={{ flexGrow: weeks.length, flexBasis: '8.5rem' }}>
            <span aria-hidden="true" className={`block h-3 rounded-full ${active ? 'bg-ice-gold' : past ? 'bg-ice-navy' : 'bg-ice-line'}`} />
            <p className="mt-2 font-bold leading-snug text-ice-navy">{phase.title}{active && <span className="sticker ml-2 px-2 text-sm">đang ở đây</span>}</p>
            <p className="text-sm leading-snug text-ice-muted">{weeks.length} tuần, từ {formatDay(weeks[0].from)}</p>
          </li>
        )
      })}
    </ol>
  )
}

function AllWeeks({ roadmap, currentWeek }) {
  return (
    <section aria-labelledby="all-weeks-title" className="mt-12">
      <h2 className="display-3" id="all-weeks-title">Cả chặng đường</h2>
      <div className="mt-5 grid gap-3">
        {Object.entries(PHASES).filter(([id]) => roadmap.phases[id] > 0).map(([id, phase]) => (
          <details className="group panel px-5 sm:px-7" key={id} open={roadmap.weeks[currentWeek]?.phase === id}>
            <summary className="flex min-h-17 list-none items-center justify-between gap-4 py-3 [&::-webkit-details-marker]:hidden">
              <span><span className="block text-lg font-bold text-ice-navy">{phase.title}</span><span className="text-ice-muted">{phase.text}</span></span>
              <Icon className="text-ice-navy transition-transform group-open:rotate-180" name="chevronDown" />
            </summary>
            <ul className="pb-4">
              {roadmap.weeks.filter((week) => week.phase === id).map((week) => (
                <li className={`grid gap-x-6 gap-y-0.5 border-t border-ice-line py-3 sm:grid-cols-[9rem_1fr] ${week.index < currentWeek ? 'opacity-60' : ''}`} key={week.index}>
                  <p className="font-bold tabular-nums text-ice-navy">Tuần {week.index + 1} <span className="font-medium text-ice-muted">{formatDay(week.from)}</span></p>
                  <p className="leading-relaxed">{[...week.topics.map((topic) => getTopic(topic).title), `${week.exams} đề`, 'ôn thẻ 5 ngày'].join(', ')}</p>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </section>
  )
}

function WithTeacher() {
  return (
    <aside className="on-navy relative mt-12 overflow-hidden rounded-3xl bg-ice-navy p-6 text-white sm:p-9">
      <div className="relative z-10 sm:max-w-[68%]">
        <h2 className="display-3 text-white">Tự đi được, có người kèm thì đi nhanh hơn</h2>
        <p className="mt-3 leading-relaxed text-white/85">
          {COURSE.name} đi cùng em {COURSE.classesPerWeek} buổi online mỗi tuần: {CLASS_WEEK.exams.length} buổi làm đề {COURSE.examSet} có giảng viên sửa và {COURSE.extraClassesPerWeek} buổi extra class để hỏi chỗ chưa hiểu. Học phí {formatPrice(COURSE.price)} cả khóa.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button to="/#tu-van">Nhận tư vấn theo lộ trình này</Button>
          <Button to={COURSE.path} variant="line">Xem khóa học</Button>
        </div>
      </div>
      <Mascot className="absolute -bottom-4 right-4 hidden h-52 w-auto sm:block" pose="chitay" sizes="20rem" />
    </aside>
  )
}

export function RoadmapPage() {
  const now = useNow()
  const session = useSession()
  const [params, setParams] = useSearchParams()
  const study = useStudy()
  const [editing, setEditing] = useState(false)
  const intro = <PageHeader description={`Trả lời ba câu, ICE chia sẵn việc từng tuần từ hôm nay tới ngày thi ${EXAM.dateLabel}.`} title="Lộ trình của riêng em" />
  if (now === null) return <div className="shell pb-16">{intro}<PageLoading /></div>

  const { goal, history } = study.progress
  const today = toDay(now)
  const ready = goal?.start != null && goal.target && !editing && !params.has('tu')

  function save(form) {
    setGoal({ ...form, start: goal?.start != null && today - goal.start < 7 ? goal.start : today })
    track('roadmap_made', { from: form.current, to: form.target, minutes: form.minutes })
    setEditing(false)
    if (params.size) setParams({}, { replace: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  if (!ready) {
    const latest = listHistory(history)[0]?.score
    return (
      <div className="shell pb-16">
        {intro}
        <GoalForm initial={getStartingPoint(params, goal, history)} latestScore={latest} onCancel={goal?.start != null ? () => { setEditing(false); setParams({}, { replace: true }) } : undefined} onSave={save} />
      </div>
    )
  }

  const roadmap = buildRoadmap(goal, { history })
  const currentWeek = clamp(Math.floor((today - roadmap.start) / 7), 0, roadmap.weeks.length - 1)
  const { level, exams } = getLevel(goal, history)
  const missing = Math.max(0, Math.ceil(Math.round((goal.target - level) * 400) / 100))
  const weeksLeft = Math.max(1, Math.ceil((EXAM_DAY - today) / 7))

  return (
    <div className="shell pb-16">
      <PageHeader
        description={missing === 0
          ? `${exams === 1 ? 'Đề gần nhất' : `Trung bình ${exams} đề gần nhất`} của em là ${formatScore(level)}, đã chạm mục tiêu. Nâng mục tiêu lên nhé?`
          : `${exams ? `Em đang ở mức ${formatScore(level)}. ` : ''}Đúng thêm ${missing} câu nữa là tới. Còn ${weeksLeft} tuần, trung bình ${missing >= weeksLeft ? `mỗi tuần ${formatScore(Math.ceil((missing / weeksLeft) * 10) / 10)} câu` : `cứ ${Math.floor(weeksLeft / missing)} tuần thêm 1 câu`}.`}
        title={`${session?.firstName ? `${session.firstName} đi` : 'Đi'} từ ${goal.current} lên ${goal.target} điểm`}
      >
        <Button onClick={() => setEditing(true)} size="sm" variant="white"><Icon name="settings" /> {missing === 0 ? 'Nâng mục tiêu' : 'Đổi mục tiêu'}</Button>
      </PageHeader>
      <PhaseBar currentWeek={currentWeek} roadmap={roadmap} />
      <div className="mt-8 grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
        <ThisWeek count={roadmap.weeks.length} study={study} week={roadmap.weeks[currentWeek]} />
        <div className="grid gap-5">
          <section className="panel p-5 sm:p-7">
            <h2 className="text-xl font-bold">Tới ngày thi em sẽ có</h2>
            <dl className="mt-3 grid grid-cols-2 gap-4">
              <div><dt className="text-ice-muted">Chủ đề từ vựng</dt><dd className="text-3xl font-extrabold text-ice-navy">{roadmap.topicCount}</dd></div>
              <div><dt className="text-ice-muted">Lượt làm đề</dt><dd className="text-3xl font-extrabold text-ice-navy">{roadmap.examCount}</dd></div>
            </dl>
            <p className="mt-4 leading-relaxed">Đặt một giờ cố định mỗi tối thì dễ giữ nhịp hơn.</p>
            <ReminderButton className="mt-4 w-full" />
          </section>
          <KeepProgress title="Lưu lộ trình này" />
        </div>
      </div>
      <AllWeeks currentWeek={currentWeek} roadmap={roadmap} />
      {session?.role !== 'STUDENT' && <WithTeacher />}
    </div>
  )
}
