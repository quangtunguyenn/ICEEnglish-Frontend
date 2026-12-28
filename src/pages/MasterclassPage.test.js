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

test('masterclass page presents the price, the real class week and ways to join, try or ask', () => {
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(MasterclassPage)))
  for (const text of [
    '699.000đ', '2 đề ACA mỗi tuần, được giảng viên ICE chữa online', '3 buổi extra class online',
    'Khoảng 40 đề', 'Sở GD&amp;ĐT', 'Bấm ghi danh chưa mất tiền',
    'Củng cố ngữ pháp', 'Rèn luyện không giới hạn', 'Giải đề xuyên suốt', 'Tăng tốc đúng thời điểm',
  ]) {
    assert.ok(html.includes(text), `Missing course information: ${text}`)
  }
  assert.match(html, /href="\/ghi-danh"/)
  assert.match(html, /href="\/giu-cho"/)
  assert.match(html, /href="[^"]*#tu-van"/)
  assert.match(html, /id="tu-van"/)
  assert.match(html, /href="tel:0356002416"/)
  // Lớp chỉ dạy online, không mời tới lớp.
  assert.doesNotMatch(html, /undefined|NaN|buổi chữa đề online mỗi tuần|tới lớp học thử/)
})
