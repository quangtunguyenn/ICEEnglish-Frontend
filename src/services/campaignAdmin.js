// Phần quản trị của chuỗi "Giả sử mai thi".
import { getSiteSettings, saveSiteSettings } from './account'
import { api, getAdminExams } from './api'
import { loadSite } from './site'

const BASE = '/api/v1/admin/campaign'
const EXAM_MODES = ['GENERAL_EXAM', 'MOCK', 'HOMEWORK']

function requireList(data) {
  if (!Array.isArray(data)) throw new Error('Không thể hiển thị dữ liệu lúc này. Vui lòng tải lại trang.')
  return data
}

export async function getRounds() {
  const { data } = await api.get(`${BASE}/rounds`)
  return requireList(data)
}

export async function saveRound(week, round) {
  const { data } = await api.put(`${BASE}/rounds/${encodeURIComponent(week)}`, round)
  return data
}

export const deleteRound = (week) => api.delete(`${BASE}/rounds/${encodeURIComponent(week)}`)

export async function getRoundStats(week) {
  const { data } = await api.get(`${BASE}/rounds/${encodeURIComponent(week)}/stats`)
  return data
}

/** `{ added, updated, skipped }`; tuần đã duyệt được máy chủ giữ nguyên. */
export async function importRounds(rounds) {
  const { data } = await api.post(`${BASE}/import`, rounds)
  return data
}

export async function getSeats() {
  const { data } = await api.get(`${BASE}/seats`)
  return requireList(data)
}

export const setSeatAttended = (id, attended) => api.patch(`${BASE}/seats/${encodeURIComponent(id)}`, { attended })
export const deleteSeat = (id) => api.delete(`${BASE}/seats/${encodeURIComponent(id)}`)

export async function getReport() {
  const { data } = await api.get(`${BASE}/report`)
  return requireList(data)
}

/** Máy chủ ghi cả hai ô cùng lúc nên luôn gửi đủ lượt xem và ghi chú. */
export const saveReportNote = (week, { views, note }) => api.patch(`${BASE}/report/${encodeURIComponent(week)}`, { views, note })

/** Mọi đề thầy cô xem được, cả bản nháp. Một loại đề tải lỗi thì vẫn dùng được các loại còn lại. */
export async function getExamChoices() {
  const groups = await Promise.allSettled(EXAM_MODES.map((mode) => getAdminExams(mode)))
  const loaded = groups.filter((group) => group.status === 'fulfilled')
  if (!loaded.length) throw groups[0].reason
  return [...new Map(loaded.flatMap((group) => group.value).filter((exam) => exam?.id).map((exam) => [exam.id, exam])).values()]
}

export async function getCampaignSettings() {
  const { info } = await getSiteSettings()
  return info?.campaign ?? {}
}

/** Lấy bản cài đặt mới nhất ngay trước khi lưu, để không ghi đè mục khác vừa được sửa ở trang Cài đặt. */
export async function saveCampaignSettings(campaign) {
  const { info } = await getSiteSettings()
  await saveSiteSettings({ ...info, campaign })
  loadSite({ fresh: true })
}
