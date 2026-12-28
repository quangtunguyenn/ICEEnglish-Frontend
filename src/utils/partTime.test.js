import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countWorkingMs, IDLE_MS, SLEEP_GAP_MS, toPartLogs } from '../hooks/useExamTimer.js'
import { describePace, isBelievable } from './partTime.js'

test('a page left open overnight does not become seven hours of work', () => {
  assert.equal(countWorkingMs({ from: 0, to: 250, lastActive: 0 }), 250)
  assert.equal(countWorkingMs({ from: null, to: 250, lastActive: 0 }), 0)
  assert.equal(countWorkingMs({ from: 1000, to: 1000 + SLEEP_GAP_MS + 1, lastActive: 1000 }), 0)
  assert.equal(countWorkingMs({ from: IDLE_MS + 500, to: IDLE_MS + 750, lastActive: 0 }), 0)
  assert.equal(countWorkingMs({ from: IDLE_MS - 100, to: IDLE_MS + 150, lastActive: 0 }), 100)
})

test('part times are sent as whole seconds', () => {
  assert.deepEqual(toPartLogs({ a: 12.9, b: 0 }), [{ partId: 'a', timeSpentSeconds: 12 }, { partId: 'b', timeSpentSeconds: 0 }])
})

test('impossible times are recognised, slow but real ones are kept', () => {
  assert.equal(isBelievable(26464, 240), false)
  assert.equal(isBelievable(900, 240), true)
  assert.equal(isBelievable(3600, null), true)
})

test('rushing through with wrong answers is never praised', () => {
  assert.deepEqual(describePace({ actual: 5, recommended: 240, correct: 1, total: 6 }), { kind: 'rushed', seconds: 235 })
  assert.equal(describePace({ actual: 200, recommended: 240, correct: 6, total: 6 }).kind, 'strong')
  assert.equal(describePace({ actual: 200, recommended: 240, correct: 4, total: 6 }).kind, 'fast')
  assert.equal(describePace({ actual: 200, recommended: 240 }).kind, 'fast')
  assert.deepEqual(describePace({ actual: 300, recommended: 240, correct: 0, total: 6 }), { kind: 'slow', seconds: 60 })
  assert.equal(describePace({ actual: 240, recommended: 240 }).kind, 'even')
})
