import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

let server
let MasterclassPage

before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  ;({ MasterclassPage } = await server.ssrLoadModule('/src/pages/MasterclassPage.jsx'))
})

after(async () => {
  await server?.close()
})

test('masterclass page presents the price, course benefits and a working consultation link', () => {
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(MasterclassPage)))
  for (const text of [
    '699.000đ', '2 đề luyện mới mỗi tuần', '1 đề đánh giá năng lực thường xuyên',
    '3 buổi chữa đề online mỗi tuần', 'Khoảng 40 đề', 'Sở GD&amp;ĐT', 'Bài tập về nhà',
    'Củng cố ngữ pháp', 'Rèn luyện không giới hạn', 'Giải đề xuyên suốt', 'Tăng tốc đúng thời điểm',
  ]) {
    assert.ok(html.includes(text), `Missing course information: ${text}`)
  }
  assert.match(html, /href="[^"]*#tu-van"/)
  assert.match(html, /id="tu-van"/)
  assert.match(html, /href="tel:0356002416"/)
  assert.doesNotMatch(html, /undefined|NaN/)
})
