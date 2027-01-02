// Chuyến tàu đọc hiểu: đọc một từ, tàu chạy 200 mét, từ ga Dĩ An ra ga Hà Nội rồi rẽ xuống Hải Phòng, theo đúng cây số của đường sắt thật.
// Mọi con số tính lại từ danh sách bài đã đọc, không lưu riêng, nên đổi máy hay gộp dữ liệu không bao giờ lệch.
import { READINGS } from '../content/reading/catalog.js'

/** Ba mức đầu mỗi unit đều có. Mức D đứng riêng: câu dài và chữ khó ngang đề thi, một bài 8 câu với một bài 10 câu là trọn phần đọc hiểu của một đề. */
export const LEVELS = {
  A: { label: 'Dễ' },
  B: { label: 'Vừa' },
  C: { label: 'Khó' },
  D: { label: 'Như đề thật' },
}

/** Mốc nên đạt trong phòng thi. `questions` là danh sách câu hỏi hoặc số câu. */
export function getMinutes({ questions }) {
  const count = questions.length ?? questions
  if (count >= 10) return 15
  return count >= 8 ? 10 : 6
}

/** Tám kiểu đáp án nhiễu hay gặp. Câu sai nào trong kho bài cũng được gắn một kiểu. */
export const TRAPS = {
  chep: { name: 'Chép chữ', text: 'Bê nguyên chữ trong bài nhưng nói chuyện khác.', tip: 'Thấy chữ quen thì đọc lại cả câu chứa nó, đừng chọn vội.' },
  nguoc: { name: 'Nói ngược', text: 'Đúng chuyện nhưng đảo chiều: có thành không, tăng thành giảm.', tip: 'Tìm few, little, not, less, unless. Một chữ nhỏ là đổi cả câu.' },
  qua: { name: 'Nói quá', text: 'Bài nói một phần, đáp án nói tất cả.', tip: 'Gặp all, every, always, only, never thì đòi bằng chứng mạnh y như vậy.' },
  them: { name: 'Tự thêm', text: 'Nghe rất hợp lý nhưng bài không hề nói.', tip: 'Không chỉ được vào câu nào trong bài thì bỏ.' },
  lac: { name: 'Lạc chỗ', text: 'Có trong bài, nhưng là chuyện của người khác, lúc khác, đoạn khác.', tip: 'Đọc lại câu hỏi xem nó hỏi ai, khi nào, đoạn nào.' },
  hep: { name: 'Nhìn hẹp', text: 'Chỉ đúng với một đoạn hay một chi tiết.', tip: 'Ý chính và nhan đề phải che được mọi đoạn.' },
  nghia: { name: 'Nghĩa quen', text: 'Lấy nghĩa hay gặp của từ, không phải nghĩa trong câu này.', tip: 'Thay từng đáp án vào câu rồi đọc cả câu.' },
  gan: { name: 'Thấy gần là chọn', text: 'Chọn danh từ đứng gần nhất hoặc chữ trông giống nhất.', tip: 'Thay vào chỗ của it, they, this rồi đọc thử xem có xuôi không.' },
}

/** Ga thật trên tuyến Bắc Nam và tuyến Hà Nội, Hải Phòng. `km` tính từ ga Hà Nội, `branch` là ga nằm trên tuyến rẽ. */
export const STATIONS = [
  { id: 'di-an', name: 'Dĩ An', km: 1707 },
  { id: 'binh-thuan', name: 'Bình Thuận', km: 1551 },
  { id: 'thap-cham', name: 'Tháp Chàm', km: 1408 },
  { id: 'nha-trang', name: 'Nha Trang', km: 1315 },
  { id: 'tuy-hoa', name: 'Tuy Hòa', km: 1198 },
  { id: 'dieu-tri', name: 'Diêu Trì', km: 1096 },
  { id: 'quang-ngai', name: 'Quảng Ngãi', km: 928 },
  { id: 'da-nang', name: 'Đà Nẵng', km: 791 },
  { id: 'hue', name: 'Huế', km: 688 },
  { id: 'dong-hoi', name: 'Đồng Hới', km: 522 },
  { id: 'vinh', name: 'Vinh', km: 319 },
  { id: 'ninh-binh', name: 'Ninh Bình', km: 115 },
  { id: 'ha-noi', name: 'Hà Nội', km: 0 },
  { id: 'hai-phong', name: 'Hải Phòng', km: 102, branch: true },
].map((station, index, all) => ({ ...station, at: all[0].km + (station.branch ? station.km : -station.km) }))

