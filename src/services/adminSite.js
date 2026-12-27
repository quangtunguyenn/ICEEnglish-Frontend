// Mọi lệnh gọi máy chủ của trang quản trị cho: tổng quan, ghi danh, tài khoản, cài đặt website.
import { cloudImage } from '../utils/cloudImage'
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

/** Ảnh ở kho Cloudinary, hoặc ảnh trong database (`version` đổi theo từng ảnh nên không hiện nhầm ảnh cũ). */
export function getTeacherPhotoUrl({ teacherPhotoUrl, teacherPhotoVersion: version }) {
  if (teacherPhotoUrl) return cloudImage(teacherPhotoUrl, 640)
  return version ? api.getUri({ url: '/api/v1/site/teacher-photo', params: { v: version } }) : ''
}

export function getAdminError(error, fallback) {
  if (error?.response?.status === 401) return 'Phiên đăng nhập đã hết hạn. Bạn đăng nhập lại nhé.'
  return getApiErrorMessage(error, fallback)
}
