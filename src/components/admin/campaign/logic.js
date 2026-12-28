import { COURSE, formatPrice } from '../../../config/site'
import { renumberText } from '../../../utils/examNumbering'
import { toPlainText } from '../../../utils/plainText'

export const LETTERS = ['A', 'B', 'C', 'D']
export const MAX_QUESTIONS = 40
export const MAX_WEEK = 60
export const CLASS_GOAL = 20
export const CLASS_PRIZES = 3
export const OTHER_SCHOOL = 'Trường khác'
export const DEFAULT_SCHOOLS = ['Lý Thái Tổ', 'Trịnh Hoài Đức', 'Dĩ An', 'Nguyễn Trãi', 'Trần Văn Ơn']
export const MAX_SCHOOLS = 12
const SITE = 'https://iceenglish.vn'

export const BUTTONS = [
  { value: 'EXAM', label: 'Thi trọn đề' },
  { value: 'TEACHER', label: 'Gặp thầy' },
  { value: 'CLASS', label: 'Mời cả lớp' },
  { value: 'PARENTS', label: 'Gửi ba mẹ' },
  { value: 'JOIN', label: 'Vào lớp' },
]

export const CHANNELS = [
  { label: 'TikTok', url: `${SITE}/gia-su?nguon=tiktok` },
  { label: 'Facebook', url: `${SITE}/gia-su?nguon=facebook` },
  { label: 'Zalo', url: `${SITE}/gia-su?nguon=zalo` },
]

/* ── Ngày giờ ──
   Máy chủ gửi giờ Việt Nam không kèm múi giờ. Mọi phép tính dùng Date.UTC trên chính các con số đó,
   nên máy đặt múi giờ nào cũng ra cùng một kết quả. */

const WEEKDAYS = ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy']
const two = (value) => String(value).padStart(2, '0')

export function parseLocal(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(value || '')
  if (!match) return null
  const [year, month, day, hour, minute] = match.slice(1).map((part) => Number(part ?? 0))
  const time = Date.UTC(year, month - 1, day, hour, minute)
  return { year, month, day, hour, minute, time, weekday: new Date(time).getUTCDay() }
}

const toLocal = (time) => new Date(time).toISOString().slice(0, 16)

/** Giờ Việt Nam lúc này, dạng 2026-12-27T20:00. Việt Nam luôn là UTC+7, không đổi giờ mùa hè. */
export const vietnamNow = (now = Date.now()) => toLocal(now + 7 * 3600000)
export const vietnamToday = (now) => vietnamNow(now).slice(0, 10)

export function addDays(date, days) {
  const parsed = parseLocal(date)
  return parsed ? toLocal(parsed.time + days * 86400000).slice(0, 10) : ''
}

export const isMonday = (date) => parseLocal(date)?.weekday === 1

/** Thứ Hai đầu tiên kể từ `date`, tính cả chính ngày đó. */
export const mondayFrom = (date) => addDays(date, (8 - (parseLocal(date)?.weekday ?? 1)) % 7)

export function formatDate(value) {
  const at = parseLocal(value)
  return at ? `${at.day}/${at.month}/${at.year}` : ''
}

export function formatMoment(value) {
  const at = parseLocal(value)
  return at ? `${two(at.hour)}:${two(at.minute)} ${WEEKDAYS[at.weekday]} ${at.day}/${at.month}` : ''
}

/** Chủ nhật bảng trường khóa sổ. Tập mở giữa tuần vẫn khóa cùng Chủ nhật đó. */
export const closingDay = (opensOn) => (parseLocal(opensOn) ? addDays(opensOn, 7 - parseLocal(opensOn).weekday) : '')

export const defaultSession = (opensOn) => (closingDay(opensOn) ? `${closingDay(opensOn)}T20:00` : '')

/* ── Các tuần ── */

export const STATE_LABELS = { draft: 'Nháp', waiting: 'Đã duyệt, chờ mở', live: 'Đang mở', past: 'Đã qua' }

/** Giống máy chủ: bài mở gần nhất vẫn ở trên trang cho tới khi có bài mới hơn. */
export function getLiveRound(rounds, today) {
  return rounds.filter((round) => round.published && round.opensOn <= today)
    .sort((a, b) => b.opensOn.localeCompare(a.opensOn) || b.week - a.week)[0] ?? null
}

export function getRoundState(round, rounds, today) {
  if (!round.published) return 'draft'
  if (round.opensOn > today) return 'waiting'
  return getLiveRound(rounds, today)?.week === round.week ? 'live' : 'past'
}

