// Đo mức độ hưởng ứng bằng PostHog. Người dùng là học sinh nên chỉ gửi sự kiện ẩn danh: không gửi tên,
// số điện thoại, tài khoản, nội dung bài làm; không tự ghi thao tác và không quay màn hình.
const key = import.meta.env.VITE_POSTHOG_KEY
const host = import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com'
const MAX_QUEUE = 50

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

export function track(event, properties = {}) {
  if (!key) return
  if (client) client.capture(event, properties)
  else if (queue.length < MAX_QUEUE) queue.push([event, properties])
}
