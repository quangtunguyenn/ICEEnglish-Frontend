/** Đọc điểm từ API: số hợp lệ hoặc `null` khi chưa làm. */
export function parseScore(score) {
  if (score == null || score === '') return null
  const value = Number(score)
  return Number.isFinite(value) ? value : null
}

export function getDuration(exam) {
  const value = Number(exam.durationMinutes || exam.duration || exam.timeLimitMinutes)
  return Number.isFinite(value) && value > 0 ? value : null
}

export function getQuestionCount(exam) {
  const value = Number(exam.totalQuestions || exam.questionCount)
  return Number.isFinite(value) && value > 0 ? value : null
}

const PART_LABELS = {
  GRAMMAR: 'Ngữ pháp',
  CLOZE_TEST: 'Điền từ',
  ARRANGEMENT: 'Sắp xếp câu',
  READING_8: 'Đọc hiểu ngắn',
  READING_10: 'Đọc hiểu dài',
  FILLIN_CLOZE: 'Điền câu vào đoạn',
}

export const getPartLabel = (partType) => PART_LABELS[partType] || 'Dạng khác'
