import { dayToKey, toDay } from '../../study/dates.js'
import { getPartAccuracy, listHistory } from '../../study/progress.js'

export const REPORT_DAYS = 14
const CHART_POINTS = 12
const MIN_ANSWERED = 5
const POINTS_PER_QUESTION = 0.25

const average = (scores) => scores.reduce((sum, score) => sum + score, 0) / scores.length
const round = (value) => Math.round(value * 100) / 100

/** So các đề gần nhất với các đề ngay trước đó, tối đa 3 đề mỗi bên. `scores` xếp từ cũ tới mới. */
export function getTrend(scores) {
  if (scores.length < 2) return null
  const size = Math.min(3, Math.floor(scores.length / 2))
  const before = round(average(scores.slice(-2 * size, -size)))
  const now = round(average(scores.slice(-size)))
  const change = round(now - before)
  return { size, before, now, direction: Math.abs(change) < POINTS_PER_QUESTION ? 'same' : change > 0 ? 'up' : 'down' }
}

/** Dạng đúng nhiều nhất và ít nhất. Mỗi dạng cần đủ câu, và cần ít nhất hai dạng thì so mới có nghĩa. */
export function compareParts(history) {
  const parts = getPartAccuracy(history).filter((part) => part.answered >= MIN_ANSWERED)
  if (parts.length < 2) return null
  const weakest = parts[0]
  const strongest = parts.at(-1)
  return { weakest, strongest, even: weakest.correct / weakest.answered === strongest.correct / strongest.answered }
}

function getGoal(goal, current) {
  const target = Number(goal?.target)
  if (!goal?.target || !Number.isFinite(target)) return null
  if (current === null) return { target, questions: null, reached: false }
  return { target, questions: Math.max(0, Math.ceil(round((target - current) / POINTS_PER_QUESTION))), reached: current >= target }
}

/** Mọi con số trên trang báo cáo, tính từ dữ liệu `GET /reports/{token}`. */
export function summarizeReport(report, today = toDay()) {
  const days = Array.from({ length: REPORT_DAYS }, (_, index) => {
    const day = today - REPORT_DAYS + 1 + index
    return { day, done: Boolean(report.days?.[dayToKey(day)]) }
  })
  const exams = listHistory(report.history).filter((attempt) => Number.isFinite(attempt.score) && Number.isFinite(attempt.at)).reverse()
  const scores = exams.map((attempt) => attempt.score)
  const current = scores.length ? round(average(scores.slice(-3))) : null
  const examIds = exams.map((attempt) => attempt.examId).filter(Boolean)
  return {
    name: report.name?.trim() || '',
    days,
    studiedDays: days.filter((day) => day.done).length,
    examCount: exams.length,
    recentExams: exams.filter((attempt) => toDay(attempt.at) > today - REPORT_DAYS).length,
    repeated: new Set(examIds).size < examIds.length,
    points: exams.slice(-CHART_POINTS).map(({ id, score, title, at }) => ({ id, score, title: title || 'Đề luyện', at })),
    latest: exams.at(-1) ?? null,
    trend: getTrend(scores),
    current,
    averaged: Math.min(3, scores.length),
    parts: compareParts(report.history),
    goal: getGoal(report.goal, current),
    words: Number(report.words) || 0,
    // Máy chủ gửi giờ Việt Nam không kèm múi giờ.
    updatedAt: report.updatedAt ? `${report.updatedAt}+07:00` : null,
  }
}
