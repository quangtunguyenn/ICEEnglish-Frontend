import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

let server
const load = async (name) => (await server.ssrLoadModule(`/src/components/chat/${name}.jsx`))[name]
const render = (component, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(component, props)))

before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
})

after(async () => {
  delete globalThis.sessionStorage
  await server?.close()
})

test('model text never becomes HTML or a link', async () => {
  const html = render(await load('AnswerText'), {
    text: '<img src=x onerror=alert(1)>\n**<script>x</script>**\n- [web](https://evil.test)\n<a href="javascript:x">y</a>',
  })
  assert.doesNotMatch(html, /<(?:img|script|a)\b/)
  assert.match(html, /&lt;img src=x/)
  assert.match(html, /<strong[^>]*>&lt;script&gt;/)
  assert.doesNotMatch(html, /https:\/\/evil/)
})

test('the floating button is labelled and moves above the tab bar', async () => {
  const ChatWidget = await load('ChatWidget')
  const html = render(ChatWidget, { raised: true })
  assert.match(html, /aria-haspopup="dialog"/)
  assert.match(html, /aria-label="Hỏi trợ lý AI"/)
  assert.match(html, /5\.25rem/)
  assert.doesNotMatch(render(ChatWidget, {}), /5\.25rem/)
})

test('an empty chat shows suggestions and the privacy note', async () => {
  const html = render(await load('ChatPanel'), { onClose() {} })
  assert.match(html, /<dialog aria-labelledby="chat-title"/)
  assert.match(html, /Trợ lý AI, không phải người thật/)
  assert.match(html, /Cách làm bài sắp xếp câu\?/)
  assert.match(html, /AI có thể sai, đừng gửi số điện thoại hay mật khẩu/)
  assert.match(html, /aria-label="Gửi câu hỏi"/)
})

test('saved history is restored, with help lines and labels where they belong', async () => {
  globalThis.sessionStorage = {
    getItem: () => JSON.stringify([
      { role: 'system', content: 'ẩn' }, null, { role: 'user', content: '<b>hỏi</b>' },
      { role: 'assistant', content: 'an toàn', source: 'safety' },
      { role: 'assistant', content: 'có sẵn', source: 'prepared', actions: [{ label: 'Nhắn người thật', to: '/#tu-van' }] },
    ]),
  }
  const html = render(await load('ChatPanel'), { onClose() {} })
  assert.doesNotMatch(html, /ẩn<|<b>/)
  assert.match(html, /href="tel:111"/)
  assert.match(html, /href="tel:115"/)
  assert.match(html, /Câu trả lời soạn sẵn, không phải AI/)
  assert.match(html, /href="\/#tu-van"/)
  assert.match(html, /Hỏi lại câu này/)
})

test('explain button needs an official answer', async () => {
  const ExplainMore = await load('ExplainMore')
  const props = { question: 'q', options: { A: 'a', B: 'b' }, correct: 'A', picked: 'B', official: 'vì a' }
  assert.match(render(ExplainMore, props), /Giảng kỹ hơn/)
  assert.equal(render(ExplainMore, { ...props, official: '' }), '')
  assert.equal(render(ExplainMore, { ...props, correct: null }), '')
})
