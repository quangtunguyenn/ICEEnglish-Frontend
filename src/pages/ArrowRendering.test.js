import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

let server
let pages
let ExamPager
const originalStorage = globalThis.localStorage

before(async () => {
  // Trang chủ của khách khác góc học tập của học viên, nên đóng vai khách chưa đăng nhập.
  globalThis.localStorage = { getItem: () => null }
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  pages = await Promise.all(['HomePage', 'AboutPage', 'MasterclassPage', 'HonorsPage'].map(async (name) => {
    const module = await server.ssrLoadModule(`/src/pages/${name}.jsx`)
    return [name, module[name]]
  }))
  ;({ ExamPager } = await server.ssrLoadModule('/src/components/ExamListControls.jsx'))
})

after(async () => {
  await server?.close()
  if (originalStorage === undefined) delete globalThis.localStorage
  else globalThis.localStorage = originalStorage
})

test('page buttons use decorative SVGs instead of platform-dependent glyphs', () => {
  for (const [name, Page] of pages) {
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Page)))
    const buttons = html.match(/<(?:a|button)\b[\s\S]*?<\/(?:a|button)>/g) ?? []
    assert.ok(buttons.length > 0, name)
    for (const button of buttons) {
      assert.doesNotMatch(button, /[↗→↓←✓✕×]/u, name)
      assert.doesNotMatch(button, /<svg(?![^>]*aria-hidden="true")/, `${name}: biểu tượng trong nút phải ẩn với trình đọc màn hình`)
    }
  }
})

test('pagination keeps accessible labels and uses SVG arrows', () => {
  const html = renderToStaticMarkup(createElement(ExamPager, { page: 1, totalPages: 3, onPageChange() {} }))
  assert.doesNotMatch(html, /[←→]/u)
  assert.match(html, /aria-label="Trang trước"[^>]*>[\s\S]*?<svg[^>]*aria-hidden="true"/)
  assert.match(html, /aria-label="Trang sau"[^>]*>[\s\S]*?<svg[^>]*aria-hidden="true"/)
})
