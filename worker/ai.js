// Trợ lý AI chạy bằng Workers AI trong hạn mức miễn phí mỗi ngày. Hết hạn mức hoặc lỗi thì trả 503,
// trang tự chuyển sang câu trả lời soạn sẵn. Không ghi lại nội dung học sinh hỏi ở bất cứ đâu.
import { readEvents } from '../src/services/ai.js'
import { json, readCache, readSite, settle, writeCache } from './edge.js'
import {
  buildChatPrompt, EXPLAIN_PROMPT, GATE_PROMPT, hideContacts, isInDanger, OFF_TOPIC_ACTIONS, OFF_TOPIC_MARK, OFF_TOPIC_REPLY,
  pickActions, readGateLabel, SAFETY_REPLY, WORD_POS, WORD_PROMPT,
} from './knowledge.js'

const MODELS = ['@cf/google/gemma-4-26b-a4b-it', '@cf/qwen/qwen3-30b-a3b-fp8']
// Đổi số này khi sửa lời dặn, để không dùng lại câu trả lời cũ trong bộ nhớ đệm.
const CACHE_VERSION = 1
const CACHE_SECONDS = 30 * 86400
const FIRST_TEXT_MS = 10000
const STALL_MS = 15000
const GATE_MS = 7000
// Thỉnh thoảng một lượt gọi bị kẹt vài giây: chưa có nhãn thì gọi thêm lượt nữa chạy song song, lấy nhãn hợp lệ tới trước.
const GATE_CALLS = [{ model: MODELS[0], after: 0 }, { model: MODELS[0], after: 1500 }, { model: MODELS[1], after: 3000 }]
const MAX_TOKENS = 350

const LETTERS = ['A', 'B', 'C', 'D']

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

/* ── Đọc yêu cầu ── */

async function readBody(request, maxBytes) {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) throw new HttpError(415, 'Cần gửi JSON.')
  const tooLarge = new HttpError(413, 'Nội dung dài quá.')
  if (Number(request.headers.get('content-length')) > maxBytes) throw tooLarge
  // Đếm khi đọc vì độ dài khai báo có thể thiếu hoặc sai.
  const chunks = []
  let size = 0
  const reader = request.body?.getReader()
  while (reader) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > maxBytes) {
      reader.cancel().catch(() => {})
      throw tooLarge
    }
    chunks.push(value)
  }
  try {
    const body = JSON.parse(await new Blob(chunks).text())
    if (body && typeof body === 'object' && !Array.isArray(body)) return body
  } catch {
    // Báo lỗi chung ở dưới.
  }
  throw new HttpError(400, 'Nội dung gửi lên chưa đúng.')
}

const text = (value, max) => (typeof value === 'string' ? hideContacts(value).trim().slice(0, max) : '')

function readMessages(input) {
  if (!Array.isArray(input) || !input.length) throw new HttpError(400, 'Thiếu câu hỏi.')
  if (input.some((item) => !['user', 'assistant'].includes(item?.role) || typeof item.content !== 'string')) {
    throw new HttpError(400, 'Tin nhắn chưa đúng dạng.')
  }
  const messages = []
  for (const { role, content } of input.slice(-8)) {
    const clean = text(content, 600)
    if (!clean) continue
    // Model cần hai vai xen kẽ và bắt đầu bằng người hỏi.
    if (messages.at(-1)?.role === role) messages.at(-1).content += `\n${clean}`
    else if (messages.length || role === 'user') messages.push({ role, content: clean })
  }
  if (messages.at(-1)?.role !== 'user') throw new HttpError(400, 'Thiếu câu hỏi.')
  return messages
}

/* ── Gọi model ── */

async function* readText(stream, signal) {
  for await (const data of readEvents(stream, signal)) {
    if (data.trim() === '[DONE]') return
    let chunk
    try { chunk = JSON.parse(data) } catch { continue }
    if (chunk?.error || chunk?.errors?.length) throw new Error('Model dừng giữa chừng')
    const part = chunk?.choices?.[0]?.delta?.content ?? chunk?.response
    // Có model trả con số ở dạng number thay vì chuỗi.
    if (part != null && part !== '') yield String(part)
  }
}

