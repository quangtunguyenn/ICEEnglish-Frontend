import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getRetryDelay } from './retry.js'

const failure = (method, status, config = {}) => ({
  config: { method, ...config },
  response: status ? { status } : undefined,
})

test('retries reads on temporary failures with growing delays, then gives up', () => {
  assert.equal(getRetryDelay(failure('get', 503)), 1000)
  assert.equal(getRetryDelay(failure('get', undefined, { retryCount: 1 })), 3000)
  assert.equal(getRetryDelay(failure('get', 503, { retryCount: 4 })), 30000)
  assert.equal(getRetryDelay(failure('get', 503, { retryCount: 5 })), null)
})

test('never retries permanent errors or cancelled requests', () => {
  assert.equal(getRetryDelay(failure('get', 404)), null)
  assert.equal(getRetryDelay(failure('get', 401)), null)
  assert.equal(getRetryDelay({ ...failure('get'), code: 'ERR_CANCELED' }), null)
})

test('writes are retried only when explicitly marked safe', () => {
  assert.equal(getRetryDelay(failure('post', 503)), null)
  assert.equal(getRetryDelay(failure('post', undefined)), null)
  assert.equal(getRetryDelay(failure('post', 503, { retryable: true })), 1000)
})
