import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
let growth
let enrollment
let member
let settings
let library

before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  growth = await server.ssrLoadModule('/src/components/admin/GrowthOverview.jsx')
  enrollment = await server.ssrLoadModule('/src/components/admin/EnrollmentAdminSection.jsx')
  member = await server.ssrLoadModule('/src/components/admin/MemberAdminSection.jsx')
  settings = await server.ssrLoadModule('/src/components/admin/SiteSettingsSection.jsx')
  library = await server.ssrLoadModule('/src/components/admin/ImageLibrarySection.jsx')
})

after(async () => {
  await server?.close()
})

const render = (component, props) => renderToStaticMarkup(createElement(component, props))

test('every section renders its loading state on the server', () => {
  for (const component of [growth.GrowthOverview, enrollment.EnrollmentAdminSection, member.MemberAdminSection, settings.SiteSettingsSection, library.ImageLibrarySection]) {
    assert.match(render(component, {}), /Đang tải/)
  }
})

test('growth report shows the work waiting, the funnel and a table next to the chart', () => {
  const data = {
    days: 7, events: { visit: 120, exam_started: 60, from_zalo: 4 }, previous: { visit: 100 },
    daily: [{ day: '2026-12-26', visits: 50, exams: 5, signups: 1, leads: 0 }, { day: '2026-12-27', visits: 70, exams: 6, signups: 2, leads: 1 }],
    members: 12, students: 3, newLeads: 2, openEnrollments: 0, activeThisWeek: 5,
  }
  const html = render(growth.GrowthReport, { data })
  assert.match(html, /khách để lại số đang chờ gọi/)
  assert.doesNotMatch(html, /đơn ghi danh chưa đóng tiền/)
  assert.match(html, /50% của bước trước/)
  assert.match(html, /tăng 20%/)
  assert.match(html, /chưa đủ số để kết luận/)
  assert.match(html, /aria-valuetext="Ngày 27\/12: 70 lượt vào web"/)
  assert.match(html, /<th[^>]*scope="row"[^>]*>26\/12<\/th>/)
  assert.doesNotMatch(html, /NaN|undefined/)
})

const order = {
  id: '1', code: 'ICEK7M3QX', userId: null, fullName: 'Nguyễn <b>An</b>', phone: '0901234567', email: null, note: 'Gọi buổi tối', source: 'tiktok',
  amount: 699000, status: 'CLAIMED', createdAt: '2026-12-26T09:00:00', claimedAt: '2026-12-27T08:30:00', paidAt: null, confirmedBy: null,
}

test('an open order can be confirmed, called or cancelled, and names stay plain text', () => {
  const html = render(enrollment.OrderItem, { order, onAsk() {}, onLink() {} })
  assert.match(html, /Nguyễn &lt;b&gt;An&lt;\/b&gt;/)
  assert.match(html, /699\.000đ/)
  assert.match(html, /ICEK7M3QX/)
  assert.match(html, /Báo đã chuyển lúc 08:30 ngày 27\/12\/2026/)
  assert.match(html, /href="tel:0901234567"/)
  assert.match(html, /href="https:\/\/zalo\.me\/0901234567"/)
  assert.match(html, /Đã nhận tiền/)
  assert.match(html, /Hủy đơn/)
})

test('a paid order offers the link and cannot be cancelled', () => {
  const html = render(enrollment.OrderItem, { order: { ...order, status: 'PAID', paidAt: '2026-12-27T09:00:00', confirmedBy: 'admin' }, onAsk() {}, onLink() {} })
  assert.match(html, /Lấy đường dẫn kích hoạt/)
  assert.doesNotMatch(html, /Hủy đơn|> Đã nhận tiền</)
  assert.match(render(enrollment.OrderQuestion, { kind: 'cancel', order }), /đã báo chuyển khoản/)
  assert.match(render(enrollment.OrderQuestion, { kind: 'confirm', order }), /tạo ngay một tài khoản học viên/)
})

const account = {
  id: '1', role: 'MEMBER', fullName: 'Trần Bình', username: 'binh@example.com', email: 'binh@example.com', emailVerified: true, phone: '0901234567',
  active: true, activated: true, createdAt: '2026-12-01T09:00:00', lastSeenAt: '2026-12-27T07:00:00', examCount: 4, bestScore: 8.25, lastScore: 7.5, targetScore: null, savedWords: 31,
}