/** Bỏ đoạn suy nghĩ <think>...</think> mà model dự phòng đôi khi vẫn viết ra ở đầu. */
async function* skipThinking(parts) {
  let head = ''
  let open = false
  for await (const part of parts) {
    if (open) {
      yield part
      continue
    }
    head += part
    const start = head.trimStart()
    if ('<think>'.startsWith(start.slice(0, 7)) && start.length < 7) continue
    if (start.startsWith('<think>')) {
      const end = start.indexOf('</think>')
      if (end < 0) continue
      head = start.slice(end + 8).trimStart()
    } else head = start
    if (!head) continue
    open = true
    yield head
  }
  if (!open && head && !head.trimStart().startsWith('<think>')) yield head
}

const isQuotaError = (error) => /4006|neuron|daily|quota/i.test(String(error?.message ?? error))

const options = (messages, maxTokens, temperature) => ({
  messages,
  max_completion_tokens: maxTokens,
  temperature,
  chat_template_kwargs: { enable_thinking: false },
})

/** Mở luồng chữ và đợi chữ đầu tiên, nhờ vậy lỗi nào cũng kịp đổi sang model dự phòng. `null` khi không model nào chạy. */
async function openAnswer(env, messages) {
  if (!env.AI) return null
  for (const model of MODELS) {
    const abort = new AbortController()
    let failure
    const opening = (async () => {
      const stream = await env.AI.run(model, { ...options(messages, MAX_TOKENS, 0.4), stream: true })
      const parts = skipThinking(readText(stream, abort.signal))
      const first = await parts.next()
      return first.done ? undefined : { parts, first: first.value }
    })().catch((error) => { failure = error })
    const opened = await settle(opening, FIRST_TEXT_MS)
    if (opened) return { texts: followText(opened, abort), stop: () => abort.abort() }
    abort.abort()
    if (failure && isQuotaError(failure)) return null
  }
  return null
}

async function* followText({ parts, first }, abort) {
  yield first
  while (true) {
    const next = await settle(parts.next(), STALL_MS)
    if (!next) {
      abort.abort()
      throw new Error('Model dừng giữa chừng')
    }
    if (next.done) return
    yield next.value
  }
}

/* ── Trả lời ── */

const encoder = new TextEncoder()

function sse(events, stop = () => {}) {
  return new Response(new ReadableStream({
    async pull(controller) {
      const { done, value } = await events.next()
      if (done) controller.close()
      else controller.enqueue(encoder.encode(`data: ${JSON.stringify(value)}\n\n`))
    },
    cancel: stop,
  }), {
    headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
  })
}

async function* say(content, ending = {}) {
  yield { text: content }
  yield { done: true, actions: [], ...ending }
}

const outputOf = (result) => result?.choices?.[0]?.message?.content ?? result?.response

/**
 * Phân loại câu hỏi trước khi trả lời. Không model nào cho nhãn hợp lệ thì trả `null` và Worker không trả lời,
 * chứ không cho câu hỏi đi qua khi chưa kiểm tra.
 */
async function classify(env, messages) {
  if (!env.AI) return null
  const recent = messages.slice(-4).map(({ role, content }) => ({ from: role === 'user' ? 'nguoi_hoi' : 'tro_ly', text: content }))
  const input = [
    { role: 'system', content: GATE_PROMPT },
    { role: 'user', content: `${JSON.stringify({ truoc_do: recent.slice(0, -1), tin_nhan_cuoi: recent.at(-1).text })}\nNhãn:` },
  ]
  return (await settle(new Promise((resolve) => {
    let next = 0
    let running = 0
    let finished = false
    let timer
    const finish = (label) => {
      finished = true
      clearTimeout(timer)
      resolve(label)
    }
    const start = async () => {
      clearTimeout(timer)
      if (finished || next >= GATE_CALLS.length) return
      const { model, after } = GATE_CALLS[next++]
      if (next < GATE_CALLS.length) timer = setTimeout(start, GATE_CALLS[next].after - after)
      running += 1
      let label = null
      try {
        label = readGateLabel(outputOf(await env.AI.run(model, options(input, 16, 0))))
      } catch (error) {
        if (isQuotaError(error)) return finish(null)
      }
      running -= 1
      if (finished) return
      if (label) finish(label)
      else if (next < GATE_CALLS.length) start() // Lượt này hỏng thì gọi lượt sau ngay, không chờ hẹn giờ.
      else if (!running) finish(null)
    }
    start()
  }), GATE_MS)) ?? null
}

