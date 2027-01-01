// Gói ôn sau mỗi đề: tính từ bài làm xem nên ôn dạng nào trước, từ nào nên học, câu nào cần làm lại.
import { getStrategy } from '../config/strategies.js'
import { getMountainOf } from './climb.js'
import { classifyQuestion } from './skills.js'
import { toPlainText } from '../utils/plainText.js'

const LETTERS = ['A', 'B', 'C', 'D']
const MAX_FOCUS = 3

const isMissed = (question) => question.isCorrect !== true

/** `parts`: các nhóm câu ở trang kết quả, mỗi nhóm có partType, passageText và questions. */
export function getExamParts(parts) {
  const totals = {}
  for (const part of parts) {
    if (!part.partType) continue
    const [correct, total] = totals[part.partType] ?? [0, 0]
    totals[part.partType] = [correct + part.questions.filter((question) => !isMissed(question)).length, total + part.questions.length]
  }
  return totals
}

/** Dạng nên ôn trước: nhiều câu sai và dễ sửa thì đứng đầu. */
export function getFocus(parts, limit = MAX_FOCUS) {
  const questionCount = parts.reduce((sum, part) => sum + part.questions.length, 0)
  const groups = new Map()
  for (const part of parts) {
    const strategy = getStrategy(part.partType)
    if (!strategy) continue
    const group = groups.get(strategy.id) ?? { strategy, missed: 0, total: 0, skills: new Map() }
    group.total += part.questions.length
    for (const question of part.questions.filter(isMissed)) {
      group.missed += 1
      const skill = classifyQuestion(question, part.partType)
      group.skills.set(skill, (group.skills.get(skill) ?? 0) + 1)
    }
    groups.set(strategy.id, group)
  }
  return [...groups.values()]
    .filter((group) => group.missed > 0)
    .sort((a, b) => b.missed * b.strategy.ease - a.missed * a.strategy.ease)
    .slice(0, limit)
    .map((group) => ({
      strategy: group.strategy,
      missed: group.missed,
      total: group.total,
      points: Math.round((group.missed * 1000) / questionCount) / 100,
      skills: [...group.skills].sort((a, b) => b[1] - a[1]).map(([id, count]) => ({ id, count })),
    }))
}

/** Câu sai để cất vào sổ, kèm bài đọc (mỗi bài đọc chỉ lưu một lần). */
export function getMistakes(parts, { examTitle }) {
  const passages = {}
  const mistakes = []
  for (const part of parts) {
    const missed = part.questions.filter((question) => isMissed(question) && question.correctOpt && question.questionId)
    if (!missed.length) continue
    if (part.passageText) passages[part.key] = part.passageText
    for (const question of missed) {
      mistakes.push({
        id: String(question.questionId),
        q: question.content,
        o: LETTERS.map((letter) => question[`opt${letter}`] ?? ''),
        a: question.correctOpt,
        ...(question.selectedOpt && { c: question.selectedOpt }),
        ...(question.explanation && { x: question.explanation }),
        ...(part.passageText && { pid: String(part.key) }),
        no: question.displayNumber ?? question.orderIndex ?? null,
        pt: part.partType,
        sk: classifyQuestion(question, part.partType),
        from: examTitle,
      })
    }
  }
  return { mistakes, passages }
}

/** Câu sai của bài hằng tuần, cùng định dạng với câu sai trong đề. Câu bỏ trống không tính. */
export function getQuizMistakes(round, answers) {
  const passages = {}
  const from = round.title || round.source || 'Bài của tuần'
  const mistakes = round.questions.flatMap((question, index) => {
    if (!answers[index] || answers[index] === question.answer) return []
    const pid = question.passage ? `tuan-${round.week}-${question.passage}` : ''
    if (pid) passages[pid] = round.passages?.[question.passage] ?? ''
    const shape = { content: question.text, ...Object.fromEntries(LETTERS.map((letter, at) => [`opt${letter}`, question.options[at]])) }
    return [{
      id: `tuan-${round.week ?? 'thu'}-${index + 1}`, q: question.text, o: question.options, a: question.answer, c: answers[index],
      x: question.explanation, ...(pid && { pid }), no: index + 1, pt: question.type ?? null, sk: classifyQuestion(shape, question.type), from,
    }]
  })
  return { mistakes, passages }
}

