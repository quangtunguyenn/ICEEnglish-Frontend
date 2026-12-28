import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

let server
let SiteFooter

before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  ;({ SiteFooter } = await server.ssrLoadModule('/src/components/SiteFooter.jsx'))
})

after(async () => {
  await server?.close()
})

test('footer shows real contacts only and links to every public page', () => {
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(SiteFooter)))

  assert.match(html, /href="tel:0356002416"[^>]*>[\s\S]*?0356 002 416<\/a>/)
  assert.match(html, /href="tel:0327357150"[^>]*>[\s\S]*?0327 357 150<\/a>/)
  // Tên miền chưa có hộp thư nên không hiện địa chỉ email mà khách viết tới sẽ mất.
  assert.doesNotMatch(html, /mailto:|@iceenglish\.vn/)
  assert.match(html, /href="https:\/\/www\.tiktok\.com\/@iceenglishluyenthithptqg"/)
  assert.match(html, /href="https:\/\/www\.facebook\.com\/website\.iceenglish\.vn"/)
  // Thông tin chưa có thì ẩn hẳn, không hiện chữ giữ chỗ hay liên kết rỗng.
  assert.doesNotMatch(html, /[Cc]hưa cập nhật|undefined|null/)
  assert.doesNotMatch(html, /href="(?:#|mailto:|tel:|)"/)
  for (const route of ['/ve-chung-toi', '/khoa-hoc/ice-masterclass', '/vinh-danh', '/luyen-de', '/thi-thu', '/tu-vung', '/doc-hieu', '/gia-su', '/giu-cho', '/cach-lam-bai', '/lo-trinh', '/phu-huynh', '/chinh-sach-bao-mat']) {
    assert.ok(html.includes(`href="${route}"`), `Missing footer link: ${route}`)
  }
})