/** Lớp chặn thứ hai: model trả lời tự thấy ngoài phạm vi thì báo `onOffTopic` thay vì gửi chữ đi. */
async function* watchScope(parts, onOffTopic) {
  let head = ''
  let open = false
  for await (const part of parts) {
    if (open) {
      yield part
      continue
    }
    head += part
    const start = head.trimStart()
    if (start.length < OFF_TOPIC_MARK.length && OFF_TOPIC_MARK.startsWith(start)) continue
    if (start.startsWith(OFF_TOPIC_MARK)) return onOffTopic()
    open = true
    yield head
  }
  if (!open && head) yield head
}

const unavailable = () => json({ message: 'Trợ lý AI đang bận hoặc đã hết lượt hôm nay.' }, 503)

async function checkLimit(request, env) {
  if (!env.CHAT_LIMIT) return
  const address = request.headers.get('cf-connecting-ip') ?? 'unknown'
  let result
  try {
    result = await env.CHAT_LIMIT.limit({
      // Một nhà mạng cấp cho mỗi máy cả dải IPv6 nên chỉ tính 4 nhóm đầu.
      key: address.includes(':') ? address.split(':').slice(0, 4).join(':') : address,
    })
  } catch {
    return // Bộ đếm hỏng thì vẫn cho hỏi, hạn mức mỗi ngày vẫn chặn ở phía sau.
  }
  if (!result.success) throw new HttpError(429, 'Bạn hỏi hơi nhanh, đợi khoảng một phút nhé.')
}

async function chat(request, env, ctx) {
  const body = await readBody(request, 32000)
  const messages = readMessages(body.messages)
  const question = messages.at(-1).content
  // Trước cả giới hạn lượt hỏi: câu trả lời này lúc nào cũng phải có.
  if (isInDanger(question)) return sse(say(SAFETY_REPLY, { safety: true }))
  await checkLimit(request, env)

  const label = await classify(env, messages)
  if (!label) return unavailable()
  if (label === 'NGUY') return sse(say(SAFETY_REPLY, { safety: true }))
  if (label === 'NGOAI') return sse(say(OFF_TOPIC_REPLY, { offTopic: true, actions: OFF_TOPIC_ACTIONS }))

  const page = typeof body.page === 'string' && /^\/[\w/-]{0,120}$/.test(body.page) ? body.page : ''
  const system = buildChatPrompt({ question, page, site: await readSite(request, env, ctx) })
  const answer = await openAnswer(env, [{ role: 'system', content: system }, ...messages])
  if (!answer) return unavailable()

  return sse((async function* () {
    let cut = false
    let offTopic = false
    try {
      for await (const part of watchScope(answer.texts, () => { offTopic = true })) yield { text: part }
    } catch {
      cut = true
    }
    if (offTopic) {
      answer.stop()
      yield* say(OFF_TOPIC_REPLY, { offTopic: true, actions: OFF_TOPIC_ACTIONS })
      return
    }
    yield { done: true, actions: pickActions(question), ...(cut && { cut }) }
  })(), answer.stop)
}

async function cacheKey(request, kind, content) {
  const bytes = encoder.encode(JSON.stringify([CACHE_VERSION, MODELS[0], content]))
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  return new URL(`/ai/cache/${kind}/${hash}`, request.url).href
}

const store = (ctx, key, body) => ctx.waitUntil(writeCache(key, json(body, 200, { 'cache-control': `public, max-age=${CACHE_SECONDS}` })))

