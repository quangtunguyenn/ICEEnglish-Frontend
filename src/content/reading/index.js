import { READINGS } from './catalog.js'

export { READINGS }
export { getUnit, UNITS } from './units.js'

export const getReading = (id) => READINGS.find((reading) => reading.id === id) ?? null

const files = import.meta.glob('./bai/*.json', { import: 'default' })
const cache = new Map()

/** Cả bài đọc kèm câu hỏi. Mỗi bài một tệp nhỏ, điện thoại chỉ tải bài đang mở. */
export function loadReading(id) {
  if (!cache.has(id)) {
    const request = files[`./bai/${id}.json`]().then((reading) => {
      // Để use() của React đọc được ngay khi dữ liệu đã có, trang không phải qua khung chờ.
      Object.assign(request, { status: 'fulfilled', value: reading })
      return reading
    })
    request.catch(() => cache.delete(id))
    cache.set(id, request)
  }
  return cache.get(id)
}
