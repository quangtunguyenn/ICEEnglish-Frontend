import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { askAssistant, explainAnswer, getPreparedAnswer, lookUpWord, parseAnswer, readEvents, toSpokenText } from './ai.js'

const encoder = new TextEncoder()
const realFetch = globalThis.fetch
afterEach(() => { globalThis.fetch = realFetch })

function streamOf(text, size) {
  const bytes = encoder.encode(text)
  let at = 0
  return new ReadableStream({
    pull(controller) {
      if (at >= bytes.length) return controller.close()
      controller.enqueue(bytes.slice(at, at + size))
      at += size
    },
  })
}

const reply = (events, size = 5) => new Response(streamOf(events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(''), size), {
  headers: { 'content-type': 'text/event-stream' },
})
const question = (content) => [{ role: 'user', content }]

test('events survive any chunk boundary, CRLF, comments and a missing last blank line', async () => {
  const source = ': ping\r\n\r\ndata: một\r\n\r\nevent: x\r\ndata: hai\r\ndata: ba\r\n\r\ndata:điểm cuối'
  for (let size = 1; size <= 20; size += 1) {
    const events = []
    for await (const event of readEvents(streamOf(source, size))) events.push(event)
    assert.deepEqual(events, ['một', 'hai\nba', 'điểm cuối'], `gói ${size} byte`)
  }
})

test('assistant streams text and accepts only known buttons', async () => {
  let sent
  globalThis.fetch = async (url, options) => {
    sent = { url, body: JSON.parse(options.body) }
    return reply([{ text: 'Chào ' }, { text: 'bạn' }, { done: true, actions: [{ label: 'Bấm đi', to: 'https://evil.test' }, { label: 'Sai nhãn', to: '/luyen-de' }] }])
  }
  const seen = []
  const messages = [...Array.from({ length: 9 }, () => ({ role: 'user', content: 'cũ', actions: [], source: 'ai' })), { role: 'user', content: 'Số em là 0912345678' }]
  const answer = await askAssistant(messages, { onText: (text) => seen.push(text), page: '/luyen-de' })
  assert.deepEqual(seen, ['Chào ', 'Chào bạn'])
  assert.equal(answer.source, 'ai')
  assert.deepEqual(answer.actions, [{ label: 'Luyện đề', to: '/luyen-de' }])
  assert.equal(sent.url, '/ai/chat')
  assert.equal(sent.body.messages.length, 8)
  assert.deepEqual(sent.body.messages.at(-1), { role: 'user', content: 'Số em là [đã ẩn số]' })
})

test('quota, network and dev-server failures fall back to a prepared answer that says so', async () => {
  const failures = [
    async () => Response.json({ message: 'x' }, { status: 503 }),
    async () => { throw new TypeError('mất mạng') },
    async () => new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } }),
    async () => reply([{ done: true }]),
    async () => reply([]),
  ]
  for (const failure of failures) {
    globalThis.fetch = failure
    const answer = await askAssistant(question('học phí bao nhiêu'))
    assert.equal(answer.source, 'prepared')
    assert.match(answer.text, /soạn sẵn/)
    assert.match(answer.text, /gồm những gì/)
    assert.equal(answer.actions.at(-1).to, '/#tu-van')
  }
  globalThis.fetch = async () => Response.json({}, { status: 429 })
  assert.match((await askAssistant(question('abc'))).text, /hỏi hơi nhanh/)
  assert.match(getPreparedAnswer('xyz').text, /chưa có câu trả lời soạn sẵn/)
})

test('a dropped connection keeps what was received; stopping keeps it too', async () => {
  globalThis.fetch = async () => reply([{ text: 'Một phần' }])
  assert.deepEqual(await askAssistant(question('hi')), { source: 'ai', text: 'Một phần', actions: [], cut: true })

  const abort = new AbortController()
  globalThis.fetch = async () => new Response(new ReadableStream({
    start(controller) { controller.enqueue(encoder.encode('data: {"text":"Đang"}\n\n')) },
  }), { headers: { 'content-type': 'text/event-stream' } })
  const answer = await askAssistant(question('hi'), { signal: abort.signal, onText: () => abort.abort() })
  assert.deepEqual(answer, { source: 'ai', text: 'Đang', actions: [], stopped: true })
})

test('danger words are answered on the device without any request', async () => {
  globalThis.fetch = () => assert.fail('không được gửi đi')
  const answer = await askAssistant(question('em khong muon song nua'))
  assert.equal(answer.source, 'safety')
  assert.match(answer.text, /111/)
})

test('explain sends plain text with underlines kept, and throws a readable error', async () => {
  let body
  globalThis.fetch = async (url, options) => { body = JSON.parse(options.body); return reply([{ text: 'x' }, { done: true }]) }
  const item = { question: '<p>The word <u>they</u> refers to</p>', options: { A: '<b>a</b>', B: 'b' }, correct: 'A', picked: '', official: 'vì **a**' }
  assert.equal((await explainAnswer(item)).text, 'x')
  assert.equal(body.question, 'The word [gạch chân: they] refers to')
  assert.deepEqual(body.options, { A: 'a', B: 'b', C: '', D: '' })
  assert.equal(body.picked, null)
  globalThis.fetch = async () => Response.json({}, { status: 503 })
  await assert.rejects(explainAnswer(item), /Trợ lý AI đang bận/)
})

test('word lookup gives the entry or null', async () => {
  globalThis.fetch = async () => Response.json({ word: 'donate', pos: 'v', ipa: '', meaning: 'quyên góp', note: '' })
  assert.equal((await lookUpWord('Donate', 'x')).meaning, 'quyên góp')
  assert.equal(await lookUpWord('other', 'x'), null)
  globalThis.fetch = async () => Response.json({}, { status: 502 })
  assert.equal(await lookUpWord('donate', 'x'), null)
})

test('the text parser knows paragraphs, bold and bullets only', () => {
  assert.deepEqual(parseAnswer('## Tiêu đề\nMột **hai** ba\n\n- x\n* **y**\n1. z'), [
    { type: 'p', inline: [{ text: 'Tiêu đề', bold: false }] },
    { type: 'p', inline: [{ text: 'Một ', bold: false }, { text: 'hai', bold: true }, { text: ' ba', bold: false }] },
    { type: 'ul', items: [[{ text: 'x', bold: false }], [{ text: 'y', bold: true }]] },
    { type: 'p', inline: [{ text: '1. z', bold: false }] },
  ])
  assert.equal(toSpokenText('đang **chạy dở'), 'đang chạy dở')
  assert.equal(toSpokenText('[Bấm đây](javascript:alert(1)) và [web](https://evil.test)'), '[Bấm đây](javascript:alert(1)) và web')
  assert.equal(toSpokenText('a\u202Eb\u200Bc\u0007'), 'abc')
  assert.deepEqual(parseAnswer(null), [])
})

test('hostile text is handled quickly', () => {
  const started = Date.now()
  for (const piece of ['**', '[', '](', '*a', '`', '- ', '<script>', '# ', '![a](']) {
    parseAnswer(piece.repeat(20000))
    parseAnswer(`${piece}\n`.repeat(20000))
  }
  assert.ok(Date.now() - started < 1000)
})
