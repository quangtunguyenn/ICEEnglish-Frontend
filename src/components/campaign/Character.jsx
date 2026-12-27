import { STYLES } from '../../campaign/score'

const SIZES = { huy: [265, 440], mai: [407, 440], tri: [202, 440], binh: [359, 440], vy: [379, 440] }
const BY_SCHOOL = { 'Lý Thái Tổ': 'huy', 'Trịnh Hoài Đức': 'mai', 'Dĩ An': 'tri', 'Nguyễn Trãi': 'binh', 'Trần Văn Ơn': 'vy' }

export const getCharacter = (school) => BY_SCHOOL[school] ?? null

/** Năm bạn trong chuỗi video. Ảnh không có logo trường vì các trường chưa cho phép dùng. */
export function Character({ id, className = '', eager = false, decorative = true }) {
  const [width, height] = SIZES[id]
  return (
    <img
      alt={decorative ? '' : `Bạn ${STYLES[id].name} trong chuỗi video của ICE`}
      className={className}
      decoding="async"
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      src={`/brand/ban-hoc/${id}.webp`}
      width={width}
    />
  )
}
