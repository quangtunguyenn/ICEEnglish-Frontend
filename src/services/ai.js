// Trợ lý AI chạy ở Worker của Cloudflare, cùng tên miền với website. Hết lượt trong ngày, mất mạng hay chạy ở
// máy lập trình thì trang vẫn trả lời được bằng câu hỏi thường gặp đã soạn sẵn.
import {
  CONTACT_ACTION, fold, hideContacts, isInDanger, knownActions, matchFaq, pickActions, SAFETY_REPLY,
} from '../../worker/knowledge.js'
import { toPlainText } from '../utils/plainText.js'

export const MAX_QUESTION = 600
const MAX_MESSAGES = 8
const FIRST_EVENT_MS = 25000
const NEXT_EVENT_MS = 20000
const MAX_LINE = 200000

/** Đọc luồng SSE, trả phần `data` của từng sự kiện dù mạng cắt gói ở bất cứ đâu, kể cả giữa một chữ có dấu. */
export async function* readEvents(stream, signal) {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  const stop = () => { reader.cancel().catch(() => {}) }
  if (signal?.aborted) stop()
  signal?.addEventListener('abort', stop, { once: true })
  let buffer = ''
  let data = []
  let finished = false
  try {
    while (!finished) {
      const { done, value } = await reader.read()
      finished = done
      buffer += done ? `${decoder.decode()}\n\n` : decoder.decode(value, { stream: true })
      if (buffer.length > MAX_LINE) throw new Error('Dữ liệu quá dài')
      const lines = buffer.split('\n')
      buffer = lines.pop()
      for (const raw of lines) {
        const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw
        if (line.startsWith('data:')) data.push(line.slice(line[5] === ' ' ? 6 : 5))
        else if (!line && data.length) {
          const event = data.join('\n')
          data = []
          yield event
        }
      }
    }
  } finally {
    signal?.removeEventListener('abort', stop)
    if (!finished) stop()
  }
}

class AiError extends Error {
  constructor(reason) {
    super(reason === 'busy' ? 'Bạn hỏi hơi nhanh. Đợi khoảng một phút rồi thử lại nhé.' : 'Trợ lý AI đang bận hoặc đã hết lượt hôm nay. Bạn thử lại sau nhé.')
    this.reason = reason
  }
}

function post(path, body, signal) {
  return fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal })
}

/** Gửi câu hỏi và gọi `onText` với toàn bộ chữ đã nhận mỗi khi có thêm. */
async function stream(path, body, { signal, onText } = {}) {
  const abort = new AbortController()
  const stop = () => abort.abort()
  if (signal?.aborted) stop()
  signal?.addEventListener('abort', stop, { once: true })
  let timer = setTimeout(stop, FIRST_EVENT_MS)
  let text = ''
  try {
    const response = await post(path, body, abort.signal)
    if (!response.ok || !response.headers.get('content-type')?.includes('text/event-stream')) {
      throw new AiError(response.status === 429 ? 'busy' : 'unavailable')
    }
    for await (const data of readEvents(response.body, abort.signal)) {
      clearTimeout(timer)
      timer = setTimeout(stop, NEXT_EVENT_MS)
      const event = JSON.parse(data)
      if (typeof event.text === 'string') {
        text += event.text
        onText?.(hideContacts(text))
      }
      if (event.done) {
        if (!text.trim()) throw new AiError('unavailable')
        return { text: hideContacts(text), actions: knownActions(event.actions), safety: event.safety === true, offTopic: event.offTopic === true, cut: event.cut === true }
      }
    }
    throw new AiError('unavailable')
  } catch (error) {
    if (signal?.aborted) return { text: hideContacts(text), actions: [], stopped: true }
    // Đã nhận được một đoạn thì giữ lại, còn hơn bỏ hết vì rớt mạng ở câu cuối.
    if (text.trim()) return { text: hideContacts(text), actions: [], cut: true }
    throw error instanceof AiError ? error : new AiError('unavailable')
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', stop)
  }
}

/** Câu trả lời ICE đã soạn, dùng khi AI không trả lời được. */
export function getPreparedAnswer(question, reason = 'unavailable') {
  const faq = matchFaq(question)
  const intro = reason === 'busy' ? 'Bạn hỏi hơi nhanh nên AI chưa kịp trả lời.' : 'Trợ lý AI đang bận hoặc đã hết lượt hôm nay.'
  const actions = pickActions(question).filter((action) => action.to !== CONTACT_ACTION.to).slice(0, 2)
  return {
    source: 'prepared',
    text: faq
      ? `${intro} Đây là câu trả lời ICE soạn sẵn cho câu hỏi gần nhất:\n\n**${faq.question}**\n\n${faq.answer}`
      : `${intro} ICE chưa có câu trả lời soạn sẵn cho câu này. Bạn thử lại sau, hoặc để lại lời nhắn cho người của ICE nhé.`,
    actions: [...actions, CONTACT_ACTION],
  }
}

/**
 * Hỏi trợ lý. Luôn có câu trả lời: `source` là 'ai', 'prepared' (soạn sẵn), 'off-topic' (từ chối câu ngoài lề) hoặc 'safety' (lời nhắn an toàn).
 * `stopped`: người dùng bấm dừng. `cut`: rớt giữa chừng, chỉ có một phần.
 */
