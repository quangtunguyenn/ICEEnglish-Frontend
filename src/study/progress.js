import { dayToKey, keyToDay, toDay } from './dates.js'

/** Áo ấm đầu tiên sau 3 ngày học liền, sau đó cứ 7 ngày liền thêm một chiếc, giữ tối đa hai chiếc. */
export const MAX_COATS = 2
const FIRST_COAT = 3
const NEXT_COAT = 7
export const MILESTONES = [3, 7, 14, 30, 50, 75, 100, 150]

/**
 * Số ngày học liên tiếp tính tới hôm nay; hôm nay chưa học thì chuỗi của hôm qua vẫn còn. Lỡ một ngày mà còn áo ấm
 * thì áo tự giữ chuỗi. Tính lại từ đầu theo các ngày đã học nên không lưu riêng số áo, đổi máy cũng không lệch.
 */
export function getStreak(days, today = toDay()) {
  const studied = Object.keys(days ?? {}).map(keyToDay).filter((day) => day <= today).sort((a, b) => a - b)
  const covered = new Set()
  let streak = 0
  let coats = 0
  let run = 0
  let last = null
  const step = (day) => {
    for (let missed = last + 1; last !== null && missed < day; missed += 1) {
      if (!coats) {
        streak = 0
        run = 0
        return
      }
      coats -= 1
      run = 0
      covered.add(missed)
    }
  }
  for (const day of studied) {
    step(day)
    streak += 1
    run += 1
    last = day
    if (run === FIRST_COAT || (run > 0 && run % NEXT_COAT === 0)) coats = Math.min(MAX_COATS, coats + 1)
  }
  step(today)
  return {
    streak,
    today: last === today,
    coats,
    covered,
    next: MILESTONES.find((milestone) => milestone > streak) ?? null,
  }
}

/** 7 ngày gần nhất, cũ trước mới sau. */
export function getWeek(days, today = toDay()) {
  const { covered } = getStreak(days, today)
  return Array.from({ length: 7 }, (_, index) => {
    const day = today - 6 + index
    return { day, done: Boolean(days?.[dayToKey(day)]), coat: covered.has(day), ...days?.[dayToKey(day)] }
  })
}

export const listHistory = (history) => Object.entries(history ?? {})
  .map(([id, attempt]) => ({ id, ...attempt }))
  .sort((a, b) => b.at - a.at)

/** Tỉ lệ đúng theo dạng bài trên các đề gần đây, dạng yếu nhất đứng đầu. */
export function getPartAccuracy(history, limit = 10) {
  const totals = {}
  for (const attempt of listHistory(history).slice(0, limit)) {
    for (const [type, [correct, total]] of Object.entries(attempt.parts ?? {})) {
      const part = totals[type] ??= { partType: type, correct: 0, answered: 0 }
      part.correct += correct
      part.answered += total
    }
  }
  return Object.values(totals).sort((a, b) => a.correct / a.answered - b.correct / b.answered)
}

const MONDAY = 4 // 1/1/1970 là thứ năm

/** Cùng hình dạng với API tiến độ của học viên, dựng từ dữ liệu trên máy cho tài khoản miễn phí. */
export function toStudentProgress(progress, today = toDay()) {
  const weekStart = today - ((today - MONDAY) % 7 + 7) % 7
  const attempts = listHistory(progress?.history)
  return {
    recent: attempts.slice(0, 20).map((attempt) => ({
      submissionId: attempt.id,
      examId: attempt.examId,
      examTitle: attempt.title,
      mode: attempt.mode,
      score: attempt.score,
      totalCorrect: attempt.correct,
      totalQuestions: attempt.total,
      submittedAt: new Date(attempt.at).toISOString(),
    })),
    inProgress: [],
    partAccuracy: getPartAccuracy(progress?.history),
    submissionsThisWeek: attempts.filter((attempt) => toDay(attempt.at) >= weekStart).length,
  }
}
