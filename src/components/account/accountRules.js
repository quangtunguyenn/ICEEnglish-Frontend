/** Người dùng phải tự gõ chữ XÓA; gõ không dấu hay chữ thường đều được. */
export const isDeleteConfirmed = (text) =>
  String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase() === 'xoa'

/** Tài khoản đăng nhập bằng email được máy chủ đặt sẵn tên dạng ice-1a2b3c4d-5e6f, tên đó không có ích cho người dùng. */
export const hasOwnUsername = ({ username, email }) =>
  Boolean(username) && username !== email && !/^ice-[0-9a-f]{8}-[0-9a-f]{4}$/.test(username)

export const getReportUrl = (origin, token) => `${origin}/bao-cao/${encodeURIComponent(token)}`
