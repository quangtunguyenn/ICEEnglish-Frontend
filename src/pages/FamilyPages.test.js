import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

let server
let modules

const ORDER = { id: '3f2b8c1e-5a77-4d0e-9b1c-0a1b2c3d4e5f', code: 'ICEK7M3QX', fullName: 'Nguyễn <b>An</b>', amount: 699000, status: 'PENDING', needsActivation: false }
const BANK = { bin: '970436', name: 'Vietcombank', accountNumber: '0123456789', accountName: 'CONG TY THU NGHIEM' }
const TODAY = 20800
const noop = () => {}

function render(Component, props = {}, path = '/') {
  return renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [path] }, createElement(Component, props)))
}
const renderOrder = (order, props) => render(modules.OrderView, { order: { ...ORDER, ...order }, siteReady: true, stopped: false, onChange: noop, onRecheck: noop, onForget: noop, ...props })

before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  const load = (path) => server.ssrLoadModule(path)
  modules = {
    ...await load('/src/pages/ParentsPage.jsx'),
    ...await load('/src/pages/EnrollPage.jsx'),
    ...await load('/src/pages/ReportPage.jsx'),
    ...await load('/src/pages/AccountPage.jsx'),
    ...await load('/src/components/enroll/OrderView.jsx'),
    ...await load('/src/components/enroll/EnrollStart.jsx'),
    ...await load('/src/components/account/ReportView.jsx'),
    ...await load('/src/components/account/AccountSections.jsx'),
  }
})

after(async () => {
  await server?.close()
})

test('parents page renders on the server with one h1, one price and real contacts', () => {
  const html = render(modules.ParentsPage)
  assert.equal(html.match(/<h1/g).length, 1)
  assert.equal(html.match(/699\.000đ/g).length, 1)
  assert.match(html, /href="tel:0356002416"/)
  assert.match(html, /href="\/ghi-danh"/)
  assert.match(html, /Không ai hứa trước được điểm thi/)
  assert.doesNotMatch(html, /undefined|null|NaN|zalo\.me|Giảng viên:|—/)
})

test('enrolment page starts with the form and says nothing is charged yet', () => {
  const html = render(modules.EnrollPage, {}, '/ghi-danh')
  assert.match(html, /chưa mất tiền/)
  for (const name of ['fullName', 'phone', 'email', 'note']) assert.match(html, new RegExp(`name="${name}"`))
  assert.doesNotMatch(html, /undefined|null|—/)
  assert.match(render(modules.EnrollPage, {}, '/ghi-danh#abc'), /Không tìm thấy đơn này/)
  assert.match(render(modules.EnrollStart, { session: { role: 'STUDENT' }, info: {}, onCreated: noop }), /đã là học viên rồi/)
})

test('a pending order shows transfer details only when a bank account is set', () => {
  const withBank = renderOrder({}, { bank: BANK })
  for (const text of ['Vietcombank', '0123456789', 'CONG TY THU NGHIEM', '699.000đ', 'ICEK7M3QX', 'Tôi đã chuyển khoản', '18 tuổi']) assert.ok(withBank.includes(text), text)
  assert.equal(withBank.match(/aria-label="Chép /g).length, 5)
  assert.doesNotMatch(withBank, /<b>An/)

  const withoutBank = renderOrder({}, { zalo: 'https://zalo.me/0900000000' })
  assert.match(withoutBank, /ICE sẽ gọi/)
  assert.match(withoutBank, /href="tel:0356002416"/)
  assert.match(withoutBank, /zalo\.me/)
  assert.doesNotMatch(withoutBank, /Tôi đã chuyển khoản|Chép/)

  // Chưa biết có tài khoản ngân hàng hay không thì chưa kết luận gì.
  assert.doesNotMatch(renderOrder({}, { siteReady: false }), /ICE sẽ gọi/)
})

test('other order states stop asking for money', () => {
  const claimed = renderOrder({ status: 'CLAIMED' }, { bank: BANK, stopped: true })
  assert.match(claimed, /đang đối chiếu/)
  assert.match(claimed, /Kiểm tra lại/)
  const cancelled = renderOrder({ status: 'CANCELLED' }, { bank: BANK })
  const paid = renderOrder({ status: 'PAID' }, { bank: BANK })
  assert.match(cancelled, /đừng chuyển khoản/)
  assert.match(paid, /href="\/dang-nhap"/)
  for (const html of [claimed, cancelled, paid]) assert.doesNotMatch(html, /Tôi đã chuyển khoản/)
  for (const html of [cancelled, paid]) assert.doesNotMatch(html, /0123456789/)
  assert.match(claimed, /<details[^>]*>[\s\S]*Xem lại thông tin chuyển khoản[\s\S]*0123456789/)
})

test('report page covers loading, full, empty and closed reports', () => {
  assert.match(render(modules.ReportPage, {}, '/bao-cao/x'), /Đang tải/)
  const at = TODAY * 86400000
  const full = render(modules.ReportView, {
    today: TODAY,
    report: {
      name: 'An',
      history: {
        a: { examId: '1', title: 'Đề <i>1</i>', score: 5, at: at - 86400000, parts: { CLOZE_TEST: [9, 12], READING_8: [2, 8] } },
        b: { examId: '2', title: 'Đề 2', score: 6.5, at, parts: { CLOZE_TEST: [10, 12], READING_8: [3, 8] } },
      },
      days: { '2026-12-13': { e: 1 } },
      goal: { target: 8 },
      words: 40,
      updatedAt: '2026-12-13T08:30:00',
    },
  })
  assert.match(full, /Việc học tiếng Anh của An/)
  assert.match(full, /Đề gần nhất được 6,5 điểm, cao hơn/)
  assert.match(full, /Điền từ: đúng 19\/24 câu/)
  assert.match(full, /Đọc hiểu ngắn: đúng 5\/16 câu/)
  assert.match(full, /40 từ trong sổ/)
  assert.doesNotMatch(full, /<i>1|undefined|NaN|null|—/)

  const empty = render(modules.ReportView, { today: TODAY, report: { name: '', history: {}, days: {}, goal: null, words: 0, updatedAt: null } })
  assert.match(empty, /Chưa có gì để xem/)
  assert.doesNotMatch(empty, /undefined|NaN|null|—/)
  assert.match(render(modules.ReportClosed), /không còn mở/)
})

test('account page explains itself to visitors and protects students from deleting by mistake', () => {
  const visitor = render(modules.AccountPage, {}, '/tai-khoan')
  assert.match(visitor, /href="\/dang-nhap"/)
  assert.match(visitor, /href="\/dang-ky"/)
  assert.match(render(modules.DeleteSection, { profile: { role: 'STUDENT' }, onDeleted: noop }), /gọi ICE/)
  assert.doesNotMatch(render(modules.DeleteSection, { profile: { role: 'STUDENT' }, onDeleted: noop }), /<button/)
  const google = { email: 'a@example.com', emailVerified: true, hasPassword: false }
  assert.match(render(modules.PasswordSection, { profile: google, canSend: true }), /đường dẫn đặt mật khẩu/)
  assert.doesNotMatch(render(modules.PasswordSection, { profile: google, canSend: false }), /<button/)
})
