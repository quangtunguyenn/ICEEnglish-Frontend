// Bảng trường của một tập: đếm số bạn, không bao giờ đếm điểm.
export const EMPTY_BOARD = { schools: [], others: 0, resting: null, restingCount: 0, total: 0 }

/** Thêm hạng cho từng trường. Bằng số bạn thì cùng hạng. */
export const rankSchools = (board) => (board?.schools ?? []).map((item, _, all) => ({ ...item, rank: 1 + all.filter((other) => other.count > item.count).length }))

/** Hạng của một trường và còn thiếu bao nhiêu bạn để bằng trường đứng ngay trên. */
export function getStanding(board, school) {
  const ranked = rankSchools(board)
  const mine = ranked.find((item) => item.school === school)
  if (!mine) return null
  const above = ranked.filter((item) => item.count > mine.count).at(-1)
  return { ...mine, tied: ranked.some((item) => item !== mine && item.count === mine.count), gap: above ? above.count - mine.count : 0, next: above?.school ?? '' }
}

const toPlain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/^(?:truong |thpt )+/, '').trim()

/** Tìm trường không cần gõ dấu. */
export function searchSchools(schools, text) {
  const key = toPlain(text)
  return key ? schools.filter((school) => toPlain(school).includes(key)) : schools
}
