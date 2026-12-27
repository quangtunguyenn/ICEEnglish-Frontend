// Trang tĩnh do Cloudflare phục vụ trực tiếp; Worker chỉ chạy cho trợ lý AI, hai bản sao dữ liệu,
// đường dẫn không có file và lịch ping.
import { handleAi } from './ai.js'
import { FEEDS, serveFeed } from './edge.js'

export default {
  fetch(request, env, ctx) {
    const { pathname } = new URL(request.url)
    if (Object.hasOwn(FEEDS, pathname)) return serveFeed(pathname, request, env, ctx)
    if (pathname.startsWith('/ai/')) return handleAi(request, env, ctx)
    return env.ASSETS.fetch(request)
  },

  // Render free tắt backend sau 15 phút không có truy cập. Endpoint này không chạm database nên Neon vẫn ngủ được.
  async scheduled(event, env) {
    const response = await fetch(`${env.BACKEND_URL}/api/v1/ping`, { signal: AbortSignal.timeout(90000) })
    console.log('ping', response.status)
    if (!response.ok) throw new Error(`Backend trả về ${response.status}`)
  },
}
