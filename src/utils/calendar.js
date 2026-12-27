import { SITE_URL } from './seo.js'

const pad = (value) => String(value).padStart(2, '0')
const stamp = (date) => `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}00`

/** Mở Google Calendar với lịch nhắc học lặp lại hằng ngày tới hết ngày `until`. Miễn phí, không cần quyền gì. */
export function getReminderUrl({ title, details, path = '/on-tap', hour = 20, minutes = 15, until, now = new Date() }) {
  const start = new Date(now)
  start.setHours(hour, 0, 0, 0)
  if (start <= now) start.setDate(start.getDate() + 1)
  const end = new Date(start.getTime() + minutes * 60000)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    details: `${details}\n${SITE_URL}${path}`,
    dates: `${stamp(start)}/${stamp(end)}`,
    ctz: 'Asia/Ho_Chi_Minh',
    recur: `RRULE:FREQ=DAILY${until ? `;UNTIL=${new Date(until).toISOString().slice(0, 10).replace(/-/g, '')}T165959Z` : ''}`,
  })
  return `https://calendar.google.com/calendar/render?${params}`
}