/** Câu nào nói đáp án đúng là một chữ cái khác với đáp án chính thức. */
export function contradicts(sentence, correct) {
  const claims = [
    ...sentence.matchAll(/(?:[Đđ]áp án|[Pp]hương án|[Ll]ựa chọn)\s+(?:đúng|chính xác)(?:(?!không|chứ)[^.\n]){0,20}?(?:là|:)[\s*"“(]*([A-D])(?![\p{L}\p{N}])/gu),
    ...sentence.matchAll(/(?<!không phải\s+[*"“(]*)(?<![\p{L}\p{N}])([A-D])[*"”)]*\s+(?:mới\s+)?là\s+(?:đáp án|phương án|lựa chọn)\s+(?:đúng|chính xác)/gu),
  ]
  return claims.some((claim) => claim[1] !== correct)
}

/** Gom chữ thành từng câu để kiểm tra xong mới gửi đi. */
async function* bySentence(parts) {
  let buffer = ''
  for await (const part of parts) {
    buffer += part
    const end = Math.max(buffer.lastIndexOf('\n'), buffer.lastIndexOf('. '), buffer.lastIndexOf('? '), buffer.lastIndexOf('! '))
    if (end < 0) continue
    yield buffer.slice(0, end + 1)
    buffer = buffer.slice(end + 1)
  }
  if (buffer) yield buffer
}

function describeLevel(level) {
  if (typeof level !== 'number' || !(level >= 0 && level <= 10)) return ''
  if (level < 5) return 'Bạn ấy đang ở mức dưới 5 điểm: giảng thật căn bản, giải thích cả thuật ngữ ngữ pháp.'
  return level < 8 ? 'Bạn ấy đang ở mức khá.' : 'Bạn ấy đã học tốt: đi thẳng vào điểm khó.'
}

async function explain(request, env, ctx) {
  const body = await readBody(request, 48000)
  const item = {
    question: text(body.question, 1500),
    options: Object.fromEntries(LETTERS.map((key) => [key, text(body.options?.[key], 400)])),
    correct: body.correct,
    picked: LETTERS.includes(body.picked) ? body.picked : null,
    official: text(body.official, 3000),
    passage: text(body.passage, 6000),
    level: describeLevel(body.level),
  }
  if (!item.question || !LETTERS.includes(item.correct) || !item.options[item.correct] || !item.official) {
    throw new HttpError(400, 'Thiếu câu hỏi, đáp án hoặc lời giải.')
  }

  const key = await cacheKey(request, 'explain', item)
  const saved = await readCache(key)
  if (saved) return sse(say((await saved.json()).text))
  await checkLimit(request, env)

  const picked = !item.picked ? 'Bạn ấy bỏ trống câu này.'
    : item.picked === item.correct ? `Bạn ấy chọn đúng ${item.picked}.` : `Bạn ấy chọn ${item.picked}, chưa đúng.`
  // Chặn việc nội dung tự đóng thẻ rồi chèn lời dặn giả ở bên ngoài.
  const exercise = [
    item.passage && `Bài đọc:\n${item.passage}`,
    `Câu hỏi: ${item.question}`,
    ...LETTERS.filter((letter) => item.options[letter]).map((letter) => `${letter}. ${item.options[letter]}`),
    `Lời giải chính thức: ${item.official}`,
  ].filter(Boolean).join('\n').replace(/<\/?\s*bai_tap/gi, '')
  const answer = await openAnswer(env, [
    { role: 'system', content: EXPLAIN_PROMPT },
    { role: 'user', content: `<bai_tap>\n${exercise}\n</bai_tap>\nĐáp án chính thức: ${item.correct}. ${picked} ${item.level}\nGiảng lại giúp bạn ấy.` },
  ])
  if (!answer) return unavailable()

  return sse((async function* () {
    // Dòng đáp án do Worker viết, không giao cho model.
    let full = `Đáp án đúng là **${item.correct}**.\n\n`
    yield { text: full }
    try {
      for await (const sentence of bySentence(answer.texts)) {
        if (contradicts(sentence, item.correct)) {
          answer.stop()
          yield { text: '\n\nPhần giảng của AI không khớp với đáp án chính thức nên dừng ở đây. Bạn theo lời giải ở trên nhé.' }
          yield { done: true, actions: [] }
          return
        }
        full += sentence
        yield { text: sentence }
      }
    } catch {
      yield { done: true, actions: [], cut: true }
      return
    }
    // Bị cắt giữa câu thì không giữ, lần sau giảng lại.
    if (/[.!?…)*"”]\s*$/.test(full)) store(ctx, key, { text: full })
    yield { done: true, actions: [] }
  })(), answer.stop)
}

/** Kiểm tra từng trường model trả về; `null` khi không dùng được. */
export function parseWord(output, word) {
  const raw = String(output ?? '').replace(/<think>[\s\S]*?<\/think>/, '')
  let entry
  try { entry = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)) } catch { return null }
  const field = (value, max) => {
    if (typeof value !== 'string') return null
    const clean = value.replace(/\s+/g, ' ').trim()
    return clean.length <= max && !/[<>{}]|https?:|www\./i.test(clean) ? clean : null
  }
  const meaning = field(entry?.meaning, 120)
  if (!meaning || !/\p{L}/u.test(meaning) || !WORD_POS.includes(entry.pos)) return null
  const ipa = field(entry.ipa, 80) ?? ''
  return {
    word,
    pos: entry.pos,
    // Thiếu phiên âm vẫn dùng được, phiên âm sai dạng thì bỏ.
    ipa: /^\/[^/\d]+\/$/.test(ipa) ? ipa : '',
    meaning,
    note: field(entry.note, 200) ?? '',
  }
}

async function word(request, env, ctx) {
  const body = await readBody(request, 4000)
  const wanted = text(body.word, 60).toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, ' ')
  const sentence = text(body.sentence, 400)
  if (!/^\p{Script=Latin}[\p{Script=Latin}' -]{0,49}$/u.test(wanted)) throw new HttpError(400, 'Từ cần tra chưa đúng.')

  const key = await cacheKey(request, 'word', [wanted, sentence])
  const saved = await readCache(key)
  if (saved) return json(await saved.text())
  await checkLimit(request, env)
  if (!env.AI) return unavailable()

  const messages = [
    { role: 'system', content: WORD_PROMPT },
    { role: 'user', content: JSON.stringify({ word: wanted, sentence }) },
  ]
  let answered = false
  for (const model of MODELS) {
    let failure
    const result = await settle(
      Promise.resolve().then(() => env.AI.run(model, options(messages, 200, 0.1))).catch((error) => { failure = error }),
      FIRST_TEXT_MS,
    )
    if (failure && isQuotaError(failure)) break
    if (!result) continue
    answered = true
    const output = outputOf(result)
    const entry = parseWord(typeof output === 'object' ? JSON.stringify(output) : output, wanted)
    if (entry) {
      store(ctx, key, entry)
      return json(entry)
    }
  }
  return answered ? json({ message: 'Chưa tra được từ này.' }, 502) : unavailable()
}

const ROUTES = { '/ai/chat': chat, '/ai/explain': explain, '/ai/word': word }

export async function handleAi(request, env, ctx) {
  const url = new URL(request.url)
  const handler = Object.hasOwn(ROUTES, url.pathname) ? ROUTES[url.pathname] : null
  if (!handler) return json({ message: 'Không có đường dẫn này.' }, 404)
  if (request.method !== 'POST') return json({ message: 'Chỉ hỗ trợ POST.' }, 405, { allow: 'POST' })
  // Chỉ phục vụ chính website, để trang khác không dùng ké hạn mức mỗi ngày.
  if (request.headers.get('origin') !== url.origin) return json({ message: 'Không được phép.' }, 403)
  try {
    return await handler(request, env, ctx)
  } catch (error) {
    if (error instanceof HttpError) return json({ message: error.message }, error.status)
    console.error('ai', url.pathname, error?.name)
    return unavailable()
  }
}
