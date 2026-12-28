import { STYLES } from '../../campaign/score'

const SIZES = { huy: [265, 440], mai: [407, 440], tri: [202, 440], binh: [359, 440], vy: [379, 440] }
const BY_SCHOOL = { 'Lý Thái Tổ': 'huy', 'Trịnh Hoài Đức': 'mai', 'Dĩ An': 'tri', 'Nguyễn Trãi': 'binh', 'Trần Văn Ơn': 'vy' }

/** Chia bề ngang theo khổ ảnh để năm bạn đứng cạnh nhau cao bằng nhau. */
export const getCharacterRatio = (id) => SIZES[id][0] / 100

export const getCharacter = (school) => BY_SCHOOL[school] ?? null

/** Năm bạn trong chuỗi video. Logo trường trên áo dùng theo xác nhận của ICE ngày 28/12/2026 là đã hỏi ý kiến các trường. */
export function Character({ id, className = '', eager = false, decorative = true }) {
  const [width, height] = SIZES[id]
  return (
    <img
      alt={decorative ? '' : `Bạn ${STYLES[id].name} trong chuỗi video của ICE`}
      className={`object-contain object-bottom ${className}`}
      decoding="async"
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      src={`/brand/nhan-vat/${id}.webp`}
      width={width}
    />
  )
}
