import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

let server
let growth

before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  growth = await server.ssrLoadModule('/src/components/admin/growth.js')
})

after(async () => {
  await server?.close()
})

test('funnel adds up related events and compares with the step before and the period before', () => {
  const steps = growth.buildFunnel(
    { visit: 400, mini_test_started: 60, exam_started: 40, mini_test_finished: 50, exam_submitted: 10, lead: 5, seat_reserved: 3, enroll_created: 2, enroll_paid: 1 },
    { visit: 200, mini_test_started: 100, lead: 20 },
  )
  assert.deepEqual(steps.map((step) => step.count), [400, 100, 60, 8, 2, 1])
  assert.equal(steps[0].conversion, null)
  assert.equal(steps[1].conversion, '25% của bước trước')
  assert.equal(steps[3].conversion, '13% của bước trước')
  assert.equal(steps[4].conversion, 'chưa đủ số để kết luận')
  assert.deepEqual(steps[0].change, { tone: 'up', text: 'tăng 100%' })
  assert.deepEqual(steps[1].change, { tone: 'same', text: 'gần như không đổi' })
  assert.deepEqual(steps[3].change, { tone: 'unknown', text: 'chưa đủ số để kết luận' })
})

test('a base of 29 is not enough, 30 is', () => {
  assert.equal(growth.describeConversion(29, 29), growth.NOT_ENOUGH)
  assert.equal(growth.describeConversion(3, 30), '10% của bước trước')
  assert.equal(growth.describeConversion(1, 400), '0,3% của bước trước')
  assert.equal(growth.describeConversion(45, 30), 'nhiều lượt hơn bước trước')
  assert.equal(growth.describeChange(60, 29).tone, 'unknown')
  assert.deepEqual(growth.describeChange(15, 30), { tone: 'down', text: 'giảm 50%' })
})

test('empty data never produces NaN', () => {
  assert.ok(growth.buildFunnel({}, undefined).every((step) => step.count === 0 && step.width === 0))
  assert.equal(growth.buildChannels({}).total, 0)
  const chart = growth.buildDailyChart([{ day: '2026-12-27', visits: 0 }], 'visits')
  assert.equal(chart.peak, null)
  assert.doesNotMatch(chart.line + chart.area, /NaN|Infinity/)
  assert.equal(growth.buildDailyChart([], 'visits').area, '')
})

test('usage ranks the features and tells how many readings are read to the end', () => {
  const few = growth.buildUsage({ reading_started: 20, reading_done: 12, traps_done: 15, stage_done: 9 }, {})
  assert.deepEqual(few.rows.slice(0, 3).map((row) => [row.id, row.count]), [['traps', 15], ['reading', 12], ['climb', 9]])
  assert.equal(few.finished, null)
  const many = growth.buildUsage({ reading_started: 80, reading_done: 60, chat_asked: 5, ai_explained: 7 }, { reading_done: 40 })
  assert.equal(many.finished, '75%')
  assert.deepEqual(many.rows[0].change, { tone: 'up', text: 'tăng 50%' })
  assert.equal(many.rows[1].count, 12)
  assert.ok(growth.buildUsage({}, undefined).rows.every((row) => row.count === 0 && row.width === 0))
})

test('channels are ranked and hide shares while numbers are small', () => {
  const small = growth.buildChannels({ from_tiktok: 3, from_zalo: 9 })
  assert.deepEqual(small.rows.slice(0, 2).map((row) => [row.label, row.share]), [['Zalo', null], ['TikTok', null]])
  assert.equal(growth.buildChannels({ from_tiktok: 30, from_zalo: 10 }).rows[0].share, '75%')
})

test('chart axis has whole number ticks and points stay inside', () => {
  assert.deepEqual([0, 1, 3, 9, 11, 41, 100, 101].map(growth.niceMax), [2, 2, 4, 10, 20, 60, 100, 200])
  const chart = growth.buildDailyChart([{ day: '2026-12-26', leads: 1 }, { day: '2026-12-27', leads: 4 }], 'leads')
  assert.deepEqual(chart.points.map(({ label, x, y }) => [label, x, y]), [['26/12', 0, 75], ['27/12', 100, 0]])
  assert.equal(chart.total, 5)
  assert.equal(chart.peak.label, '27/12')
})

test('server times are read as Vietnam wall time in any time zone', () => {
  assert.equal(growth.formatServerTime('2026-12-27T00:05:11.123456'), '00:05 ngày 27/12/2026')
  assert.equal(growth.formatServerTime(null), '')
  // 23:30 UTC ngày 26 đã là 06:30 sáng 27 ở Việt Nam.
  const now = Date.parse('2026-12-26T23:30:00Z')
  assert.equal(growth.describeSeen('2026-12-27T06:10:00', now), 'Hôm nay lúc 06:10')
  assert.equal(growth.describeSeen('2026-12-26T23:59:00', now), 'Hôm qua lúc 23:59')
  assert.equal(growth.describeSeen('2026-12-20T08:00:00', now), '7 ngày trước')
  assert.equal(growth.describeSeen('2026-10-01T08:00:00', now), 'Ngày 01/10/2026')
  assert.equal(growth.describeSeen(null, now), 'Chưa vào lần nào')
})

