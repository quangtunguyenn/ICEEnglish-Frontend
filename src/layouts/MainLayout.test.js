import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

let server
let MainLayout
let getProfileInitial
let token = null
const STUDENT = `x.${Buffer.from(JSON.stringify({ role: 'STUDENT', userId: '1' })).toString('base64url')}.x`
const originalStorage = globalThis.localStorage

before(async () => {
  globalThis.localStorage = { getItem: (key) => key === 'accessToken' ? token : null }
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  ;({ MainLayout } = await server.ssrLoadModule('/src/layouts/MainLayout.jsx'))
  ;({ getProfileInitial } = await server.ssrLoadModule('/src/utils/profile.js'))
})

after(async () => {
  await server?.close()
  if (originalStorage === undefined) delete globalThis.localStorage
  else globalThis.localStorage = originalStorage
})

function renderLayout(path = '/') {
  return renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [path] }, createElement(MainLayout)))
}

test('site footer appears on browsing pages but not immersive exam or homework pages', () => {
  token = null
  for (const path of ['/', '/ve-chung-toi', '/vinh-danh', '/luyen-de', '/thi-thu', '/luyen-de/123/lich-su', '/bai-hoc']) {
    assert.match(renderLayout(path), /<footer\b/, path)
  }
  for (const path of ['/luyen-de/123', '/thi-thu/123', '/thi-thu/123/vao-phong', '/bai-hoc/123/bai-tap']) {
    const html = renderLayout(path)
    assert.doesNotMatch(html, /<footer\b/, path)
    // Đang làm bài thì không có menu nào kéo học sinh đi chỗ khác.
    assert.doesNotMatch(html, /aria-label="Điều hướng chính"/, path)
  }
})

test('every page has exactly one main landmark and a skip link to it', () => {
  for (const path of ['/', '/luyen-de', '/thi-thu/123/vao-phong']) {
    const html = renderLayout(path)
    assert.equal((html.match(/<main\b/g) ?? []).length, 1, path)
    assert.match(html, /<main[^>]*id="noi-dung"/, path)
  }
  assert.match(renderLayout('/'), /href="#noi-dung"/)
})

test('guest sees login and the free trial instead of logout', () => {
  token = null
  const html = renderLayout()
  assert.match(html, />Đăng nhập</)
  assert.match(html, />Học thử miễn phí</)
  assert.match(html, /href="\/giu-cho"/)
  assert.match(html, /href="\/dang-ky"/)
  assert.doesNotMatch(html, /Đăng xuất/)
  assert.doesNotMatch(html, /aria-label="Tài khoản"/)
})

test('the assistant is offered on browsing pages and never during an exam', () => {
  token = null
  assert.match(renderLayout('/'), /[Tt]rợ lý/)
  assert.doesNotMatch(renderLayout('/luyen-de/123'), /[Tt]rợ lý/)
})

test('signed-in user sees a closed account menu instead of login and the trial', () => {
  token = STUDENT
  const html = renderLayout()
  assert.match(html, /aria-expanded="false" aria-label="Tài khoản"/)
  assert.doesNotMatch(html, /Đăng xuất/)
  assert.doesNotMatch(html, />Đăng nhập</)
  assert.doesNotMatch(html.slice(0, html.indexOf('<main')), /Học thử miễn phí/)
})

test('avatar uses the first letter of the last name component, preserving Vietnamese accents', () => {
  assert.equal(getProfileInitial('Nguyễn Quang Tứ'), 'T')
  assert.equal(getProfileInitial('  Nguyễn   Tiến Đạt  '), 'Đ')
  assert.equal(getProfileInitial('Nguyễn A\u0301nh'), 'Á')
  assert.equal(getProfileInitial(' '), '')
  assert.equal(getProfileInitial(null), '')
})

const getMainNav = (html) => {
  const start = html.indexOf('aria-label="Điều hướng chính"')
  return [...html.slice(start, html.indexOf('</nav>', start)).matchAll(/href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map((match) => [match[2], match[1]])
}

test('guest navigation starts with the weekly campaign and keeps the course next to the results', () => {
  token = null
  assert.deepEqual(getMainNav(renderLayout()), [
    ['Giả sử mai thi', '/gia-su'],
    ['Luyện đề', '/luyen-de'],
    ['Thi thử', '/thi-thu'],
    ['Từ vựng', '/tu-vung'],
    ['Đọc hiểu', '/doc-hieu'],
    ['Khóa học', '/khoa-hoc/ice-masterclass'],
    ['Kết quả', '/vinh-danh'],
  ])
})

test('student navigation starts from the study corner and has no sales links', () => {
  token = STUDENT
  assert.deepEqual(getMainNav(renderLayout()), [
    ['Góc học tập', '/'],
    ['Luyện đề', '/luyen-de'],
    ['Ôn tập', '/on-tap'],
    ['Từ vựng', '/tu-vung'],
    ['Thi thử', '/thi-thu'],
    ['Đọc hiểu', '/doc-hieu'],
  ])
})

test('the current page is marked in the main navigation', () => {
  token = null
  const html = renderLayout('/thi-thu')
  const start = html.indexOf('aria-label="Điều hướng chính"')
  const nav = html.slice(start, html.indexOf('</nav>', start))
  assert.equal((nav.match(/aria-current="page"/g) ?? []).length, 1)
  assert.match(nav, /aria-current="page"[^>]*href="\/thi-thu"/)
})
