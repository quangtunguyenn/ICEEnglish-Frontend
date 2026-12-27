// Giờ từ máy chủ là giờ Việt Nam không kèm múi giờ ("2027-01-03T20:00:00"). Đọc từng phần để máy đặt sai
// múi giờ vẫn hiện đúng giờ học.
const DAYS = ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy']
const VIETNAM_OFFSET = 7 * 3600000
const pad = (value) => String(value).padStart(2, '0')

export function parseLocal(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(value ?? '')
  if (!match) return null
  const [year, month, day, hour = 0, minute = 0] = match.slice(1).map((part) => Number(part ?? 0))
  return { year, month, day, hour, minute, weekday: DAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()], ms: Date.UTC(year, month - 1, day, hour, minute) - VIETNAM_OFFSET }
}

/** "20:00 Chủ nhật 03/01" */
export function formatSession(value) {
  const at = parseLocal(value)
  return at ? `${pad(at.hour)}:${pad(at.minute)} ${at.weekday} ${pad(at.day)}/${pad(at.month)}` : ''
}

export function formatDay(value) {
  const at = parseLocal(value)
  return at ? `${at.weekday} ${pad(at.day)}/${pad(at.month)}` : ''
}

export const isPast = (value, now = Date.now()) => (parseLocal(value)?.ms ?? Infinity) <= now

const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '')

/** Google Calendar mở được trên mọi máy, không cần tải tệp. */
export function getCalendarUrl({ title, details, startsAt, minutes = 60 }) {
  const at = parseLocal(startsAt)
  if (!at) return ''
  const params = new URLSearchParams({ action: 'TEMPLATE', text: title, details, dates: `${stamp(at.ms)}/${stamp(at.ms + minutes * 60000)}` })
  return `https://calendar.google.com/calendar/render?${params}`
}
