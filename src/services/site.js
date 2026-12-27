// Thông tin do quản trị viên tự điền trong mục Cài đặt (giảng viên, lịch học, tài khoản ngân hàng...).
// Trang hiện ngay bằng bản đã lưu trên máy rồi cập nhật ngầm, nên backend có ngủ cũng không ai phải chờ.
import { useSyncExternalStore } from 'react'
import { cloudImage } from '../utils/cloudImage'

const API_BASE = import.meta.env.VITE_API_BASE_URL || ''
const CACHE_KEY = 'ice-site'
const EMPTY = { info: {}, services: {}, teacherPhoto: null, ready: false }

let site = EMPTY
let request = null
const listeners = new Set()

function teacherPhoto(raw) {
  if (raw?.teacherPhotoUrl) return cloudImage(raw.teacherPhotoUrl, 640)
  return raw?.teacherPhotoVersion ? `${API_BASE}/api/v1/site/teacher-photo?v=${encodeURIComponent(raw.teacherPhotoVersion)}` : null
}

function normalize(raw, ready) {
  const info = Object.fromEntries(Object.entries(raw?.info ?? {}).filter(([, value]) => value))
  return {
    info,
    services: raw?.services ?? {},
    teacherPhoto: teacherPhoto(raw),
    ready,
  }
}

function publish(next) {
  site = next
  listeners.forEach((listener) => listener())
}

async function fetchJson(url) {
  const response = await fetch(url)
  if (!response.ok || !response.headers.get('content-type')?.includes('json')) throw new Error('Chưa có dữ liệu')
  return response.json()
}

/** Bản ở máy chủ biên của Cloudflare trước, không có (máy lập trình) thì hỏi thẳng backend. */
export function loadSite({ fresh = false } = {}) {
  if (fresh) request = null
  request ??= (fresh ? Promise.reject(new Error('Bỏ qua bản lưu')) : fetchJson('/site.json'))
    .catch(() => fetchJson(`${API_BASE}/api/v1/site`))
    .then((raw) => {
      publish(normalize(raw, true))
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(raw)) } catch { /* Không lưu được thì lần sau tải lại. */ }
    })
    .catch(() => { request = null; publish({ ...site, ready: true }) })
  return request
}

function subscribe(listener) {
  if (!listeners.size && site === EMPTY) {
    try {
      const saved = localStorage.getItem(CACHE_KEY)
      if (saved) site = normalize(JSON.parse(saved), false)
    } catch { /* Bản lưu hỏng thì dùng bản tải mới. */ }
  }
  listeners.add(listener)
  loadSite()
  return () => listeners.delete(listener)
}

/** `{ info, services, teacherPhoto, ready }`; mục chưa điền thì không có trong `info`. */
export function useSite() {
  return useSyncExternalStore(subscribe, () => site, () => EMPTY)
}