test('orders: claimed first with the longest wait on top, then held, paid, cancelled', () => {
  const order = (id, status, createdAt, claimedAt = null) => ({ id, status, createdAt, claimedAt, fullName: `Đỗ Thị ${id}`, phone: '0901234567', code: `ICE${id}` })
  const orders = [
    order('A', 'CANCELLED', '2026-12-27T10:00:00'),
    order('B', 'PAID', '2026-12-27T09:00:00'),
    order('C', 'PENDING', '2026-12-25T09:00:00'),
    order('D', 'PENDING', '2026-12-26T09:00:00'),
    order('E', 'CLAIMED', '2026-12-20T09:00:00', '2026-12-27T08:00:00'),
    order('F', 'CLAIMED', '2026-12-26T09:00:00', '2026-12-26T10:00:00'),
  ]
  assert.deepEqual(growth.arrangeOrders(orders).map((item) => item.id), ['F', 'E', 'D', 'C', 'B', 'A'])
  assert.deepEqual(growth.arrangeOrders(orders, 'open').length, 4)
  assert.deepEqual(growth.arrangeOrders(orders, 'all', 'do thi b').map((item) => item.id), ['B'])
  assert.equal(growth.arrangeOrders(orders, 'all', '0901 234').length, 6)
})

test('account link message carries the link, its limit and the right purpose', () => {
  const link = { purpose: 'ACTIVATE', token: 'abc_-9', expiresAt: '2027-01-26T09:15:00' }
  assert.match(growth.accountLinkUrl(link.token), /^https:\/\/[^/]+\/kich-hoat#abc_-9$/)
  const paid = growth.accountLinkMessage({ name: 'Lan', link, paid: true })
  assert.match(paid, /^Chào Lan, ICE English đã nhận học phí/)
  assert.ok(paid.includes(growth.accountLinkUrl(link.token)) && paid.includes('09:15 ngày 26/01/2027'))
  assert.match(growth.accountLinkMessage({ name: 'Lan', link, role: 'TEACHER' }), /tài khoản giáo viên/)
  assert.match(growth.accountLinkMessage({ name: 'Lan', link: { ...link, purpose: 'RESET' } }), /đặt lại mật khẩu/)
})

test('account actions follow the limits of the server and name the person', () => {
  assert.deepEqual(growth.accountActions('MEMBER'), { link: true, changeTo: 'STUDENT', remove: true })
  assert.deepEqual(growth.accountActions('STUDENT'), { link: true, changeTo: 'MEMBER', remove: false })
  assert.deepEqual(growth.accountActions('ADMIN'), { link: false, changeTo: null, remove: false })
  for (const kind of ['link', 'role', 'remove']) {
    assert.match(growth.describeAccountAction(kind, { role: 'MEMBER', fullName: 'Lan Anh' }).title, /Lan Anh/)
  }
})

test('settings keep the campaign and unknown fields, and empty text becomes null', () => {
  const latest = {
    teacher: { name: 'Cô A', bio: 'Cũ' }, schedule: 'Tối', campaign: { off: false, schools: ['Trường B'], lessonVideo: null }, later: 1,
    bank: { bin: '970436', name: 'Vietcombank', accountNumber: '0123', accountName: 'CO A' },
  }
  assert.deepEqual(growth.formToSettings(latest, growth.settingsToForm(latest)).bank, latest.bank)
  const form = { ...growth.settingsToForm(latest), schedule: '  ', teacherBio: ' Mới ', bankBin: '970422', bankNumber: '12 34 56' }
  const next = growth.formToSettings(latest, form)
  assert.deepEqual(next.campaign, latest.campaign)
  assert.equal(next.later, 1)
  assert.equal(next.schedule, null)
  assert.deepEqual(next.teacher, { name: 'Cô A', bio: 'Mới' })
  assert.deepEqual(next.bank, { bin: '970422', name: 'MB Bank', accountNumber: '123456', accountName: 'CO A' })
})

test('half filled settings are caught before saving', () => {
  const empty = growth.settingsToForm({})
  assert.equal(growth.findSettingsProblem(empty), '')
  assert.match(growth.findSettingsProblem({ ...empty, teacherBio: 'x' }), /tên giảng viên/)
  assert.match(growth.findSettingsProblem({ ...empty, bankNumber: '123456' }), /đủ ngân hàng/)
  assert.match(growth.findSettingsProblem({ ...empty, bankBin: '970436', bankNumber: '12-3', bankOwner: 'A' }), /Số tài khoản/)
  assert.equal(growth.findSettingsProblem({ ...empty, bankBin: '970436', bankNumber: '0123 456', bankOwner: 'A' }), '')
})

test('photos shrink into the frame without being enlarged', () => {
  assert.deepEqual(growth.fitSize(4000, 3000, 960), { width: 960, height: 720 })
  assert.deepEqual(growth.fitSize(300, 200, 960), { width: 300, height: 200 })
})