export const readingPath = (id) => `/doc-hieu/${encodeURIComponent(id)}`
export const formatKm = (value) => `${Math.round(value).toLocaleString('vi-VN')} km`

export const TRIP_KM = STATIONS.at(-1).at
const KM_PER_WORD = 0.2
export const toKm = (words) => Math.round(words * KM_PER_WORD)

const WORDS_OF = new Map(READINGS.map(({ id, words }) => [id, words]))

/** Đang ở đâu trên đường ray. Mỗi bài tính một lần, đọc lại không cộng thêm. */
export function getJourney(read) {
  const done = read?.done ?? {}
  const words = Object.entries(done).reduce((sum, [id, item]) => sum + (WORDS_OF.get(id) ?? item.w ?? 0), 0)
  const km = Math.min(TRIP_KM, toKm(words))
  const passed = STATIONS.filter((station) => station.at <= km)
  const next = STATIONS.find((station) => station.at > km) ?? null
  return { words, km, station: passed.at(-1), next, left: next ? next.at - km : 0, passed, share: km / TRIP_KM, count: Object.keys(done).length }
}

/** Những ga tàu vừa đi qua giữa hai lần đọc. */
export const getNewStations = (before, after) => STATIONS.filter((station) => station.at > before.km && station.at <= after.km)

/** Một sao khi đọc xong, hai sao khi đúng từ 60% ngay lần đầu, ba sao khi đúng từ 80% và chỉ được bằng chứng. */
export function getStars({ right, total, proofs = 0, proven = 0 }) {
  const share = total ? right / total : 0
  if (share >= 0.8 && proven >= proofs) return 3
  return share >= 0.6 ? 2 : 1
}

const LEVEL_ORDER = ['A', 'B', 'C', 'D']
// Ba bài mở màn: chuyện lạ, chữ dễ, đọc xong là muốn kể lại.
const FIRST_PICKS = ['ketchup-tung-la-nuoc-mam', 'noi-so-bao-chi-dung-len', 'nguoi-tao-tieng-dong']

/** Mức vừa sức lúc này, nhìn từ ba bài gần nhất. */
export function getLevel(read) {
  const recent = Object.entries(read?.done ?? {}).filter(([id]) => WORDS_OF.has(id)).sort(([, a], [, b]) => (b.at ?? 0) - (a.at ?? 0) || (b.t ?? 0) - (a.t ?? 0)).slice(0, 3)
  if (!recent.length) return 'A'
  const level = READINGS.find(({ id }) => id === recent[0][0]).level
  const share = recent.reduce((sum, [, item]) => sum + item.r, 0) / recent.reduce((sum, [, item]) => sum + item.n, 0)
  const index = LEVEL_ORDER.indexOf(level)
  return LEVEL_ORDER[Math.max(0, Math.min(3, index + (share >= 0.8 ? 1 : share < 0.5 ? -1 : 0)))]
}

/**
 * Ba bài gợi ý: vừa sức, đổi chủ đề, thử sức. Chưa đọc bài nào thì là ba chuyện lạ dễ đọc.
 * Trả về `[{ reading, reason }]`, hết bài mới thì gợi ý đọc lại bài ít sao nhất.
 */