// Trong cùng một mức cần thiết, từ tầm trung đứng trước: dễ quá thì em biết rồi, khó quá thì ít gặp lại.
const MOUNTAIN_ORDER = [3, 4, 5, 2, 6, 7, 1]
const byUsefulness = (word) => {
  const place = MOUNTAIN_ORDER.indexOf(getMountainOf(word.word.toLowerCase()))
  return place < 0 ? MOUNTAIN_ORDER.length : place
}

const FUNCTION_TOPICS = new Set(['tu-noi', 'tu-chi-so-luong'])

/** Bài đọc với chỗ trống đã điền đáp án đúng, để câu ví dụ lấy từ đề là câu trọn vẹn. */
function fillBlanks(part) {
  const answers = new Map(part.questions.map((question) => [String(question.displayNumber ?? question.orderIndex), question[`opt${question.correctOpt}`]]))
  return toPlainText(part.passageText).replace(/\((\d+)\)\s*_{2,}/g, (blank, number) => toPlainText(answers.get(number)) || blank)
}

/** Câu trong đề dùng làm ví dụ được không: đủ dài, trọn câu, không còn chỗ trống. */
function toContext(sentence) {
  const text = sentence.replace(/^(?:\[[IVX\d]+\]|[a-e]\.|[-•*])\s*/, '').trim()
  return text.length <= 220 && text.split(/\s+/).length >= 5 && /^[A-Z"“']/.test(text) && /[.!?]["”']?$/.test(text) && !/__|\[[IVX\d]+\]/.test(text) ? text : ''
}

/**
 * Từ nên học từ đề vừa làm. Từ nằm trong câu sai xếp trước, rồi tới bài đọc có câu sai, sau cùng là phần còn lại.
 * Trả về từ của kho kèm `context` là câu chứa nó trong đề. Từ nối và từ chỉ số lượng thì chỉ lấy khi bạn sai ở đó.
 */
export function getExamWords(parts, bank) {
  const found = new Map()
  const collect = (text, rank, readable) => {
    for (const { word, sentence } of bank.scan(text)) {
      const current = found.get(word.word)
      const context = readable ? toContext(sentence) : ''
      if (!current) found.set(word.word, { ...word, context, rank })
      else {
        current.rank = Math.min(current.rank, rank)
        current.context ||= context
      }
    }
  }
  for (const part of parts) {
    const missed = part.questions.filter(isMissed)
    const rank = missed.length ? 1 : 2
    const getOptions = (questions) => questions.flatMap((question) => LETTERS.map((letter) => question[`opt${letter}`])).filter(Boolean).join('\n')
    collect(getOptions(missed), 0)
    collect(fillBlanks(part), rank, true)
    if (part.partType === 'ARRANGEMENT') collect(part.questions.map((question) => question.content).join('\n'), rank, true)
    else collect(getOptions(part.questions), rank)
  }
  return [...found.values()]
    .filter((word) => word.rank === 0 || !FUNCTION_TOPICS.has(word.topic))
    .sort((a, b) => a.rank - b.rank || byUsefulness(a) - byUsefulness(b))
}

/** Lần nộp bài để ghi vào lịch sử, cùng định dạng với bản lưu trên máy chủ. */
export function toAttempt(result, parts, mode) {
  return {
    examId: result.examId ?? result.exam_id ?? null,
    title: toPlainText(result.examTitle) || 'Đề luyện',
    mode,
    score: Number(result.score),
    correct: Number(result.totalCorrect) || 0,
    total: Number(result.totalQuestions) || parts.reduce((sum, part) => sum + part.questions.length, 0),
    at: Date.parse(result.submittedAt) || Date.now(),
    parts: getExamParts(parts),
  }
}
