// Gộp hai bản dữ liệu tự học (máy này và máy khác, hoặc lúc còn là khách và tài khoản vừa đăng nhập).
// Mỗi mục giữ bản sửa sau cùng nên học trên điện thoại rồi mở máy tính không mất gì.
export const KINDS = ['words', 'mistakes', 'progress']

const DAY = 86400000
const TOMBSTONE_DAYS = 60
const MAX_WORDS = 4000
// Máy chủ nhận tối đa 400.000 ký tự cho sổ từ. Gần đầy thì bỏ bớt câu ví dụ của từ tự lưu đã thuộc, không bỏ từ.
const MAX_WORD_CHARS = 370000
const MAX_MISTAKES = 150
const MAX_HISTORY = 300
const MAX_DAYS = 400

export const emptyDoc = (kind) => ({
  words: { items: {} },
  mistakes: { items: {}, passages: {} },
  progress: { history: {}, days: {}, goal: null, climb: null, read: null },
})[kind]

function mergeItems(a = {}, b = {}) {
  const merged = { ...a }
  for (const [key, item] of Object.entries(b)) {
    if (!merged[key] || (item.upd ?? 0) > (merged[key].upd ?? 0)) merged[key] = item
  }
  return merged
}

/** Bỏ dấu vết của mục đã xóa từ lâu và giới hạn số mục để dữ liệu luôn gọn. */
function trimItems(items, limit, now) {
  const kept = Object.entries(items).filter(([, item]) => !item.del || now - (item.upd ?? 0) < TOMBSTONE_DAYS * DAY)
  const live = kept.filter(([, item]) => !item.del)
  if (live.length <= limit) return Object.fromEntries(kept)
  // Đầy thì bỏ mục đã thuộc nhất và lâu không đụng tới.
  const drop = new Set(live
    .sort(([, a], [, b]) => (b.s ?? 0) - (a.s ?? 0) || (a.upd ?? 0) - (b.upd ?? 0))
    .slice(0, live.length - limit).map(([key]) => key))
  return Object.fromEntries(kept.filter(([key]) => !drop.has(key)))
}

function mergeDays(a = {}, b = {}) {
  const merged = { ...a }
  for (const [key, counts] of Object.entries(b)) {
    const current = merged[key] ?? {}
    merged[key] = Object.fromEntries([...new Set([...Object.keys(current), ...Object.keys(counts)])]
      .map((name) => [name, Math.max(current[name] ?? 0, counts[name] ?? 0)]))
  }
  return merged
}

/** Bỏ câu ví dụ của những từ thuộc nhất cho tới khi sổ từ vừa chỗ. Từ trong kho chỉ lưu lịch ôn nên luôn nhẹ. */
function slimWords(items) {
  const entries = Object.entries(items)
  if (entries.length < 900) return items
  let extra = JSON.stringify(items).length - MAX_WORD_CHARS
  if (extra <= 0) return items
  const slim = { ...items }
  for (const [key, item] of entries.filter(([, entry]) => entry.e || entry.t).sort(([, a], [, b]) => (b.s ?? 0) - (a.s ?? 0) || (a.upd ?? 0) - (b.upd ?? 0))) {
    if (extra <= 0) break
    const { e = '', t = '', ...rest } = item
    slim[key] = rest
    extra -= e.length + t.length + 12
  }
  return slim
}

/** Hành trình leo núi: cờ và núi vượt cấp thì cộng dồn, kỷ lục lấy số cao hơn, nhịp học theo lần chọn sau cùng. */
function mergeClimb(a, b) {
  if (!a || !b) return a ?? b ?? null
  const late = (b.upd ?? 0) > (a.upd ?? 0) ? b : a
  const flags = { ...a.flags }
  for (const [id, day] of Object.entries(b.flags ?? {})) flags[id] = Math.min(flags[id] ?? day, day)
  return {
    ...a, ...b, ...late,
    flags,
    skip: [...new Set([...(a.skip ?? []), ...(b.skip ?? [])])].sort((x, y) => x - y),
    best: Math.max(a.best ?? 0, b.best ?? 0),
  }
}

const mergeMax = (a = {}, b = {}) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((key) => [key, Math.max(a[key] ?? 0, b[key] ?? 0)]))

/** Chuyến tàu đọc hiểu: bài đọc ở máy nào cũng tính, mỗi bài giữ lần làm tốt nhất; kỷ lục và số lần dính bẫy lấy số cao hơn. */
function mergeRead(a, b) {
  if (!a || !b) return a ?? b ?? null
  const done = { ...a.done }
  for (const [id, item] of Object.entries(b.done ?? {})) {
    const other = done[id]
    const [best, rest] = other && (other.s ?? 0) * 100 + (other.r ?? 0) >= (item.s ?? 0) * 100 + (item.r ?? 0) ? [other, item] : [item, other]
    done[id] = { ...best, at: Math.min(best.at ?? Infinity, rest?.at ?? Infinity) }
  }
  return {
    ...a, ...b, ...((b.upd ?? 0) > (a.upd ?? 0) ? b : a),
    done,
    traps: mergeMax(a.traps, b.traps),
    fixed: mergeMax(a.fixed, b.fixed),
    best: Math.max(a.best ?? 0, b.best ?? 0),
    cards: Math.max(a.cards ?? 0, b.cards ?? 0),
  }
}

const newest = (entries, limit, rank) => Object.fromEntries(
  entries.length <= limit ? entries : entries.sort((x, y) => rank(y) - rank(x)).slice(0, limit),
)

export function tidyDoc(kind, doc, now = Date.now()) {
  if (kind === 'words') return { items: slimWords(trimItems(doc.items ?? {}, MAX_WORDS, now)) }
  if (kind === 'mistakes') {
    const items = trimItems(doc.items ?? {}, MAX_MISTAKES, now)
    const used = new Set(Object.values(items).filter((item) => !item.del).map((item) => item.pid).filter(Boolean))
    return { items, passages: Object.fromEntries(Object.entries(doc.passages ?? {}).filter(([id]) => used.has(id))) }
  }
  return {
    history: newest(Object.entries(doc.history ?? {}), MAX_HISTORY, ([, item]) => item.at ?? 0),
    days: newest(Object.entries(doc.days ?? {}), MAX_DAYS, ([key]) => Date.parse(key)),
    goal: doc.goal ?? null,
    climb: doc.climb ?? null,
    read: doc.read ?? null,
  }
}

export function mergeDocs(kind, a, b, now = Date.now()) {
  if (kind === 'words') return tidyDoc(kind, { items: mergeItems(a.items, b.items) }, now)
  if (kind === 'mistakes') {
    return tidyDoc(kind, { items: mergeItems(a.items, b.items), passages: { ...a.passages, ...b.passages } }, now)
  }
  const goal = !a.goal || (b.goal?.upd ?? 0) > (a.goal.upd ?? 0) ? b.goal ?? a.goal : a.goal
  return tidyDoc(kind, { history: { ...a.history, ...b.history }, days: mergeDays(a.days, b.days), goal, climb: mergeClimb(a.climb, b.climb), read: mergeRead(a.read, b.read) }, now)
}
