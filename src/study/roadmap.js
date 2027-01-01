// Lộ trình tự học tới ngày thi: chia tuần theo bốn chặng, tuần nào học chủ đề nào, làm mấy đề.
import { STRATEGIES } from '../config/strategies.js'
import { TOPIC_GROUPS } from '../content/vocabulary/topics.js'
import { dayToKey, EXAM_DAY, toDay } from './dates.js'
import { getPartAccuracy, listHistory } from './progress.js'
import { getItemTopic } from './topicNumbers.js'

export const PHASES = {
  nen: { title: 'Lấp chỗ hổng', text: 'Cụm từ hay hỏi và cách làm từng dạng, mỗi tuần một đề để biết mình tới đâu.' },
  dang: { title: 'Luyện từng dạng', text: 'Từ vựng theo chủ đề, sửa dứt điểm các câu trong sổ câu sai.' },
  de: { title: 'Giải đề đều tay', text: 'Tăng số đề, canh giờ như thi thật.' },
  rut: { title: 'Nước rút', text: 'Không học từ mới nữa. Ôn thẻ cũ, làm lại câu sai, thi thử đúng giờ.' },
}

/** Số phút mỗi ngày và khối lượng vừa sức tương ứng. */
export const PACES = [
  { minutes: 10, label: '10 phút', topics: 1, exams: 1 },
  { minutes: 20, label: '20 phút', topics: 2, exams: 1 },
  { minutes: 30, label: '30 phút', topics: 3, exams: 2 },
]

const interleave = (a, b) => Array.from({ length: Math.max(a.length, b.length) }, (_, index) => [a[index], b[index]]).flat().filter(Boolean)

const [GRADE_12, READING, PHRASES] = TOPIC_GROUPS.map((group) => group.topics.map((topic) => topic.id))
const TOPIC_ORDER = [...interleave(PHRASES, GRADE_12), ...READING]

function splitPhases(weeks) {
  if (weeks <= 2) return { nen: 0, dang: 0, de: weeks - 1, rut: 1 }
  const rut = Math.max(1, Math.min(3, Math.round(weeks * 0.12)))
  const nen = Math.max(1, Math.round(weeks * 0.28))
  const dang = Math.floor((weeks - rut - nen) / 2)
  return { nen, dang, de: weeks - rut - nen - dang, rut }
}

/** Dạng bài yếu xếp trước; chưa có dữ liệu thì dạng dễ lấy điểm xếp trước. */
function rankStrategies(history) {
  const accuracy = new Map(getPartAccuracy(history).map((part) => [part.partType, part.correct / part.answered]))
  const score = (strategy) => Math.min(...strategy.types.map((type) => accuracy.get(type) ?? 0.75)) - strategy.ease * 0.2
  return [...STRATEGIES].sort((a, b) => score(a) - score(b))
}

export function buildRoadmap(goal, { history = {}, examDay = EXAM_DAY } = {}) {
  const start = goal.start ?? toDay()
  const pace = PACES.find((item) => item.minutes === goal.minutes) ?? PACES[1]
  const count = Math.max(1, Math.ceil((examDay - start) / 7))
  const phases = splitPhases(count)
  const strategies = rankStrategies(history)
  const order = Object.keys(PHASES).flatMap((phase) => Array(phases[phase]).fill(phase))
  const studyWeeks = count - phases.rut
  // Còn nhiều tuần thì rải đều chủ đề, còn ít tuần thì học theo sức, phần quan trọng đứng trước.
  const perWeek = Math.min(pace.topics, Math.ceil(TOPIC_ORDER.length / Math.max(1, studyWeeks)))

  const weeks = order.map((phase, index) => ({
    index,
    phase,
    from: start + index * 7,
    to: Math.min(start + index * 7 + 6, examDay - 1),
    topics: phase === 'rut' ? [] : TOPIC_ORDER.slice(index * perWeek, (index + 1) * perWeek),
    exams: phase === 'rut' ? pace.exams + 1 : phase === 'de' ? Math.max(2, pace.exams) : pace.exams,
    reviewDays: 5,
    strategy: phase === 'nen' || phase === 'dang' ? strategies[index % strategies.length].id : null,
  }))
  return { start, pace, weeks, phases, topicCount: weeks.reduce((sum, week) => sum + week.topics.length, 0), examCount: weeks.reduce((sum, week) => sum + week.exams, 0) }
}

/** Một tuần học kỹ được chừng hai chục từ của một chủ đề; cả chủ đề thì leo núi sẽ đi qua dần. */
export const getTopicGoal = (size) => Math.min(20, Math.ceil(size / 2))

/** Đã làm tới đâu trong một tuần, tính từ dữ liệu học thật chứ không bắt tự đánh dấu. */
export function getWeekProgress(week, { words = {}, progress = {} }, topicSizes) {
  const saved = {}
  for (const item of Object.values(words)) if (!item.del && getItemTopic(item)) saved[getItemTopic(item)] = (saved[getItemTopic(item)] ?? 0) + 1
  const inWeek = (day) => day >= week.from && day <= week.to
  const exams = listHistory(progress.history).filter((attempt) => inWeek(toDay(attempt.at))).length
  let reviewDays = 0
  for (let day = week.from; day <= week.to; day += 1) if (progress.days?.[dayToKey(day)]?.r) reviewDays += 1
  const topics = week.topics.map((id) => ({ id, done: (saved[id] ?? 0) >= getTopicGoal(topicSizes[id] ?? 40) }))
  const total = topics.length + 2
  const done = topics.filter((topic) => topic.done).length + (exams >= week.exams ? 1 : 0) + (reviewDays >= week.reviewDays ? 1 : 0)
  return { topics, exams, reviewDays, done, total }
}
