export function getServerRemainingMs(attempt, fallbackMs = 0) {
  const serverNow = Date.parse(attempt?.serverNow)
  const expiresAt = Date.parse(attempt?.expiresAt)
  if (!Number.isFinite(serverNow) || !Number.isFinite(expiresAt)) return Math.max(0, fallbackMs)
  return Math.max(0, expiresAt - serverNow)
}

const SLEEP_DRIFT_MS = 5000

/**
 * Đồng hồ đếm ngược không phụ thuộc giờ máy. Nhiều điện thoại dừng `performance.now()` khi tắt màn hình, nên nếu giờ
 * máy đã đi xa hơn hẳn thì tính theo giờ máy; không thì em sẽ thấy còn nhiều giờ hơn thực tế.
 */
export function createDeadline(remainingMs, { steady = () => performance.now(), wall = () => Date.now() } = {}) {
  const startedSteady = steady()
  const startedWall = wall()
  return () => {
    const passed = steady() - startedSteady
    const passedOnWall = wall() - startedWall
    return Math.max(0, remainingMs - (passedOnWall - passed > SLEEP_DRIFT_MS ? passedOnWall : passed))
  }
}

export function formatVietnamTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(date)
}
