import { track } from './analytics'
import { api, getAuthProfile, startSession } from './api'

const guestCall = { skipAuth: true }

async function openSession(request) {
  const { data } = await request
  localStorage.removeItem('currentUser')
  startSession(data.token)
  await getAuthProfile().catch(() => { /* Tên sẽ được tải lại ở thanh đầu trang. */ })
  return data
}

export async function registerAccount(form) {
  const session = await openSession(api.post('/api/v1/auth/register', form, guestCall))
  track('signup')
  return session
}

export async function loginWithGoogle(credential) {
  const session = await openSession(api.post('/api/v1/auth/google', { credential }, guestCall))
  if (session.created) track('signup')
  return session
}

export const requestPasswordReset = (email) => api.post('/api/v1/auth/forgot-password', { email }, guestCall)

export async function inspectLink(token) {
  const { data } = await api.post('/api/v1/auth/links/inspect', { token }, { ...guestCall, retryable: true })
  return data
}

/** Đặt mật khẩu bằng đường dẫn một lần rồi vào thẳng tài khoản. */
export const redeemLink = (form) => openSession(api.post('/api/v1/auth/links/use', form, guestCall))
export const verifyEmail = (token) => api.post('/api/v1/auth/verify-email', { token }, guestCall)
export const unsubscribe = (token) => api.post('/api/v1/auth/unsubscribe', { token }, guestCall)

export const PROFILE_CHANGED = 'ice-profile-changed'

export async function updateAccount(changes) {
  await api.patch('/api/v1/account', changes)
  // Thanh đầu trang đang hiện tên và ảnh đại diện cũ.
  window.dispatchEvent(new Event(PROFILE_CHANGED))
  return getAuthProfile()
}

export const changePassword = (currentPassword, newPassword) =>
  openSession(api.post('/api/v1/account/password', { currentPassword, newPassword }))

export async function changeEmail(email, password) {
  await api.post('/api/v1/account/email', { email, password })
  return getAuthProfile()
}

export const resendVerification = () => api.post('/api/v1/account/verification-email')
export const deleteAccount = () => api.delete('/api/v1/account')

/* Dữ liệu tự học */

export async function getStudyDocs() {
  const { data } = await api.get('/api/v1/account/study')
  return data
}

/** Trả về `{ version }` khi ghi được, hoặc `{ version, data, conflict: true }` khi máy khác vừa ghi trước. */
export async function putStudyDoc(kind, base, body) {
  const { data, status } = await api.put(`/api/v1/account/study/${kind}`, body, {
    params: { base },
    validateStatus: (code) => code === 200 || code === 409,
  })
  return { ...data, conflict: status === 409 }
}

export async function openReportLink() {
  const { data } = await api.post('/api/v1/account/report-link')
  return data.token
}

export const closeReportLink = () => api.delete('/api/v1/account/report-link')

export async function getReport(token) {
  const { data } = await api.get(`/api/v1/reports/${encodeURIComponent(token)}`, guestCall)
  return data
}

/* Ghi danh */

export async function createEnrollment(form) {
  const { data } = await api.post('/api/v1/enrollments', form)
  return data
}

export async function getEnrollment(id) {
  const { data } = await api.get(`/api/v1/enrollments/${encodeURIComponent(id)}`, guestCall)
  return data
}

export async function claimEnrollment(id) {
  const { data } = await api.post(`/api/v1/enrollments/${encodeURIComponent(id)}/claim`, null, guestCall)
  return data
}

export async function getActivationToken(id) {
  const { data } = await api.post(`/api/v1/enrollments/${encodeURIComponent(id)}/activation`, null, guestCall)
  return data.token
}

/* Quản trị */

export async function getOverview(days) {
  const { data } = await api.get('/api/v1/admin/overview', { params: { days } })
  return data
}

export async function getEnrollments() {
  const { data } = await api.get('/api/v1/admin/enrollments')
  return data
}

export async function confirmEnrollment(id) {
  const { data } = await api.post(`/api/v1/admin/enrollments/${encodeURIComponent(id)}/confirm`)
  return data
}

export async function cancelEnrollment(id) {
  const { data } = await api.post(`/api/v1/admin/enrollments/${encodeURIComponent(id)}/cancel`)
  return data
}

export async function getAccounts(params) {
  const { data } = await api.get('/api/v1/admin/accounts', { params })
  return data
}

export async function inviteAccount(form) {
  const { data } = await api.post('/api/v1/admin/accounts', form)
  return data
}

export async function issueAccountLink(id) {
  const { data } = await api.post(`/api/v1/admin/accounts/${encodeURIComponent(id)}/link`)
  return data
}

export const changeAccountRole = (id, role) =>
  api.patch(`/api/v1/admin/accounts/${encodeURIComponent(id)}/role`, { role })

export const deleteMember = (id) => api.delete(`/api/v1/admin/accounts/${encodeURIComponent(id)}`)

export async function getSiteSettings() {
  const { data } = await api.get('/api/v1/admin/site')
  return data
}

export const saveSiteSettings = (info) => api.put('/api/v1/admin/site', { info })
/** `{ url }` khi ảnh ở kho Cloudinary, `{ dataUrl }` khi lưu thẳng vào database; trống là gỡ ảnh. */
export const saveTeacherPhoto = (photo) => api.put('/api/v1/admin/site/teacher-photo', photo)
