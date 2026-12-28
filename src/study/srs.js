import { EXAM_DAY, toDay } from './dates.js'

/** Khoảng cách giữa các lần gặp lại, tính bằng ngày. Nhớ thêm một lần thì khoảng cách dài ra. */
export const INTERVALS = [1, 3, 7, 16, 35, 80]
/** Từ nấc này (đã nhớ qua một tuần) thì tính là đã thuộc. */
export const KNOWN_STAGE = 3
/** Câu sai làm đúng tới nấc này thì coi như đã sửa xong. */
export const FIXED_STAGE = 4

const spread = (key) => [...String(key)].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 997, 7) % 12

/** Ngày gặp lại. Hẹn rơi sau kỳ thi thì kéo về hai tuần cuối, rải ra cho đỡ dồn. */
export function nextDue(stage, day, key = '', examDay = EXAM_DAY) {
  const due = day + INTERVALS[Math.max(1, Math.min(stage, INTERVALS.length)) - 1]
  const lastCall = examDay - 2 - spread(key)
  return due > lastCall && lastCall > day ? lastCall : due
}

/**
 * Kết quả một lần ôn: đúng thì lên một nấc, sai thì học lại từ đầu vào ngày mai. Làm đúng khi chưa tới hạn thì giữ
 * nguyên lịch, vì nhớ lâu là nhớ cách ngày; nếu không, làm đi làm lại trong một buổi là câu sai biến khỏi sổ.
 */
export function reviewed(item, correct, { key = '', day = toDay(), now = Date.now() } = {}) {
  if (correct && (item.due ?? 0) > day) return { ...item, n: (item.n ?? 0) + 1, upd: now }
  const stage = correct ? Math.min((item.s ?? 0) + 1, INTERVALS.length) : 0
  return { ...item, s: stage, n: (item.n ?? 0) + 1, due: correct ? nextDue(stage, day, key) : day + 1, upd: now }
}

export const liveEntries = (items) => Object.entries(items ?? {}).filter(([, item]) => !item.del)

export function getDue(items, day = toDay()) {
  return liveEntries(items)
    .filter(([, item]) => (item.due ?? 0) <= day)
    .sort(([, a], [, b]) => (a.due ?? 0) - (b.due ?? 0) || (a.s ?? 0) - (b.s ?? 0))
}

export function getStats(items, day = toDay()) {
  const entries = liveEntries(items)
  return {
    total: entries.length,
    due: entries.filter(([, item]) => (item.due ?? 0) <= day).length,
    known: entries.filter(([, item]) => (item.s ?? 0) >= KNOWN_STAGE).length,
    nextDue: entries.reduce((soonest, [, item]) => (item.due > day ? Math.min(soonest, item.due) : soonest), Infinity),
  }
}
