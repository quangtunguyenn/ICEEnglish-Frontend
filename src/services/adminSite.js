// Mọi lệnh gọi máy chủ của trang quản trị cho: tổng quan, ghi danh, tài khoản, cài đặt website.
import { api, getApiErrorMessage } from './api'

export {
  cancelEnrollment,
  changeAccountRole,
  confirmEnrollment,
  deleteMember,
  getAccounts,
  getEnrollments,
  getOverview,
  getSiteSettings,
  inviteAccount,
  issueAccountLink,
  saveSiteSettings,
  saveTeacherPhoto,
} from './account'

/** `version` đổi theo từng ảnh nên trình duyệt không hiện nhầm ảnh cũ. */
export function getTeacherPhotoUrl(version) {
  return version ? api.getUri({ url: '/api/v1/site/teacher-photo', params: { v: version } }) : ''
}

export function getAdminError(error, fallback) {
  if (error?.response?.status === 401) return 'Phiên đăng nhập đã hết hạn. Bạn đăng nhập lại nhé.'
  return getApiErrorMessage(error, fallback)
}