/** Tuần đang mở, rồi các tuần sắp tới theo ngày, rồi các tuần đã qua từ mới tới cũ. */
export function orderRounds(rounds, today) {
  const live = getLiveRound(rounds, today)
  const rest = rounds.filter((round) => round !== live)
  return [
    ...(live ? [live] : []),
    ...rest.filter((round) => round.opensOn >= today).sort((a, b) => a.opensOn.localeCompare(b.opensOn) || a.week - b.week),
    ...rest.filter((round) => round.opensOn < today).sort((a, b) => b.opensOn.localeCompare(a.opensOn) || b.week - a.week),
  ]
}

/** Trường thắng tuần liền trước được nghỉ đua tuần này. */
export function getRestingSchool(round, rounds) {
  return rounds.filter((item) => item.published && item.opensOn < round.opensOn)
    .sort((a, b) => b.opensOn.localeCompare(a.opensOn))[0]?.winner ?? null
}

/* ── Biểu mẫu một tuần ── */

let lastId = 0
const newId = () => `q${(lastId += 1)}`

export const emptyQuestion = () => ({ id: newId(), type: '', text: '', options: ['', '', '', ''], answer: '', explanation: '', passage: '' })

export function newForm(rounds, today) {
  const last = rounds.reduce((latest, round) => (!latest || round.opensOn > latest.opensOn ? round : latest), null)
  const next = last ? addDays(mondayFrom(last.opensOn), 7) : ''
  const opensOn = next >= today ? next : mondayFrom(today)
  return {
    week: String(rounds.length ? Math.max(...rounds.map((round) => round.week)) + 1 : 1),
    opensOn, title: '', topic: '', source: '', minutes: '', questions: [], passages: {}, inviteLine: '', mainButton: 'EXAM',
    sessionAt: defaultSession(opensOn), noSession: false, sessionUrl: '', examId: '', videoUrl: '', winner: '',
  }
}

/** `ids` giữ mã câu cũ sau khi lưu, để câu đang mở ra sửa không tự đóng lại. */
export function toForm(round, ids = []) {
  return {
    week: String(round.week),
    opensOn: round.opensOn,
    title: round.title ?? '',
    topic: round.topic ?? '',
    source: round.source ?? '',
    minutes: String(round.minutes ?? ''),
    questions: (round.questions ?? []).map((question, index) => ({
      id: ids[index] ?? newId(),
      type: question.type ?? '',
      text: question.text ?? '',
      options: LETTERS.map((_, at) => question.options?.[at] ?? ''),
      answer: question.answer ?? '',
      explanation: question.explanation ?? '',
      passage: question.passage ?? '',
    })),
    passages: { ...round.passages },
    inviteLine: round.inviteLine ?? '',
    mainButton: round.mainButton ?? 'EXAM',
    sessionAt: round.sessionAt ? round.sessionAt.slice(0, 16) : defaultSession(round.opensOn),
    noSession: !round.sessionAt,
    sessionUrl: round.sessionUrl ?? '',
    examId: round.examId ?? '',
    videoUrl: round.videoUrl ?? '',
    winner: round.winner ?? '',
  }
}

export function toContent(form) {
  const used = new Set(form.questions.map((question) => question.passage).filter(Boolean))
  return {
    questions: form.questions.map(({ type, text, options, answer, explanation, passage }) => ({
      type: type || null, text, options, answer, explanation, passage: passage || null,
    })),
    passages: Object.fromEntries(Object.entries(form.passages).filter(([key]) => used.has(key))),
  }
}

export function toRequest(form, published) {
  return {
    week: Number(form.week),
    opensOn: form.opensOn || null,
    title: form.title,
    topic: form.topic || null,
    source: form.source || null,
    minutes: form.minutes === '' ? null : Number(form.minutes),
    ...toContent(form),
    inviteLine: form.inviteLine || null,
    mainButton: form.mainButton,
    sessionAt: form.noSession ? null : form.sessionAt || null,
    noSession: form.noSession,
    sessionUrl: form.sessionUrl || null,
    examId: form.examId || null,
    videoUrl: form.videoUrl || null,
    published,
    winner: form.winner || null,
  }
}

/** Đổi ngày mở thì giờ buổi chữa đi theo, trừ khi đã đặt giờ riêng. */
export function changeOpensOn(form, opensOn) {
  const follows = !form.sessionAt || form.sessionAt === defaultSession(form.opensOn)
  // Tập đăng thêm giữa tuần dùng chung buổi chữa của tập thứ Hai nên mặc định không mở buổi riêng.
  const extra = Boolean(opensOn) && !isMonday(opensOn)
  const wasExtra = Boolean(form.opensOn) && !isMonday(form.opensOn)
  return { ...form, opensOn, sessionAt: follows ? defaultSession(opensOn) : form.sessionAt, noSession: extra === wasExtra ? form.noSession : extra }
}

