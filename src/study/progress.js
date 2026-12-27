import { dayToKey, toDay } from './dates.js'

/** Số ngày học liên tiếp tính tới hôm nay; hôm nay chưa học thì chuỗi của hôm qua vẫn còn. */
export function getStreak(days, today = toDay()) {
  const studied = (day) => Boolean(days?.[dayToKey(day)])
  let day = studied(today) ? today : today - 1
  let streak = 0
  while (studied(day)) {
    streak += 1
    day -= 1
  }
  return { streak, today: studied(today) }
}

/** 7 ngày gần nhất, cũ trước mới sau. */
export function getWeek(days, today = toDay()) {
  return Array.from({ length: 7 }, (_, index) => {
    const day = today - 6 + index
    return { day, done: Boolean(days?.[dayToKey(day)]), ...days?.[dayToKey(day)] }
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
