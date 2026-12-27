import { EXAM } from '../config/site.js'

const DAY = 86400000
const VIETNAM_OFFSET = 7 * 3600000

/** Số ngày kể từ 1/1/1970 theo giờ Việt Nam, khớp với LocalDate.toEpochDay() của backend. */
export const toDay = (time = Date.now()) => Math.floor((time + VIETNAM_OFFSET) / DAY)
export const dayToKey = (day) => new Date(day * DAY).toISOString().slice(0, 10)
export const keyToDay = (key) => Date.parse(`${key}T00:00:00Z`) / DAY
export const EXAM_DAY = toDay(EXAM.startsAt)

const WEEKDAYS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy']

/** "hôm nay", "ngày mai", "thứ năm" hoặc "15/02". */
export function describeDay(day, today = toDay()) {
  if (day <= today) return 'hôm nay'
  if (day === today + 1) return 'ngày mai'
  const date = new Date(day * DAY)
  if (day < today + 7) return WEEKDAYS[date.getUTCDay()].toLocaleLowerCase('vi-VN')
  return formatDay(day)
}

export function formatDay(day) {
  const [, month, date] = dayToKey(day).split('-')
  return `${date}/${month}`
}