test('a free account shows its results and every action; a teacher only gets the link', () => {
  const now = Date.parse('2026-12-27T05:00:00Z')
  const html = render(member.AccountItem, { account, now, onAsk() {} })
  for (const text of ['8,25', '7,5', 'Chưa đặt', '31', 'Hôm nay lúc 07:00', 'Chuyển thành học viên', 'Cấp đường dẫn mới', 'Xóa']) assert.ok(html.includes(text), text)
  const teacher = render(member.AccountItem, { account: { ...account, role: 'TEACHER' }, now, onAsk() {} })
  assert.match(teacher, /Cấp đường dẫn mới/)
  assert.doesNotMatch(teacher, /Chuyển|Xóa|Đề đã làm/)
  assert.doesNotMatch(render(member.AccountItem, { account: { ...account, role: 'ADMIN' }, now, onAsk() {} }), /Cấp đường dẫn mới/)
})

test('issued link panel shows the link and the message to send', () => {
  const html = render(member.IssuedLinkPanel, { name: 'Trần Bình', phone: '0901234567', role: 'STUDENT', link: { purpose: 'ACTIVATE', token: 'tok123', expiresAt: '2027-01-26T09:15:00' } })
  assert.match(html, /\/kich-hoat#tok123/)
  assert.match(html, /Chào Trần Bình, ICE English đã mở tài khoản học viên/)
  assert.match(html, /Chép tin nhắn/)
})

test('settings form fills every field, groups by place and shows the service states', () => {
  const info = {
    teacher: { name: 'Cô Mai', bio: 'Dạy lớp 12' }, schedule: 'Tối thứ hai', openingDate: 'Đầu tháng 1', trial: 'Một buổi', notice: 'Nghỉ Tết', zalo: 'https://zalo.me/0901234567',
    address: 'Thủ Dầu Một', legalName: 'Hộ kinh doanh ICE', bank: { bin: '970436', name: 'Vietcombank', accountNumber: '0123456789', accountName: 'NGUYEN VAN A' },
    googleClientId: '1-a.apps.googleusercontent.com', notifyEmail: 'ice@example.com', campaign: null,
  }
  const html = render(settings.SiteSettingsForm, { view: { info, teacherPhotoVersion: 'ab12', services: { email: true, telegram: false, autoPayment: false } } })
  for (const text of ['Cô Mai', 'Dạy lớp 12', 'Tối thứ hai', 'Đầu tháng 1', 'Một buổi', 'Nghỉ Tết', 'https://zalo.me/0901234567', 'Thủ Dầu Một', 'Hộ kinh doanh ICE', '0123456789', 'NGUYEN VAN A', '1-a.apps', 'ice@example.com']) assert.ok(html.includes(text), text)
  assert.match(html, /<option value="970436" selected="">Vietcombank/)
  assert.match(html, /teacher-photo\?v=ab12/)
  assert.equal(html.match(/Đang chạy/g).length, 1)
  assert.equal(html.match(/Chưa bật/g).length, 3)
  const url = 'https://res.cloudinary.com/ice-anh/image/upload/v1/ice/1-co-mai.webp'
  assert.match(render(settings.SiteSettingsForm, { view: { info, teacherPhotoUrl: url, services: { images: true } } }), /upload\/f_auto,q_auto,c_limit,w_640\/v1\/ice\/1-co-mai\.webp/)
  assert.doesNotMatch(html, /Có thay đổi chưa lưu/)
  // Để trống hết cũng dựng được, không lộ chữ null.
  assert.doesNotMatch(render(settings.SiteSettingsForm, { view: { info: {}, services: {} } }), /null|undefined/)
})

test('an image card names the picture, asks for a small copy and offers copy and delete', () => {
  const html = render(library.ImageCard, { image: { id: 'ice/8233063199-bien-bao-0a1b2c3d', url: 'https://res.cloudinary.com/ice-anh/image/upload/v1/ice/8233063199-bien-bao-0a1b2c3d.webp', width: 800, height: 600, bytes: 52000 }, onCopy() {}, onDelete() {} })
  assert.match(html, /alt="Ảnh bien bao"/)
  assert.match(html, /c_limit,w_480/)
  assert.match(html, /800 x 600, 51 KB/)
  assert.match(html, /Chép vào đề/)
  assert.match(html, />Xóa</)
})
