// Trang tĩnh do Cloudflare phục vụ trực tiếp; Worker chỉ chạy cho đường dẫn không có file và cho lịch ping.
export default {
  fetch(request, env) {
    return env.ASSETS.fetch(request)
  },

  // Render free tắt backend sau 15 phút không có truy cập. Endpoint này không chạm database nên Neon vẫn ngủ được.
  async scheduled(event, env) {
    const response = await fetch(`${env.BACKEND_URL}/api/v1/ping`, { signal: AbortSignal.timeout(90000) })
    console.log('ping', response.status)
    if (!response.ok) throw new Error(`Backend trả về ${response.status}`)
  },
}