export function getPicks(read) {
  const done = read?.done ?? {}
  const fresh = READINGS.filter(({ id }) => !done[id])
  if (!Object.keys(done).some((id) => WORDS_OF.has(id))) return FIRST_PICKS.map((id) => ({ reading: READINGS.find((item) => item.id === id), reason: 'Chuyện lạ, chữ dễ' }))
  if (!fresh.length) {
    return [...READINGS].sort((a, b) => done[a.id].s - done[b.id].s || (done[a.id].at ?? 0) - (done[b.id].at ?? 0)).slice(0, 3)
      .map((reading) => ({ reading, reason: done[reading.id].s < 3 ? `Mới ${done[reading.id].s} sao, lấy nốt nhé` : 'Đọc lại cho nhớ' }))
  }
  const level = getLevel(read)
  // Hết bài đúng mức thì lùi xuống mức gần nhất còn bài.
  const fit = LEVEL_ORDER.slice(0, LEVEL_ORDER.indexOf(level) + 1).reverse().find((item) => fresh.some((reading) => reading.level === item))
  const last = Object.entries(done).filter(([id]) => WORDS_OF.has(id)).sort(([, a], [, b]) => (b.at ?? 0) - (a.at ?? 0) || (b.t ?? 0) - (a.t ?? 0))[0]
  const lastUnit = READINGS.find(({ id }) => id === last[0]).unit
  const unitsRead = new Set(READINGS.filter(({ id }) => done[id]).map(({ unit }) => unit))
  const picks = []
  const take = (test, reason) => {
    const reading = fresh.find((item) => !picks.some((pick) => pick.reading === item) && test(item))
    if (reading) picks.push({ reading, reason })
  }
  take((item) => item.level === fit && item.unit > lastUnit, 'Vừa sức em')
  if (!picks.length) take((item) => item.level === fit, 'Vừa sức em')
  take((item) => !unitsRead.has(item.unit) && LEVEL_ORDER.indexOf(item.level) < 2 && item.unit !== picks[0]?.reading.unit, 'Chủ đề mới')
  take((item) => LEVEL_ORDER.indexOf(item.level) > LEVEL_ORDER.indexOf(level), 'Thử sức')
  while (picks.length < 3 && picks.length < fresh.length) take(() => true, 'Chưa đọc')
  return picks
}

const REAL = READINGS.filter(({ level }) => level === 'D')
const LONG = REAL.filter(({ questions }) => questions === 10)
/** Bài khó ngang đề thi đi theo cặp: bài 8 câu rồi bài 10 câu là trọn phần đọc hiểu của một đề. */
export const REAL_PAIRS = REAL.filter(({ questions }) => questions === 8).map((short, index) => [short, LONG[index]])

/**
 * Bài còn lại trong cặp và kết quả gộp của hai bài, lấy lần làm tốt nhất. Trả về `null` nếu bài không thuộc cặp nào.
 * `seconds` bằng 0 khi có bài làm từ hồi chưa lưu thời gian.
 */
export function getPair(read, id) {
  const pair = REAL_PAIRS.find((items) => items.some((item) => item.id === id))
  if (!pair) return null
  const runs = pair.map((item) => read?.done?.[item.id])
  const sum = (key) => runs.reduce((total, run) => total + (run?.[key] ?? 0), 0)
  return {
    other: pair.find((item) => item.id !== id),
    full: runs.every(Boolean),
    right: sum('r'),
    total: pair.reduce((count, { questions }) => count + questions, 0),
    minutes: pair.reduce((count, item) => count + getMinutes(item), 0),
    seconds: runs.every((run) => run?.c) ? sum('c') : 0,
    fresh: REAL_PAIRS.find((items) => items.every((item) => !read?.done?.[item.id]))?.[0] ?? null,
  }
}

/** Mốc bạn gửi kèm trong link thách đấu `?thach=`. Link bị sửa tay thì coi như không có. */
export function readDare(search, max) {
  const score = Number(new URLSearchParams(search).get('thach'))
  return Number.isInteger(score) && score > 0 && score <= max ? score : 0
}

/**
 * Hồ sơ bẫy: kiểu nào em hay dính nhất, đã trừ số lần em luyện gỡ được.
 * `top` là `null` khi chưa đủ dữ liệu để nói chắc.
 */
export function getTrapProfile(read) {
  const rows = Object.keys(TRAPS).map((id) => {
    const count = read?.traps?.[id] ?? 0
    return { id, ...TRAPS[id], count, left: Math.max(0, count - (read?.fixed?.[id] ?? 0)) }
  }).sort((a, b) => b.left - a.left || b.count - a.count)
  const total = rows.reduce((sum, row) => sum + row.count, 0)
  return { rows, total, top: total >= 3 && rows[0].left > rows[1].left ? rows[0] : null }
}

export const drillPath = (trap) => `/doc-hieu/go-bay/${trap}`

const isWhole = ({ kind, stem }) => kind === 'y-chinh' || (['tom-tat', 'muc-dich'].includes(kind) && !/paragraph \d/.test(stem))

