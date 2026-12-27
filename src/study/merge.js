// Gộp hai bản dữ liệu tự học (máy này và máy khác, hoặc lúc còn là khách và tài khoản vừa đăng nhập).
// Mỗi mục giữ bản sửa sau cùng nên học trên điện thoại rồi mở máy tính không mất gì.
export const KINDS = ['words', 'mistakes', 'progress']

const DAY = 86400000
const TOMBSTONE_DAYS = 60
const MAX_WORDS = 1200
const MAX_MISTAKES = 150
const MAX_HISTORY = 300
const MAX_DAYS = 400

export const emptyDoc = (kind) => ({
  words: { items: {} },
  mistakes: { items: {}, passages: {} },
  progress: { history: {}, days: {}, goal: null },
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

const newest = (entries, limit, rank) => Object.fromEntries(
  entries.length <= limit ? entries : entries.sort((x, y) => rank(y) - rank(x)).slice(0, limit),
)

export function tidyDoc(kind, doc, now = Date.now()) {
  if (kind === 'words') return { items: trimItems(doc.items ?? {}, MAX_WORDS, now) }
  if (kind === 'mistakes') {
    const items = trimItems(doc.items ?? {}, MAX_MISTAKES, now)
    const used = new Set(Object.values(items).filter((item) => !item.del).map((item) => item.pid).filter(Boolean))
    return { items, passages: Object.fromEntries(Object.entries(doc.passages ?? {}).filter(([id]) => used.has(id))) }
  }
  return {
    history: newest(Object.entries(doc.history ?? {}), MAX_HISTORY, ([, item]) => item.at ?? 0),
    days: newest(Object.entries(doc.days ?? {}), MAX_DAYS, ([key]) => Date.parse(key)),
    goal: doc.goal ?? null,
  }
}

export function mergeDocs(kind, a, b, now = Date.now()) {
  if (kind === 'words') return tidyDoc(kind, { items: mergeItems(a.items, b.items) }, now)
  if (kind === 'mistakes') {
    return tidyDoc(kind, { items: mergeItems(a.items, b.items), passages: { ...a.passages, ...b.passages } }, now)
  }
  const goal = !a.goal || (b.goal?.upd ?? 0) > (a.goal.upd ?? 0) ? b.goal ?? a.goal : a.goal
  return tidyDoc(kind, { history: { ...a.history, ...b.history }, days: mergeDays(a.days, b.days), goal }, now)
}
