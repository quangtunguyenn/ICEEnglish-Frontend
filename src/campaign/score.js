// Điểm giả sử: ước lượng từ một bài ngắn, nên luôn đi kèm khoảng dao động và không bao giờ là lời hứa.
import { SKILLS, classifyQuestion } from '../study/skills.js'

export const MIN_ANSWERED = 5
export const FULL_EXAM = 40
/** Bài có bài đọc thì cần khung rộng để đặt bài đọc cạnh câu hỏi trên máy tính. */
export const hasPassages = (round) => Object.keys(round?.passages ?? {}).length > 0
/** Số câu ít nhất phải làm mới xem được kết quả. Bài dưới 5 câu thì làm hết. */
export const getNeeded = (count) => Math.min(MIN_ANSWERED, count)
const EXAM_POINTS = 0.25

const toHalf = (value) => Math.round(value * 2) / 2
const clamp = (value) => Math.min(10, Math.max(0, value))
export const formatScore = (score) => String(Math.round(score * 100) / 100).replace('.', ',')

/** Bài càng ngắn thì khoảng càng rộng. */
function getSpread(answered) {
  if (answered < 16) return 1.5
  return answered < 25 ? 1.25 : 1
}

/**
 * Điểm giả sử = 10 × (số câu đúng + 5) ÷ (số câu đã làm + 10), làm tròn 0,5. Cộng thêm phần trung bình để bài
 * 5 câu không nhảy từ 0 lên 10. Đúng hết thì chỉ nói "từ ... trở lên". Đủ 40 câu thì là điểm thật của đề.
 */
export function estimateScore(correct, answered) {
  if (answered >= FULL_EXAM) return { exact: true, score: correct * EXAM_POINTS, low: null, high: null }
  const score = toHalf((10 * (correct + 5)) / (answered + 10))
  const spread = getSpread(answered)
  return {
    exact: false,
    score,
    low: clamp(toHalf(score - spread)),
    high: clamp(toHalf(score + spread)),
    ...(correct === answered && { atLeast: true }),
  }
}

export function gradeAnswers(questions, answers) {
  const answered = answers.filter(Boolean).length
  const correct = questions.filter((question, index) => answers[index] === question.answer).length
  return { answered, correct, wrong: answered - correct }
}

const MARK_FROM = 30
const MARK_EVERY = 10

/** Bài từ 30 câu: cứ 10 câu chốt một điểm tạm. Chốt rồi thì giữ nguyên, đổi đáp án không dò ra được câu nào đúng. */
export function getMark(questions, answers, previous = null) {
  const { answered, correct } = gradeAnswers(questions, answers)
  const isNew = questions.length >= MARK_FROM && answered % MARK_EVERY === 0 && answered > (previous?.answered ?? 0) && answered < questions.length
  return isNew ? { answered, correct } : previous
}

/** Số câu cần đúng thêm trong đề 40 câu để tới mục tiêu. */
export const getExtraNeeded = (score, target) => Math.max(0, Math.ceil((target - score) / EXAM_POINTS))

/** Mục tiêu gợi ý: nhích một nấc vừa sức chứ không nhảy vọt. */
export const suggestTarget = (score) => Math.min(10, Math.max(5, Math.ceil(score + 1)))

const toExamShape = (question) => ({
  content: question.text,
  ...Object.fromEntries(question.options.map((option, index) => [`opt${'ABCD'[index]}`, option])),
})

export const getSkill = (question) => {
  if (question.skill) return { id: question.skill, label: question.skill }
  const id = classifyQuestion(toExamShape(question), question.type)
  return { id, label: SKILLS[id]?.label ?? 'Từ vựng', tip: SKILLS[id]?.tip }
}

/** Dạng sai nhiều nhất đứng đầu; cùng số câu sai thì dạng sai tỉ lệ cao hơn đứng trước. */
export function getWeakSkills(questions, answers, limit = 3) {
  const groups = new Map()
  questions.forEach((question, index) => {
    if (!answers[index]) return
    const skill = getSkill(question)
    const group = groups.get(skill.id) ?? { ...skill, wrong: 0, correct: 0, total: 0 }
    group.total += 1
    if (answers[index] === question.answer) group.correct += 1
    else group.wrong += 1
    groups.set(skill.id, group)
  })
  return [...groups.values()]
    .filter((group) => group.wrong)
    .sort((a, b) => b.wrong - a.wrong || b.wrong / b.total - a.wrong / a.total)
    .slice(0, limit)
}

export const STYLES = {
  binh: { name: 'Bình', title: 'Em làm bài kiểu Bình', trait: 'Tỉnh bơ, đều tay', text: 'Em làm đều và chắc. Giữ nhịp này, thử trọn một đề xem có giữ được tới câu 40 không.' },
  huy: { name: 'Huy', title: 'Em làm bài kiểu Huy', trait: 'Nhanh như gió', text: 'Em xong rất sớm nhưng rơi vài câu đáng lẽ đúng. Chừa lại một phút để soát là lấy lại được.' },
  mai: { name: 'Mai', title: 'Em làm bài kiểu Mai', trait: 'Cẩn thận, hay lo', text: 'Em nghĩ kỹ nên dễ cạn giờ. Gặp câu khó cứ đánh dấu rồi đi tiếp, lát quay lại sau.' },
  tri: { name: 'Trí', title: 'Em làm bài kiểu Trí', trait: 'Mọt sách', text: 'Ngữ pháp của em ổn hơn phần đọc và sắp xếp câu. Học từ ngay trong câu, trong bài sẽ gỡ được chỗ này.' },
  vy: { name: 'Vy', title: 'Em làm bài kiểu Vy', trait: 'Truyền lửa', text: 'Em sai rải rác mỗi dạng một ít. Rủ bạn cùng làm rồi sửa cho nhau là cách nhớ nhanh nhất.' },
}

const isReading = (question) => /^(?:ARRANGEMENT|READING|FILLIN)/.test(question.type ?? '') || Boolean(question.passage)

/** Xét lần lượt theo thứ tự trong kế hoạch; điều kiện nào khớp trước thì lấy kiểu đó. */
export function getStyle({ questions, answers, seconds, minutes }) {
  const { answered, correct, wrong } = gradeAnswers(questions, answers)
  if (!answered) return 'vy'
  if (correct / answered >= 0.8) return 'binh'
  const used = seconds / (minutes * 60)
  if (used < 0.5 && wrong / answered >= 0.3) return 'huy'
  if (used > 0.9) return 'mai'
  const missed = questions.filter((question, index) => answers[index] && answers[index] !== question.answer)
  const readingWrong = missed.filter(isReading).length
  return readingWrong > missed.length - readingWrong ? 'tri' : 'vy'
}

export function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60)
  const rest = Math.round(seconds % 60)
  return minutes ? `${minutes} phút${rest ? ` ${rest} giây` : ''}` : `${rest} giây`
}
