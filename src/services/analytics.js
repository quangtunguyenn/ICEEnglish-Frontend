// Đo mức độ hưởng ứng bằng PostHog. Người dùng là học sinh nên chỉ gửi sự kiện ẩn danh: không gửi tên,
// số điện thoại, tài khoản, nội dung bài làm; không tự ghi thao tác và không quay màn hình.
import { getSession } from './session.js'
import { rememberSource } from './source.js'

const key = import.meta.env.VITE_POSTHOG_KEY
const host = import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com'
const MAX_QUEUE = 50

/** Đường dẫn kích hoạt, đơn ghi danh và báo cáo phụ huynh chứa mã riêng nên phải bỏ trước khi gửi đi. */
export function hidePrivateParts(event) {
  for (const group of [event?.properties, event?.$set, event?.$set_once]) {
    for (const [name, value] of Object.entries(group ?? {})) {
      if (typeof value === 'string' && /^(?:https?:)?\//.test(value)) {
        group[name] = value.replace(/#.*$/s, '').replace(/\/bao-cao\/[^/?]+/, '/bao-cao/')
      }
    }
  }
  return event
}

let client = null
let queue = []

export function initAnalytics() {
  if (!key || typeof window === 'undefined') return
  const load = async () => {
    try {
      const { default: posthog } = await import('posthog-js')
      posthog.init(key, {
        api_host: host,
        autocapture: false,
        capture_pageview: false,
        capture_pageleave: true,
        disable_session_recording: true,
        disable_surveys: true,
        person_profiles: 'never',
        respect_dnt: true,
        before_send: hidePrivateParts,
      })
      client = posthog
      queue.forEach(([event, properties]) => client.capture(event, properties))
    } catch {
      // Bị chặn quảng cáo hoặc mất mạng: website vẫn phải chạy bình thường.
    }
    queue = []
  }
  // Chờ trang rảnh để không làm chậm lần tải đầu.
  if ('requestIdleCallback' in window) window.requestIdleCallback(load, { timeout: 4000 })
  else window.setTimeout(load, 2000)
}

// Bộ đếm của riêng ICE (bảng Tổng quan trong trang quản trị): chỉ cộng dồn số lần theo ngày, không kèm
// bất cứ thông tin nào về người dùng nên không cần công cụ bên ngoài.
const COUNTERS = {
  visit: 'visit',
  mini_test_started: 'mini_test_started',
  mini_test_finished: 'mini_test_finished',
  guest_exam_started: 'exam_started',
  student_exam_started: 'exam_started',
  guest_exam_submitted: 'exam_submitted',
  student_exam_submitted: 'exam_submitted',
  words_saved: 'words_saved',
  review_done: 'review_done',
  reading_started: 'reading_started',
  reading_done: 'reading_done',
  traps_done: 'traps_done',
  stage_done: 'stage_done',
  roadmap_made: 'roadmap_made',
  chat_opened: 'chat_opened',
  chat_asked: 'chat_asked',
  ai_explained: 'ai_explained',
  course_viewed: 'course_viewed',
  enroll_viewed: 'enroll_viewed',
  parent_share_clicked: 'parent_share',
  report_viewed: 'report_viewed',
  phone_tapped: 'phone_tapped',
  week_started: 'week_started',
  class_visited: 'class_visited',
  score_shared: 'score_shared',
  parents_sent: 'parents_sent',
  slip_viewed: 'slip_viewed',
  seat_viewed: 'seat_viewed',
  join_tapped: 'join_tapped',
}
const COUNTER_URL = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/events`
const COUNTER_DELAY = 12000
let counted = []
let countTimer = 0

function sendCounts() {
  clearTimeout(countTimer)
  countTimer = 0
  if (!counted.length) return
  const names = counted.join(',').slice(0, 500)
  counted = []
  try {
    navigator.sendBeacon(COUNTER_URL, names)
  } catch {
    // Trình duyệt chặn thì bỏ qua, số liệu chỉ để tham khảo.
  }
}

function count(event) {
  add(COUNTERS[event])
}

export const countSource = (name) => add(name)

function add(name) {
  if (!name || typeof window === 'undefined' || !navigator.sendBeacon || navigator.webdriver) return
  // Không tính lượt dùng của người quản trị và giáo viên.
  const session = getSession()
  if (session && !session.isLearner) return
  counted.push(name)
  countTimer ||= window.setTimeout(sendCounts, COUNTER_DELAY)
}

/** Mỗi lần mở website chỉ tính một lượt ghé. */
export function countVisit() {
  if (typeof window === 'undefined') return
  rememberSource()
  try {
    if (!sessionStorage.getItem('ice-visit')) {
      sessionStorage.setItem('ice-visit', '1')
      count('visit')
    }
  } catch {
    // Trình duyệt chặn bộ nhớ thì thôi.
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) sendCounts() })
  document.addEventListener('click', (event) => {
    if (event.target.closest?.('a[href^="tel:"]')) track('phone_tapped')
  })
}

export function track(event, properties = {}) {
  count(event)
  if (!key) return
  if (client) client.capture(event, properties)
  else if (queue.length < MAX_QUEUE) queue.push([event, properties])
}
