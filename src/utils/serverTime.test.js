import assert from 'node:assert/strict'
import test from 'node:test'
import { formatVietnamTime, getServerRemainingMs } from './serverTime.js'

test('remaining time comes from server timestamps only', () => {
  const attempt = { serverNow: '2026-11-07T17:00:02+07:00', expiresAt: '2026-11-07T17:50:00+07:00' }
  assert.equal(getServerRemainingMs(attempt), 2998000)
})

test('remaining time is never negative and falls back when timestamps are missing', () => {
  assert.equal(getServerRemainingMs({ serverNow: '2026-11-07T18:00:00+07:00', expiresAt: '2026-11-07T17:50:00+07:00' }), 0)
  assert.equal(getServerRemainingMs({}, 60000), 60000)
})

test('formats timestamps in Vietnam time', () => {
  assert.match(formatVietnamTime('2026-11-07T10:00:00Z'), /17:00/)
  assert.equal(formatVietnamTime(null), '—')
})

test('the countdown keeps going while a phone sleeps, and ignores small clock corrections', async () => {
  const { createDeadline } = await import('./serverTime.js')
  const clock = { steady: 0, wall: 1000 }
  const left = createDeadline(60000, { steady: () => clock.steady, wall: () => clock.wall })
  Object.assign(clock, { steady: 10000, wall: 12000 })
  assert.equal(left(), 50000)
  Object.assign(clock, { steady: 10000, wall: 41000 })
  assert.equal(left(), 20000)
  Object.assign(clock, { steady: 70000, wall: 71000 })
  assert.equal(left(), 0)
})
