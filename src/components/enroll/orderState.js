// Các bước của một đơn ghi danh và quy tắc tự hỏi lại máy chủ. Hàm thuần nên kiểm tra được mà không cần trình duyệt.
export const POLL_EVERY = 15000
export const POLL_FOR = 30 * 60000

// Ngân hàng báo có tiền cho đơn đã hủy thì máy chủ vẫn nhận, nên PAID đứng sau cùng.
const RANK = { PENDING: 0, CLAIMED: 1, CANCELLED: 2, PAID: 3 }
const ORDER_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const STORAGE_KEY = 'ice-enrollment'

export const isOpen = (order) => order?.status === 'PENDING' || order?.status === 'CLAIMED'

/** Câu trả lời tới trễ không được kéo đơn về bước trước. */
export function mergeOrder(current, next) {
  if (!current || current.id !== next.id) return next
  return (RANK[next.status] ?? 0) < (RANK[current.status] ?? 0) ? current : next
}

/** `done` đơn đã xong, `stop` đã hỏi đủ lâu, `pause` trang đang bị che, `poll` hẹn hỏi tiếp. */
export function getPollStep({ order, visible, startedAt, now }) {
  if (!isOpen(order)) return 'done'
  if (now - startedAt >= POLL_FOR) return 'stop'
  return visible ? 'poll' : 'pause'
}

export function describeOrder({ status }, hasBank) {
  if (status === 'PAID') return { label: 'Đã nhận học phí', title: 'ICE đã nhận học phí của bạn', text: 'Bạn là học viên ICE Masterclass rồi.' }
  if (status === 'CANCELLED') {
    return { label: 'Đã hủy', title: 'Đơn này đã hủy', text: 'Bạn đừng chuyển khoản cho đơn này. Nếu lỡ chuyển rồi, gọi ICE để được kiểm tra.' }
  }
  if (status === 'CLAIMED') {
    return { label: 'Đang đối chiếu', title: 'ICE đang đối chiếu', text: 'Bạn đã báo chuyển khoản. ICE thấy tiền vào là xác nhận, trang này tự đổi theo. Bạn không cần chuyển thêm lần nữa.' }
  }
  return hasBank
    ? { label: 'Chờ chuyển khoản', title: 'Đơn đã tạo, chờ bạn chuyển khoản', text: 'Chuyển khoản theo thông tin bên dưới. Chưa sẵn sàng thì quay lại sau, đơn vẫn còn trên máy này.' }
    : { label: 'Chờ ICE gọi', title: 'ICE đã nhận đơn của bạn', text: 'ICE sẽ gọi vào số bạn để lại để xác nhận chỗ và hướng dẫn đóng học phí. Bây giờ bạn chưa cần chuyển tiền.' }
}

/** Mã đơn sau dấu #: trống khi không có, `null` khi có mà không phải mã đơn. */
export function parseOrderId(hash) {
  const id = String(hash ?? '').replace(/^#/, '').trim()
  if (!id) return ''
  return ORDER_ID.test(id) ? id.toLowerCase() : null
}

export function readOrderId() {
  try { return parseOrderId(localStorage.getItem(STORAGE_KEY)) || '' } catch { return '' }
}

/** Trả về `false` khi trình duyệt không cho lưu, lúc đó mã phải nằm lại trên thanh địa chỉ. */
export function saveOrderId(id) {
  try {
    localStorage.setItem(STORAGE_KEY, id)
    return localStorage.getItem(STORAGE_KEY) === id
  } catch { return false }
}

export function forgetOrderId() {
  try { localStorage.removeItem(STORAGE_KEY) } catch { /* Không có gì để quên. */ }
}
