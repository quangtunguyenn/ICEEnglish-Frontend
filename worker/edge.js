// Bản sao dữ liệu công khai đặt ở máy chủ biên: backend miễn phí có thể mất cả phút để thức dậy,
// học sinh thì không nên phải chờ.
export const FEEDS = {
  '/site.json': { source: '/api/v1/site', freshSeconds: 60 },
  '/gia-su.json': { source: '/api/v1/campaign', freshSeconds: 30 },
}

const STORED_AT = 'x-ice-stored-at'
const KEEP_SECONDS = 86400
const WAIT_WITH_COPY_MS = 1200
const WAIT_WITHOUT_COPY_MS = 4000
const REFRESH_TIMEOUT_MS = 25000

export const json = (body, status = 200, headers = {}) => new Response(typeof body === 'string' ? body : JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers },
})

/** `undefined` khi quá giờ hoặc lỗi, để nơi gọi chọn phương án khác. */
export function settle(promise, ms) {
  let timer
  const timeout = new Promise((resolve) => { timer = setTimeout(resolve, ms) })
  return Promise.race([Promise.resolve(promise).catch(() => undefined), timeout]).finally(() => clearTimeout(timer))
}

/** Bộ nhớ đệm chỉ để nhanh hơn; hỏng thì coi như không có. */
export async function readCache(key) {
  try {
    return await caches.default.match(key)
  } catch {
    return undefined
  }
}

export async function writeCache(key, response) {
  try {
    await caches.default.put(key, response)
  } catch {
    // Không lưu được thì lần sau tải lại.
  }
}

async function refresh(path, env, key) {
  const response = await fetch(`${env.BACKEND_URL}${FEEDS[path].source}`, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
  })
  if (!response.ok || !response.headers.get('content-type')?.includes('json')) throw new Error(`Backend trả về ${response.status}`)
  const body = await response.text()
  const data = JSON.parse(body)
  if (!data || typeof data !== 'object') throw new Error('Backend trả dữ liệu lạ')
  await writeCache(key, json(body, 200, { 'cache-control': `public, max-age=${KEEP_SECONDS}`, [STORED_AT]: String(Date.now()) }))
  return body
}

/** Nội dung mới nhất lấy được trong thời gian ngắn: `{ body, fresh }`, hoặc `null` khi chưa từng có bản nào. */
async function load(path, request, env, ctx, waitWithCopy = WAIT_WITH_COPY_MS, waitWithoutCopy = WAIT_WITHOUT_COPY_MS) {
  const key = new URL(path, request.url).href
  const copy = await readCache(key)
  const age = copy ? (Date.now() - Number(copy.headers.get(STORED_AT))) / 1000 : Infinity
  if (age < FEEDS[path].freshSeconds) return { body: await copy.text(), fresh: true }

  const job = refresh(path, env, key)
  // Quá giờ chờ vẫn lấy tiếp ở phía sau, người kế tiếp sẽ có bản mới.
  ctx.waitUntil(job.catch(() => {}))
  const body = await settle(job, copy ? waitWithCopy : waitWithoutCopy)
  if (body !== undefined) return { body, fresh: true }
  return age < KEEP_SECONDS ? { body: await copy.text(), fresh: false } : null
}

export async function serveFeed(path, request, env, ctx) {
  if (request.method !== 'GET') return json({ message: 'Chỉ hỗ trợ GET.' }, 405, { allow: 'GET' })
  const result = await load(path, request, env, ctx)
  if (!result) return json({ message: 'Máy chủ đang khởi động, bạn thử lại sau ít phút.' }, 503, { 'retry-after': '30' })
  return json(result.body, 200, result.fresh ? { 'cache-control': `public, max-age=${FEEDS[path].freshSeconds}` } : { 'x-ice-stale': '1' })
}

/** Thông tin website cho trợ lý AI; `null` khi chưa có bản nào. */
export async function readSite(request, env, ctx) {
  const result = await load('/site.json', request, env, ctx, 0, 1500).catch(() => null)
  return result ? JSON.parse(result.body) : null
}
