// Backend có thể đang khởi động lại hoặc mạng chập chờn. Chỉ thử lại các request an toàn khi lặp:
// GET, và các request nộp bài được đánh dấu `retryable` (server luôn trả kết quả của lần nộp đầu).
const RETRY_STATUSES = new Set([429, 502, 503, 504])
// Tổng khoảng 1 phút, đủ cho backend miễn phí khởi động lại.
const RETRY_DELAYS_MS = [1000, 3000, 8000, 18000, 30000]

export function getRetryDelay(error) {
  const config = error?.config
  if (!config || error.code === 'ERR_CANCELED') return null
  if (globalThis.navigator?.onLine === false) return null
  const safe = String(config.method).toLowerCase() === 'get' || config.retryable
  const temporary = error.response ? RETRY_STATUSES.has(error.response.status) : true
  if (!safe || !temporary) return null
  return RETRY_DELAYS_MS[config.retryCount || 0] ?? null
}

export async function retryRequest(client, error, delay) {
  await new Promise((resolve) => setTimeout(resolve, delay))
  return client.request({ ...error.config, retryCount: (error.config.retryCount || 0) + 1 })
}
