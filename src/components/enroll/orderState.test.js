import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildVietQr } from '../../utils/vietqr.js'
import { describeOrder, getPollStep, isOpen, mergeOrder, parseOrderId, POLL_FOR, readOrderId, saveOrderId } from './orderState.js'
import { buildQrMatrix, toSvgPath } from './qr.js'

const ID = '3f2b8c1e-5a77-4d0e-9b1c-0a1b2c3d4e5f'
const order = (status, extra) => ({ id: ID, status, ...extra })

test('an order only moves forward, whatever order the answers arrive in', () => {
  assert.equal(mergeOrder(null, order('PENDING')).status, 'PENDING')
  assert.equal(mergeOrder(order('PENDING'), order('CLAIMED')).status, 'CLAIMED')
  assert.equal(mergeOrder(order('CLAIMED'), order('PENDING')).status, 'CLAIMED')
  assert.equal(mergeOrder(order('PAID'), order('CLAIMED')).status, 'PAID')
  assert.equal(mergeOrder(order('CLAIMED'), order('CANCELLED')).status, 'CANCELLED')
  // Tiền vào sau khi đơn bị hủy: máy chủ vẫn nhận, trang phải theo.
  assert.equal(mergeOrder(order('CANCELLED'), order('PAID')).status, 'PAID')
  assert.equal(mergeOrder(order('PAID', { needsActivation: true }), order('PAID', { needsActivation: false })).needsActivation, false)
  assert.equal(mergeOrder(order('PAID'), { id: 'other', status: 'PENDING' }).status, 'PENDING')
})

test('polling runs only while the page is visible, the order is open and 30 minutes have not passed', () => {
  const at = (elapsed, status = 'PENDING', visible = true) => getPollStep({ order: order(status), visible, startedAt: 1000, now: 1000 + elapsed })
  assert.equal(at(0), 'poll')
  assert.equal(at(POLL_FOR - 1, 'CLAIMED'), 'poll')
  assert.equal(at(POLL_FOR), 'stop')
  assert.equal(at(1000, 'PENDING', false), 'pause')
  assert.equal(at(POLL_FOR, 'PENDING', false), 'stop')
  assert.equal(at(0, 'PAID'), 'done')
  assert.equal(at(0, 'CANCELLED'), 'done')
  assert.equal(getPollStep({ order: null, visible: true, startedAt: 0, now: 0 }), 'done')
  assert.deepEqual(['PENDING', 'CLAIMED', 'PAID', 'CANCELLED'].map((status) => isOpen(order(status))), [true, true, false, false])
})

test('each status is described in plain words and nobody is asked to pay without a bank account', () => {
  assert.match(describeOrder(order('PENDING'), true).text, /Chuyển khoản theo thông tin bên dưới/)
  assert.match(describeOrder(order('PENDING'), false).text, /ICE sẽ gọi.*chưa cần chuyển tiền/)
  assert.match(describeOrder(order('CLAIMED'), true).title, /đối chiếu/)
  assert.match(describeOrder(order('CANCELLED'), true).text, /đừng chuyển khoản/)
  assert.match(describeOrder(order('PAID'), true).title, /đã nhận học phí/)
})

test('order ids are read from the address and survive blocked storage', () => {
  assert.equal(parseOrderId(''), '')
  assert.equal(parseOrderId(`#${ID.toUpperCase()}`), ID)
  assert.equal(parseOrderId('#abc'), null)
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked') } })
  try {
    assert.equal(readOrderId(), '')
    assert.equal(saveOrderId(ID), false)
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  }
})

test('the QR code keeps a four module quiet zone', async () => {
  const matrix = await buildQrMatrix(buildVietQr({ bin: '970436', accountNumber: '0123456789', amount: 699000, content: 'ICEK7M3QX' }))
  const size = matrix.length
  assert.ok(size > 29 && matrix.every((row) => row.length === size))
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (Math.min(x, y, size - 1 - x, size - 1 - y) < 4) assert.equal(matrix[y][x], false)
    }
  }
  assert.equal(matrix[4][4], true)
  assert.match(toSvgPath(matrix), /^M4 4h1v1h-1z/)
})
