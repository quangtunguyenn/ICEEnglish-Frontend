// Phiếu gửi ba mẹ nằm trọn trong đường dẫn, sau dấu #, nên không đi qua máy chủ nào của ICE.
const SKILL_LIMIT = 3
const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const inRange = (value, min, max) => (typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max ? value : null)

export function encodeSlip(slip) {
  const { name, school, source, correct, answered, target, weak, at } = slip
  const compact = [1, name, school, source, correct, answered, target, weak.slice(0, SKILL_LIMIT).map((item) => [item.label, item.correct, item.total]), at]
  const bytes = new TextEncoder().encode(JSON.stringify(compact))
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Trả `null` khi đường dẫn bị cắt hay bị sửa thành thứ không hợp lệ. */
export function decodeSlip(encoded) {
  try {
    if (!encoded || encoded.length > 3000) return null
    const binary = atob(encoded.replace(/-/g, '+').replace(/_/g, '/'))
    const raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, (char) => char.charCodeAt(0))))
    if (!Array.isArray(raw) || raw[0] !== 1) return null
    const answered = inRange(raw[5], 5, 40)
    const correct = inRange(raw[4], 0, answered ?? 0)
    const at = inRange(raw[8], Date.UTC(2026, 0, 1), Date.UTC(2028, 0, 1))
    if (answered === null || correct === null || at === null) return null
    const weak = (Array.isArray(raw[7]) ? raw[7] : []).slice(0, SKILL_LIMIT)
      .map((item) => ({ label: text(item?.[0], 40), correct: inRange(item?.[1], 0, 40), total: inRange(item?.[2], 1, 40) }))
      .filter((item) => item.label && item.correct !== null && item.total !== null && item.correct <= item.total)
    return { name: text(raw[1], 30), school: text(raw[2], 80), source: text(raw[3], 160), correct, answered, target: inRange(raw[6], 1, 10), weak, at }
  } catch {
    return null
  }
}