/** Phần bài vừa đủ để trả lời một câu. Câu hỏi về cả bài thì trả về rỗng, lúc đó chỉ cần ý từng đoạn. */
export function getContext(reading, question) {
  const quote = getQuote(reading, question)
  if (quote.length && question.proof.every(([p, s]) => quote.some(([a, b]) => a === p && b === s))) return { quote }
  if (isWhole(question)) return {}
  // Từ được hỏi và câu chứng minh có khi nằm ở hai đoạn liền nhau, nên hiện cả hai.
  const named = question.stem.match(/paragraph (\d)/)?.[1]
  return { parts: [...new Set([...(named ? [named - 1] : []), ...question.proof.map(([p]) => p)])].sort((x, y) => x - y) }
}

/** Câu hỏi có đáp án gài đúng kiểu bẫy này và trả lời được mà không phải đọc lại cả bài. */
export const getTrapQuestions = (reading, trap) => reading.questions.filter(({ kind, stem, options }) => (
  options.some(([, code]) => code === trap)
  && !options.some(([text]) => /^Paragraph \d/.test(text))
  && (!['khong-nhac-den', 'vi-tri'].includes(kind) || /paragraph \d/.test(stem))
))

/** Tách câu có `{từ gạch chân}` và `[I]` thành từng mảnh để vẽ. */
export function toPieces(text) {
  return text.split(/(\{[^}]*\}|\[(?:I|II|III|IV)\])/).filter(Boolean).map((piece) => (
    piece[0] === '{' ? { text: piece.slice(1, -1), mark: true } : piece[0] === '[' ? { text: piece, slot: true } : { text: piece }
  ))
}
export const toPlain = (text) => text.replace(/[{}]/g, '').replace(/\[(I|II|III|IV)\]\s*/g, '')

/**
 * Câu chứa chữ gạch chân mà câu hỏi đang nhắc tới, hiện ngay trên các đáp án để khỏi cuộn đi tìm.
 * Câu hỏi về it, they, this thì kèm luôn câu đứng trước, vì từ cần tìm thường nằm ở đó.
 */
export function getQuote(reading, { kind, stem }) {
  if (!['dong-nghia', 'trai-nghia', 'quy-chieu', 'dien-dat-lai'].includes(kind)) return []
  const p = (Number(stem.match(/paragraph (\d)/)?.[1]) || reading.paragraphs.length) - 1
  const { lines } = reading.paragraphs[p]
  const word = stem.match(/^The (?:word|phrase) (.+?),? in /)?.[1]
  const found = lines.findIndex(([english]) => (word ? english.includes(`{${word}}`) : /\{[^}]{25,}\}/.test(english)))
  const s = found < 0 ? lines.length - 1 : found
  return kind === 'quy-chieu' && s > 0 ? [[p, s - 1], [p, s]] : [[p, s]]
}

/** Từ nên lưu của bài, câu ví dụ lấy thẳng trong bài. */
export const getWords = (reading) => reading.vocab.map(([topic, word, pos, phonetic, meaning, p, s]) => {
  const [english, vietnamese] = reading.paragraphs[p].lines[s]
  return { id: `${topic}:${word}`, topic, word, pos, phonetic, meaning, exampleSentence: toPlain(english), exampleSentenceTranslate: vietnamese }
})

/** "7 phút 5 giây" */
export function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60)
  return [minutes && `${minutes} phút`, (seconds % 60 || !minutes) && `${seconds % 60} giây`].filter(Boolean).join(' ')
}

// Bài đang làm dở nằm trên máy này, không gửi đi đâu. Để quá ba ngày thì thôi, lúc đó đọc lại từ đầu tốt hơn.
const RUN_KEY = 'ice-bai-doc-dang-lam'
const RUN_LIFE = 3 * 86400000

export function loadRun(id, now = Date.now()) {
  try {
    const run = JSON.parse(localStorage.getItem(RUN_KEY))
    return run && (!id || run.id === id) && now - run.time < RUN_LIFE ? run : null
  } catch {
    return null
  }
}
export function saveRun(run) {
  try {
    if (run) localStorage.setItem(RUN_KEY, JSON.stringify({ ...run, time: Date.now() }))
    else localStorage.removeItem(RUN_KEY)
  } catch { /* Máy chặn lưu trữ thì chỉ mất phần làm tiếp, bài vẫn đọc bình thường. */ }
}
