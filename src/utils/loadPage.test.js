import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadPage } from './loadPage.js'

const failing = (times, value = 'trang') => {
  let calls = 0
  const load = async () => { calls += 1; if (calls <= times) throw new Error('Failed to fetch https://x/assets/a.js'); return value }
  return { load, count: () => calls }
}

test('a page that fails once is loaded again without reloading the site', async () => {
  const { load, count } = failing(1)
  assert.equal(await loadPage(load, { pause: 0, recover: () => assert.fail('không cần mở lại') }), 'trang')
  assert.equal(count(), 2)
})

test('a page that keeps failing asks for a reload and stays on the loading screen', async () => {
  let hint
  const result = loadPage(failing(9).load, { pause: 0, recover: (message) => { hint = message; return true } })
  const winner = await Promise.race([result, new Promise((resolve) => { setTimeout(resolve, 30, 'đang chờ') })])
  assert.equal(winner, 'đang chờ')
  assert.match(hint, /assets\/a\.js/)
})

test('when a reload is not possible the error reaches the page guard', async () => {
  await assert.rejects(loadPage(failing(9).load, { pause: 0, recover: () => false }), /Failed to fetch/)
  await assert.rejects(loadPage(failing(9).load, { pause: 0, recover: undefined }), /Failed to fetch/)
})
