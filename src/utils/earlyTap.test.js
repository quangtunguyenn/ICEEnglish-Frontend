import assert from 'node:assert/strict'
import { test } from 'node:test'
import { replayTap } from './earlyTap.js'

function makeButton(extra = {}) {
  const button = { isConnected: true, clicks: 0, click() { this.clicks += 1 }, ...extra }
  return button
}

test('an early tap is replayed once, only after React owns the button', () => {
  const button = makeButton()
  let turns = 0
  replayTap(button, (next) => { turns += 1; if (turns === 4) button.__reactProps$x = {}; next() })
  assert.equal(turns, 4)
  assert.equal(button.clicks, 1)
})

test('a replaced button is left alone, and a missing tap does nothing', () => {
  const gone = makeButton({ isConnected: false })
  replayTap(gone, (next) => next())
  assert.equal(gone.clicks, 0)
  replayTap(null, () => assert.fail('không được chờ'))
})

test('it stops waiting after a while and taps anyway', () => {
  const button = makeButton()
  replayTap(button, (next) => next(), 3)
  assert.equal(button.clicks, 1)
})