export async function askAssistant(messages, { signal, onText, page = globalThis.location?.pathname } = {}) {
  const question = messages.at(-1)?.content ?? ''
  // Kiểm tra ngay trên máy: không phụ thuộc mạng và lời nhắn không rời khỏi điện thoại.
  if (isInDanger(question)) return { source: 'safety', text: SAFETY_REPLY, actions: [] }
  const history = messages.slice(-MAX_MESSAGES).map(({ role, content }) => ({ role, content: hideContacts(content).slice(0, MAX_QUESTION) }))
  try {
    const { safety, offTopic, ...answer } = await stream('/ai/chat', { messages: history, page }, { signal, onText })
    return { source: safety ? 'safety' : offTopic ? 'off-topic' : 'ai', ...answer }
  } catch (error) {
    return getPreparedAnswer(question, error.reason)
  }
}

// Câu hỏi về từ gạch chân mất nghĩa nếu bỏ luôn dấu gạch.
const plain = (value, max) => toPlainText(String(value ?? '').replace(/<u>([\s\S]*?)<\/u>/gi, '[gạch chân: $1]')).slice(0, max)

/**
 * Giảng kỹ một câu đã nộp, dựa trên lời giải chính thức.
 * `item`: { question, options: {A,B,C,D}, correct, picked, official, passage?, level? } với `level` là điểm hiện tại (0-10).
 * Lỗi thì ném Error có sẵn lời nhắn tiếng Việt.
 */
export function explainAnswer(item, options) {
  return stream('/ai/explain', {
    question: plain(item.question, 1500),
    options: Object.fromEntries(['A', 'B', 'C', 'D'].map((key) => [key, plain(item.options?.[key], 400)])),
    correct: item.correct,
    picked: item.picked || null,
    official: plain(item.official, 3000),
    passage: plain(item.passage, 6000),
    level: Number.isFinite(item.level) ? item.level : null,
  }, options)
}

/** Tra từ theo câu chứa nó: { word, pos, ipa, meaning, note }, hoặc `null` khi AI không trả lời được. */
export async function lookUpWord(word, sentence = '', { signal } = {}) {
  const abort = new AbortController()
  const stop = () => abort.abort()
  if (signal?.aborted) stop()
  signal?.addEventListener('abort', stop, { once: true })
  const timer = setTimeout(stop, FIRST_EVENT_MS)
  try {
    const response = await post('/ai/word', { word: plain(word, 50), sentence: plain(sentence, 400) }, abort.signal)
    if (!response.ok || !response.headers.get('content-type')?.includes('json')) return null
    const entry = await response.json()
    return typeof entry?.meaning === 'string' && fold(entry.word) === fold(word) ? entry : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', stop)
  }
}

const MAX_ANSWER = 8000
// Ký tự ẩn và ký tự đảo chiều chữ có thể làm câu hiện ra khác với nội dung thật.
const INVISIBLE = /[\p{Cc}\p{Cf}]/gu

/** "a **b** c" thành [{ text: 'a ' }, { text: 'b', bold: true }, { text: ' c' }]. */
function parseInline(line) {
  const clean = line
    .replace(/!?\[([^[\]]{1,200})\]\([^()\s]{0,500}\)/g, '$1')
    .replace(/`+/g, '')
  const pieces = clean.split('**')
  return pieces.map((piece, index) => ({
    text: piece.replace(/(^|[\s("“])\*([^*]{1,200})\*(?=$|[\s.,;:!?)"”])/g, '$1$2'),
    // Dấu ** chưa đóng (chữ đang chạy dở) thì để chữ thường.
    bold: index % 2 === 1 && index < pieces.length - 1,
  })).filter((piece) => piece.text)
}

/** Chữ AI viết thành các khối `{ type: 'p', inline }` và `{ type: 'ul', items }`. Không có HTML, không có đường link. */
export function parseAnswer(value) {
  const blocks = []
  for (const raw of String(value ?? '').slice(0, MAX_ANSWER).split(/\r\n?|\n/)) {
    const line = raw.replace(/\t/g, ' ').replace(INVISIBLE, '').trim()
    if (!line || /^(?:[-*_]\s?){3,}$/.test(line)) continue
    const bullet = line.match(/^[-*•]\s+(.*)$/)
    const inline = parseInline(bullet ? bullet[1] : line.replace(/^#{1,6}\s+/, ''))
    if (!inline.length) continue
    if (!bullet) blocks.push({ type: 'p', inline })
    else if (blocks.at(-1)?.type === 'ul') blocks.at(-1).items.push(inline)
    else blocks.push({ type: 'ul', items: [inline] })
  }
  return blocks
}

/** Bản đọc cho trình đọc màn hình: chỉ còn chữ. */
export const toSpokenText = (value) => parseAnswer(value)
  .flatMap((block) => (block.type === 'ul' ? block.items : [block.inline]))
  .map((inline) => inline.map((piece) => piece.text).join(''))
  .join('\n')