export function getQuestionIssues(question, passages = {}) {
  const issues = []
  if (!question.text.trim()) issues.push('thiếu đề bài')
  const options = question.options.map((option) => option.trim().toLowerCase())
  if (options.some((option) => !option)) issues.push('thiếu lựa chọn')
  else if (new Set(options).size < 4) issues.push('có lựa chọn trùng nhau')
  if (!LETTERS.includes(question.answer)) issues.push('chưa chọn đáp án')
  if (!question.explanation.trim()) issues.push('thiếu lời giải')
  if (question.passage && !passages[question.passage]?.trim()) issues.push('bài đọc đang trống')
  return issues
}

const incompleteNumbers = (form) => form.questions
  .map((question, index) => (getQuestionIssues(question, form.passages).length ? index + 1 : 0)).filter(Boolean)

/** Những gì máy chủ chắc chắn từ chối, báo trước để khỏi mất công gửi. */
export function getSaveErrors(form, takenWeeks = []) {
  const errors = []
  const week = Number(form.week)
  if (form.week === '' || !Number.isInteger(week) || week < 0 || week > MAX_WEEK) errors.push(`Số tuần từ 0 đến ${MAX_WEEK}.`)
  else if (takenWeeks.includes(week)) errors.push(`Đã có tuần ${week}. Bạn chọn số khác hoặc mở tuần đó ra sửa.`)
  if (!form.opensOn) errors.push('Chọn ngày mở bài.')
  if (!form.title.trim()) errors.push('Điền tên tập.')
  if (form.minutes !== '' && !(Number.isInteger(Number(form.minutes)) && Number(form.minutes) >= 1 && Number(form.minutes) <= 120)) errors.push('Số phút từ 1 đến 120.')
  if (form.sessionUrl.trim() && !/^https:\/\/[^\s<>"]+$/.test(form.sessionUrl.trim())) errors.push('Đường vào phòng học phải bắt đầu bằng https://.')
  const count = form.questions.length
  if (count > MAX_QUESTIONS) errors.push(`Bài có tối đa ${MAX_QUESTIONS} câu, hiện có ${count} câu.`)
  const incomplete = incompleteNumbers(form)
  if (incomplete.length) errors.push(`Câu chưa đủ: ${incomplete.join(', ')}.`)
  return errors
}

/** `publishedExamIds` là null khi danh sách đề chưa tải được. */
export function getChecklist(form, { reviewed, publishedExamIds = null }) {
  const count = form.questions.length
  const incomplete = incompleteNumbers(form)
  const items = [
    { id: 'reviewed', ok: reviewed, label: 'Hai thầy cô đã soát từng đáp án' },
    {
      id: 'questions', ok: count > 0 && count <= MAX_QUESTIONS && !incomplete.length, label: 'Có câu hỏi, câu nào cũng đủ',
      detail: incomplete.length ? `Chưa đủ: câu ${incomplete.join(', ')}` : `Hiện có ${count} câu`,
    },
    { id: 'source', ok: Boolean(form.source.trim()), label: 'Đã ghi tên đề và nguồn' },
  ]
  if (form.mainButton === 'EXAM' || form.examId) {
    const open = Boolean(form.examId) && (!publishedExamIds || publishedExamIds.includes(form.examId))
    items.push({
      id: 'exam', ok: open, label: form.mainButton === 'EXAM' ? 'Nút “Thi trọn đề” đã có đề' : 'Đề thi trọn đang mở',
      detail: form.examId && !open ? 'Đề đã chọn không còn đăng, học sinh sẽ không thấy' : undefined,
    })
  }
  return items
}

/* ── Câu hỏi ── */

const CLOZE_TYPES = ['CLOZE_TEST', 'FILLIN_CLOZE']
export const isCloze = (type) => CLOZE_TYPES.includes(type)

const BLANK_TAIL = '[\\s*]*(?:_{2,}|…+|\\.{3,})'

/** Số của các chỗ trống trong bài đọc. Bài đọc hiểu cũng có "(1)" thường nên chỉ tính khi có gạch trống theo sau. */
export function getBlankNumbers(passage, type) {
  const pattern = new RegExp(`\\((\\d{1,2})\\)${isCloze(type) ? '' : BLANK_TAIL}`, 'g')
  return [...new Set([...String(passage ?? '').matchAll(pattern)].map((match) => Number(match[1])))]
}

function fillBlank(passage, number, answer) {
  return passage.replace(new RegExp(`\\(${number}\\)(?:${BLANK_TAIL})?`, 'g'), () => answer)
}

/** Bỏ "Question 13." ở đầu vì trang tự đánh số theo vị trí mới; định dạng còn lại giữ nguyên. */
export function dropQuestionLabel(text) {
  return String(text ?? '').replace(/^\s*(\*\*|__)?\s*(?:Question|Câu)\s*\d+\s*[.:)]?\s*(\*\*|__)?\s*/i,
    (_, open, close) => (open && !close ? open : ''))
}

/** Các câu của một đề theo đúng thứ tự gốc, trùng thứ tự máy chủ dùng khi thống kê. */
export function flattenExam(preview) {
  const byOrder = (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)
  return [...(preview?.parts ?? [])].sort(byOrder).flatMap((part, partIndex) =>
    [...(part.questions ?? [])].sort(byOrder).map((question, index) => ({
      id: question.id,
      number: question.orderIndex ?? index + 1,
      partId: part.id,
      partName: part.partName || `Phần ${partIndex + 1}`,
      type: part.partType ?? '',
      passageText: part.passageText?.trim() ? part.passageText : '',
      text: question.content ?? '',
      options: LETTERS.map((letter) => question[`opt${letter}`] ?? ''),
      answer: question.correctOpt?.trim() ?? '',
      explanation: question.explanation ?? '',
    })))
}

const fingerprint = (question) => JSON.stringify([question.options, question.answer])
export function isAlreadyAdded(question, form) {
  const passage = question.passageText ? `part-${question.partId}` : ''
  return form.questions.some((item) => item.passage === passage && fingerprint(item) === fingerprint(question))
}

/** Chép câu từ đề vào cuối bài. Chỗ trống trong bài đọc được đánh số theo vị trí mới của câu. */
export function addExamQuestions(form, picked) {
  const passages = { ...form.passages }
  const start = form.questions.length
  const inUse = new Set(form.questions.map((question) => question.passage))
  const added = picked.map((question) => ({
    id: newId(), type: question.type, text: question.text, options: [...question.options], answer: question.answer,
    explanation: question.explanation, passage: question.passageText ? `part-${question.partId}` : '',
  }))
  const originals = new Map(picked.map((question, index) => [question.number, start + index + 1]))
  for (const key of new Set(added.map((question) => question.passage).filter(Boolean))) {
    const members = picked.map((question, index) => ({ question, index })).filter(({ index }) => added[index].passage === key)
    const source = inUse.has(key) ? passages[key] : members[0].question.passageText
    const blanks = getBlankNumbers(source.replace(/\{\{q:(\d+)\}\}/g, '$1'), members[0].question.type)
    const map = new Map(members.filter(({ question }) => blanks.includes(question.number))
      .map(({ question, index }) => [question.number, start + index + 1]))
    passages[key] = renumberText(source.replace(/\{\{q:(\d+)\}\}/g, (_, number) => number), map)
    for (const { question, index } of members) {
      if (map.has(question.number)) {
        added[index].text = renumberText(added[index].text, map)
        added[index].explanation = renumberText(added[index].explanation, map)
      }
    }
  }
  added.forEach((question, index) => {
    const placeholder = (text) => text.replace(/\{\{q:(\d+)\}\}/g, (_, number) => originals.get(Number(number)) ?? number)
    question.text = dropQuestionLabel(placeholder(question.text))
    question.explanation = placeholder(question.explanation)
    if (!question.text.trim() && isCloze(question.type)) question.text = `Choose the best option for blank (${start + index + 1}).`
  })
  return { ...form, questions: [...form.questions, ...added], passages }
}

/** Đổi thứ tự hoặc bớt câu, kéo theo số của chỗ trống trong bài đọc. Câu bị bớt để lại đáp án đúng ở chỗ trống. */
export function arrangeQuestions(form, nextQuestions) {
  const passages = { ...form.passages }
  const position = new Map(nextQuestions.map((question, index) => [question.id, index + 1]))
  const maps = new Map()
  for (const key of new Set(form.questions.map((question) => question.passage).filter(Boolean))) {
    const members = form.questions.map((question, index) => ({ question, number: index + 1 })).filter(({ question }) => question.passage === key)
    if (!members.some(({ question }) => position.has(question.id))) continue
    let text = passages[key] ?? ''
    const blanks = getBlankNumbers(text, members[0].question.type)
    const map = new Map()
    for (const { question, number } of members) {
      if (!blanks.includes(number)) continue
      if (position.has(question.id)) map.set(number, position.get(question.id))
      else text = fillBlank(text, number, question.options[LETTERS.indexOf(question.answer)] || '……')
    }
    passages[key] = renumberText(text, map)
    maps.set(key, map)
  }
  const before = new Map(form.questions.map((question, index) => [question.id, index + 1]))
  const questions = nextQuestions.map((question) => {
    const map = maps.get(question.passage)
    if (!map?.has(before.get(question.id))) return question
    return { ...question, text: renumberText(question.text, map), explanation: renumberText(question.explanation, map) }
  })
  return { ...form, questions, passages }
}

export function moveQuestion(form, from, to) {
  if (to < 0 || to >= form.questions.length || from === to) return form
  const next = [...form.questions]
  next.splice(to, 0, ...next.splice(from, 1))
  return arrangeQuestions(form, next)
}

export const removeQuestion = (form, index) => arrangeQuestions(form, form.questions.filter((_, at) => at !== index))

/** Chỗ trống không có câu nào mang số đó, học sinh sẽ không biết điền vào đâu. */
export function getOrphanBlanks(form, key) {
  const members = form.questions.map((question, index) => ({ question, number: index + 1 })).filter(({ question }) => question.passage === key)
  if (!members.length) return []
  const numbers = members.map(({ number }) => number)
  return getBlankNumbers(form.passages[key], members[0].question.type).filter((number) => !numbers.includes(number))
}

export function shorten(text, max = 90) {
  const plain = toPlainText(text).replace(/\s+/g, ' ')
  return plain.length > max ? `${plain.slice(0, max).trimEnd()}…` : plain
}

/* ── Tệp lịch ── */

export function parseRoundsFile(text) {
  let rounds
  try {
    rounds = JSON.parse(String(text).replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('Tệp này không phải tệp lịch. Bạn chọn lại nhé.')
  }
  if (!Array.isArray(rounds) || !rounds.length) throw new Error('Tệp cần là một danh sách các tuần, có ít nhất một tuần.')
  if (rounds.length > MAX_WEEK) throw new Error(`Mỗi tệp tối đa ${MAX_WEEK} tuần.`)
  const wrong = rounds.findIndex((round) => !Number.isInteger(round?.week))
  if (wrong >= 0) throw new Error(`Mục thứ ${wrong + 1} trong tệp chưa có số tuần.`)
  const weeks = rounds.map((round) => round.week)
  const repeated = weeks.find((week, index) => weeks.indexOf(week) !== index)
  if (repeated !== undefined) throw new Error(`Tuần ${repeated} xuất hiện hai lần trong tệp.`)
  return rounds
}

/* ── Tin nhắn Zalo ── */

export const TEMPLATES = [
  { number: 1, label: 'Xác nhận chỗ', when: 'Ngay khi bạn giữ chỗ' },
  { number: 2, label: 'Nhắc làm đề', when: 'Thứ Bảy 20:00' },
  { number: 3, label: 'Sắp vào lớp', when: 'Một tiếng trước buổi chữa' },
  { number: 4, label: 'Cảm ơn, có dự', when: 'Sau buổi chữa' },
  { number: 5, label: 'Không dự', when: 'Hôm sau buổi chữa' },
  { number: 6, label: 'Gửi ba mẹ', when: 'Khi ba mẹ muốn xem kết quả' },
  { number: 7, label: 'Hỏi lại một lần', when: 'Ba ngày sau buổi chữa' },
]

export const ticketLink = (seat) => `${SITE}/ve#${seat.id}`
export const zaloLink = (phone) => `https://zalo.me/${String(phone).replace(/[^\d+]/g, '').replace(/^\+84/, '0')}`

/** Tên gọi là chữ cuối. Riêng "Anh" dễ thành đại từ nên lấy hai chữ: "Minh Anh". */
export function callName(fullName) {
  const words = String(fullName ?? '').trim().split(/\s+/)
  return words.slice(/^anh$/i.test(words.at(-1)) ? -2 : -1).join(' ')
}

/** "20:00 Chủ nhật" khi đúng lịch thường của tuần đó, còn lại nói rõ ngày để không ai vào nhầm buổi. */
function describeSession(seat, round) {
  const at = parseLocal(seat.sessionAt)
  if (!at) return null
  const usual = at.weekday === 0 && at.hour === 20 && at.minute === 0 &&
    (!round || seat.sessionAt.slice(0, 10) === closingDay(round.opensOn))
  const time = `${two(at.hour)}:${two(at.minute)} ${WEEKDAYS[at.weekday]}`
  return { usual, text: usual ? time : `${time} ngày ${at.day}/${at.month}` }
}

export function buildMessage(number, seat, round) {
  const name = callName(seat.name)
  const link = ticketLink(seat)
  const session = describeSession(seat, round)
  switch (number) {
    case 1: {
      const late = round && seat.createdAt?.slice(0, 16) >= `${closingDay(round.opensOn)}T18:00`
      const exam = !round?.examId ? 'Đường vào đây'
        : late ? 'Đề làm được từ bây giờ, đường vào đây'
          : 'Đề làm được từ bây giờ tới 18:00 Chủ nhật, đường vào đây'
      return [`Chào ${name}, thầy bên ICE nè. Em có một chỗ rồi.`, `${exam}: ${link}.`,
        session && `${session.text} thầy chữa đúng mấy câu em sai.`, 'Có gì cứ nhắn thầy.'].filter(Boolean).join(' ')
    }
    case 2:
      return [`${name} ơi, em làm đề chưa? Còn tới 18:00 mai.`,
        session && `Làm xong thì ${session.usual ? 'tối mai' : session.text} thầy chữa trúng bài của em luôn.`].filter(Boolean).join(' ')
    case 3:
      return `Một tiếng nữa thầy vào lớp. Đường vào: ${link}. Em để sẵn bài và cây bút nha.`
    case 4:
      return 'Cảm ơn em đã ngồi tới cuối. Em muốn tuần nào cũng được chữa như vầy thì nhắn “vào lớp”, thầy xếp chỗ. Chưa tính tới thì mai có bài mới, em cứ vào làm.'
    case 5:
      return 'Tối qua thầy đợi mà chưa thấy em. Không sao, Chủ nhật tuần này em rảnh thì thầy giữ lại chỗ cho em nha?'
    case 6:
      return `Chào anh chị, em là [tên thầy cô] bên ICE English. ${seat.name} vừa làm một đề tiếng Anh, tờ phiếu này ghi điểm và mấy dạng còn sai: [link]. Anh chị muốn biết lớp dạy thế nào thì mời vào xem một buổi thầy chữa đề, 20:00 Chủ nhật, online, miễn phí. Học phí là ${formatPrice(COURSE.price)} tới ngày thi. Anh chị cần hỏi gì cứ nhắn em.`
    case 7:
      return `${name} ơi, thầy hỏi lại một lần thôi: em còn vướng gì mà chưa vào lớp? Trả lời thiệt giúp thầy, để thầy sửa.`
    default:
      return ''
  }
}

/** Mẫu nên gửi lúc này; chỉ là gợi ý chọn sẵn. */
export function suggestTemplate(seat, sent, now) {
  const session = parseLocal(seat.sessionAt)
  const current = parseLocal(now)
  if (session && current.time >= session.time) {
    const after = seat.attended ? 4 : 5
    return sent.includes(after) ? 7 : after
  }
  if (!sent.includes(1) || !session) return 1
  return now.slice(0, 10) === seat.sessionAt.slice(0, 10) ? 3 : 2
}

/* ── Bài làm trong tuần ── */

export const countEntries = (stats) => stats?.questions?.[0]?.picks.reduce((sum, value) => sum + value, 0) ?? 0

const FEW = 5

/** Câu sai nhiều đứng đầu. Câu mới vài bạn làm xếp sau, vì một bạn sai đã thành 100%. */
export function rankQuestions(items = []) {
  return items.map((item) => ({ ...item, share: item.total ? item.wrong / item.total : 0, few: item.total < FEW }))
    .sort((a, b) => a.few - b.few || b.share - a.share || b.total - a.total || a.number - b.number)
}

/** Ba lớp đủ 20 bạn sớm nhất có buổi chữa riêng 30 phút. */
export function rankClasses(classes = []) {
  const reached = classes.filter((item) => item.reachedAt).sort((a, b) => a.reachedAt.localeCompare(b.reachedAt))
  const waiting = classes.filter((item) => !item.reachedAt).sort((a, b) => b.count - a.count)
  return [
    ...reached.map((item, index) => ({ ...item, place: index + 1, prize: index < CLASS_PRIZES, missing: 0 })),
    ...waiting.map((item) => ({ ...item, place: null, prize: false, missing: Math.max(0, CLASS_GOAL - item.count) })),
  ]
}

export function describeClass(item) {
  if (item.prize) return `Đủ ${CLASS_GOAL} bạn thứ ${item.place}, được chữa riêng 30 phút`
  if (item.place) return `Đủ ${CLASS_GOAL} bạn, đứng thứ ${item.place} nên hết suất chữa riêng`
  return `Còn thiếu ${item.missing} bạn`
}

export const TAKES_EXAM = [['YES', 'Có'], ['MAYBE', 'Đang tính'], ['NO', 'Không']]

/** Luôn làm tròn xuống, để 39,96% không hiện thành 40% ngay cạnh chữ "hụt 40%". */
export function formatPercent(value) {
  const scale = value < 0.01 ? 100 : 10
  return `${(Math.floor(value * 100 * scale + 1e-6) / scale).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%`
}

const describePicks = (picks) => [...LETTERS.map((letter, index) => `${letter} ${picks[index]}`), `bỏ trống ${picks[4]}`].join(', ')

function summarizeQuestions(items, questions) {
  return rankQuestions(items).filter((item) => item.wrong > 0).slice(0, 10).map((item, index) => {
    const text = questions?.[item.number - 1]?.text
    return `${index + 1}. Câu ${item.number}: ${item.wrong}/${item.total} bạn sai (${formatPercent(item.share)}), đáp án ${item.answer}. Chọn: ${describePicks(item.picks)}.${text ? `\n   ${shorten(text, 140)}` : ''}`
  })
}

/** Bản chữ thuần để dán vào Zalo cho thầy chữa bài. */
/** Từ mức này kế hoạch mới cho đọc con số trong video; ít hơn thì chỉ đọc tên trường. */
export const SAY_NUMBER_FROM = 30

/** Hạng của các trường trong một tập, kèm trường tự gõ và trường đang nghỉ, để đưa thẳng vào video sau. */
export function readSchools(stats, resting = null) {
  const all = stats?.schools ?? []
  const racing = all.filter((item) => item.school !== OTHER_SCHOOL && item.school !== resting)
  const ranked = racing.map((item) => ({ ...item, rank: 1 + racing.filter((other) => other.count > item.count).length }))
  const total = all.reduce((sum, item) => sum + item.count, 0)
  return {
    total, ranked, resting, restingCount: all.find((item) => item.school === resting)?.count ?? 0,
    others: all.find((item) => item.school === OTHER_SCHOOL)?.count ?? 0, typed: stats?.otherSchools ?? [],
    canSayNumbers: (ranked[0]?.count ?? 0) >= SAY_NUMBER_FROM,
  }
}

/** Câu đọc gợi ý cho video. Chỉ dùng số thật; ít người thì không nêu con số. */
export function suggestLine({ ranked, canSayNumbers }) {
  if (!ranked.length) return ''
  const first = ranked.filter((item) => item.rank === 1)
  if (first.length > 1) return `${first.map((item) => item.school).join(' và ')} đang bằng nhau. Trường nào vượt lên trước 18:00 Chủ nhật?`
  const second = ranked[1]
  if (!canSayNumbers) return `${first[0].school} đang đông nhất${second ? `, ${second.school} bám ngay sau` : ''}. Trường em ở đâu?`
  return `${first[0].school} dẫn đầu với ${first[0].count} bạn${second ? `, hơn ${second.school} ${first[0].count - second.count} bạn` : ''}. Trường nào đuổi kịp?`
}

/** Bảng trường dạng chữ để dán vào kịch bản hoặc nhóm chat. */
export function summarizeSchools(round, board, now) {
  const share = (count) => formatPercent(count / board.total)
  return [
    `Tập ${round.week}: ${round.title}`,
    `Tính tới ${formatMoment(now)}: ${board.total} bạn đã làm, đếm số bạn chứ không đếm điểm.`,
    ...board.ranked.map((item) => `${item.rank}. ${item.school}: ${item.count} bạn (${share(item.count)})`),
    board.restingCount > 0 && `${board.resting} (tập này nghỉ đua): ${board.restingCount} bạn`,
    board.others > 0 && `Trường khác: ${board.others} bạn${board.typed.length ? `, các bạn tự gõ: ${board.typed.map((item) => `${item.school} ${item.count}`).join(', ')}` : ''}`,
    suggestLine(board) && `Câu đọc gợi ý: ${suggestLine(board)}`,
  ].filter(Boolean).join('\n')
}

export function summarizeStats(round, stats, examQuestions) {
  const block = (title, lines) => (lines.length ? [title, ...lines].join('\n') : '')
  return [
    `Tuần ${round.week}: ${round.title}\n${countEntries(stats)} bạn đã làm bài của tuần.`,
    block('CÂU SAI NHIỀU, BÀI CỦA TUẦN', summarizeQuestions(stats.questions, round.questions)),
    block('CÂU SAI NHIỀU, ĐỀ THI TRỌN (số câu theo thứ tự gốc của đề)', summarizeQuestions(stats.examQuestions, examQuestions)),
    block('CÁC BẠN MUỐN HỎI', (stats.teacherQuestions ?? []).map((item) => `- ${item.question}`)),
    block('LỚP', rankClasses(stats.classes).map((item) => `- ${item.name}, ${item.school}: ${item.count} bạn. ${describeClass(item)}.`)),
    block('TRƯỜNG', (stats.schools ?? []).map((item) => `- ${item.school}: ${item.count} bạn`)),
  ].filter(Boolean).join('\n\n')
}

/* ── Số thứ Hai ── */

export const REPORT_COLUMNS = [
  { key: 'views', label: 'Lượt xem' },
  { key: 'visits', label: 'Vào web' },
  { key: 'started', label: 'Câu 1' },
  { key: 'scored', label: 'Có điểm' },
  { key: 'seats', label: 'Giữ chỗ' },
  { key: 'attended', label: 'Dự' },
  { key: 'students', label: 'Học viên' },
]

/** Mỗi bước đọc từ số bên trái sang số bên phải. `sample` là cỡ mẫu tối thiểu của số bên trái. */
export const REPORT_STEPS = [
  { from: 'views', to: 'visits', name: 'xem → vào web', goal: 0.001, sample: 50000, fix: 'Người xem chưa vào web. Sửa lời mời cuối video và đường dẫn.' },
  { from: 'visits', to: 'started', name: 'vào web → câu 1', goal: 0.4, sample: 300, fix: 'Vào web rồi mà chưa làm câu 1. Sửa phần đầu trang, để câu trong video hiện ra ngay.' },
  { from: 'started', to: 'scored', name: 'câu 1 → có điểm', goal: 0.45, sample: 100, fix: 'Làm câu 1 rồi bỏ dở. Xem lại độ dài và độ khó của những câu đầu.' },
  { from: 'scored', to: 'seats', name: 'có điểm → giữ chỗ', goal: 0.08, sample: 100, fix: 'Có điểm rồi mà chưa giữ chỗ. Sửa dòng lời mời và nút nổi bật ở trang kết quả.' },
  { from: 'seats', to: 'attended', name: 'giữ chỗ → dự', goal: 0.35, sample: 50, fix: 'Giữ chỗ rồi mà không vào buổi chữa. Sửa tin nhắc Zalo và giờ buổi chữa.' },
  { from: 'attended', to: 'students', name: 'dự → vào lớp', goal: 0.1, sample: 30, fix: 'Dự rồi mà chưa vào lớp. Sửa phần cuối buổi chữa và tin nhắn sau buổi.' },
]

/**
 * Đọc từ trái sang phải, dừng ở bước hụt đầu tiên; các bước sau để "later".
 * Trạng thái: ok, fail, few (chưa đủ mẫu), missing (chưa nhập lượt xem), later, running (tuần chưa hết).
 */
export function readReport(row, finished = true) {
  let failed = null
  const steps = REPORT_STEPS.map((step) => {
    const left = row[step.from]
    const rate = left ? row[step.to] / left : null
    let status
    if (!finished) status = 'running'
    else if (failed) status = 'later'
    else if (left == null) status = 'missing'
    else if (left < step.sample) status = 'few'
    else status = rate < step.goal ? 'fail' : 'ok'
    const result = { ...step, rate, status }
    if (status === 'fail') failed = result
    return result
  })
  return { steps, failed, verdict: describeVerdict(steps, failed, finished) }
}

function describeVerdict(steps, failed, finished) {
  if (!finished) return 'Tuần chưa hết nên chưa kết luận. Đọc vào thứ Hai tới.'
  if (failed) return `Sửa bước ${failed.name}: đạt ${formatPercent(failed.rate)}, cần ${formatPercent(failed.goal)}. ${failed.fix}`
  const unsure = steps.filter((step) => step.status !== 'ok')
  if (!unsure.length) return 'Cả sáu bước đều đạt.'
  const few = unsure.filter((step) => step.status === 'few').map((step) => step.name)
  return [
    unsure.some((step) => step.status === 'missing') && 'Chưa nhập lượt xem.',
    few.length && `Chưa đủ mẫu để kết luận ở bước ${few.join(', ')}.`,
    unsure.length < steps.length && 'Các bước còn lại đều đạt.',
  ].filter(Boolean).join(' ')
}

/** Tuần xếp mới trước. Tuần mới nhất chỉ xong khi đã đủ bảy ngày; các tuần trước đã có tuần sau nối tiếp. */
export const isWeekFinished = (rows, index, today) => index > 0 || today >= addDays(rows[index].opensOn, 7)

/* ── Đã nhắn mẫu nào ── */

const SENT_KEY = 'ice-campaign-zalo'

export function readSent() {
  try {
    const saved = JSON.parse(localStorage.getItem(SENT_KEY) || '{}')
    return Object.fromEntries(Object.entries(saved).filter(([, numbers]) => Array.isArray(numbers)))
  } catch {
    return {}
  }
}

/** Chỉ lưu mã vé và số thứ tự mẫu, không lưu tên hay số điện thoại. */
export function writeSent(sent) {
  try { localStorage.setItem(SENT_KEY, JSON.stringify(sent)) } catch { /* Trình duyệt chặn lưu thì chỉ nhớ tới khi đóng trang. */ }
}

export function toggleSent(sent, seatId, number, on) {
  const numbers = (sent[seatId] ?? []).filter((item) => item !== number)
  return { ...sent, [seatId]: on ? [...numbers, number].sort((a, b) => a - b) : numbers }
}

/** Vé đã xóa thì quên luôn. */
export const pruneSent = (sent, seats) => {
  const known = new Set(seats.map((seat) => seat.id))
  return Object.fromEntries(Object.entries(sent).filter(([id, numbers]) => known.has(id) && numbers.length))
}
