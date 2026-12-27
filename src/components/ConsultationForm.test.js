import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'
import { validateConsultation } from '../utils/consultationValidation.js'

let server
let LoginPage
const pages = {}
const originalStorage = globalThis.localStorage

before(async () => {
  // Trang chủ của khách khác góc học tập của học viên, nên đóng vai khách chưa đăng nhập.
  globalThis.localStorage = { getItem: () => null }
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  for (const name of ['HomePage', 'MasterclassPage', 'HonorsPage']) {
    pages[name] = (await server.ssrLoadModule(`/src/pages/${name}.jsx`))[name]
  }
  ;({ LoginPage } = await server.ssrLoadModule('/src/pages/LoginPage.jsx'))
})

after(async () => {
  await server?.close()
  if (originalStorage === undefined) delete globalThis.localStorage
  else globalThis.localStorage = originalStorage
})

const render = (Page) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Page)))

test('every selling page offers the same short, enabled consultation form', () => {
  for (const [name, Page] of Object.entries(pages)) {
    const html = render(Page)
    assert.match(html, /id="tu-van"/, `${name} thiếu điểm neo của biểu mẫu`)
    const form = html.match(/<form[^>]*class="consultation-form"[\s\S]*?<\/form>/)?.[0]
    assert.ok(form, `${name} thiếu biểu mẫu`)
    for (const field of ['studentName', 'phone', 'targetScore', 'birthYear']) {
      assert.match(form, new RegExp(`name="${field}"`))
    }
    assert.doesNotMatch(form, /disabled/)
    assert.match(form, /<option value="2009" selected="">Lớp 12/)
    assert.deepEqual([...form.matchAll(/type="radio"[^>]*value="(\d+)"/g)].map((match) => match[1]), ['5', '6', '7', '8', '9', '10'])
    assert.match(form, /href="\/chinh-sach-bao-mat"/)
  }
})

test('consultation validates names, years, scores and ten-digit phone numbers', () => {
  const values = {
    studentName: '  Nguyễn   Thị Ánh  ',
    birthYear: '2008',
    targetScore: '8.5',
    phone: '0901234567',
  }
  const validate = (overrides = {}) => {
    const form = new FormData()
    for (const [key, value] of Object.entries({ ...values, ...overrides })) form.set(key, value)
    return validateConsultation(form, 2026)
  }

  assert.deepEqual(validate().payload, {
    studentFullname: 'Nguyễn Thị Ánh', bod: 2008, targetGrade: 8.5, phoneNumberRequest: '0901234567',
  })
  assert.equal(validate({ studentName: 'A' }).field, 'studentName')
  assert.equal(validate({ studentName: 'Học sinh 123' }).field, 'studentName')
  assert.ok(validate({ studentName: "D'Arcy" }).payload)
  for (const birthYear of ['0000', '200', '2027', '']) {
    assert.equal(validate({ birthYear }).field, 'birthYear')
  }
  assert.ok(validate({ birthYear: '1900' }).payload)
  for (const targetScore of ['', '-1', '10.01']) {
    assert.equal(validate({ targetScore }).field, 'targetScore')
  }
  assert.ok(validate({ targetScore: '0' }).payload)
  assert.ok(validate({ targetScore: '10' }).payload)
  // Cách gõ số quen thuộc của người Việt đều được nhận và lưu về cùng một dạng.
  for (const phone of ['0901 234 567', '0901.234.567', '+84 901 234 567', '84901234567']) {
    assert.equal(validate({ phone }).payload?.phoneNumberRequest, '0901234567', phone)
  }
  for (const phone of ['', '091234567', '09123456789', '09a2345678', '+1 901 234 5678']) {
    assert.equal(validate({ phone }).field, 'phone', phone)
  }
})

test('login keeps a labeled password field and an accessible visibility control', () => {
  const html = render(LoginPage)
  const id = html.match(/<label[^>]*for="([^"]+)"[^>]*>Mật khẩu<\/label>/)?.[1]
  assert.ok(id)
  assert.match(html, new RegExp(`<input(?=[^>]*id="${id}")(?=[^>]*type="password")[^>]*>`))
  assert.match(html, /<button(?=[^>]*aria-label="Hiện mật khẩu")(?=[^>]*aria-pressed="false")(?=[^>]*type="button")[^>]*>/)
})

test('login sends people without an account to a free account or the free exams', () => {
  const html = render(LoginPage)
  assert.doesNotMatch(html, /class="consultation-form"/)
  assert.match(html, /href="\/luyen-de"/)
  assert.match(html, /href="\/dang-ky"/)
})
