import assert from 'node:assert/strict'
import test from 'node:test'
import { hasOwnUsername, isDeleteConfirmed } from './accountRules.js'

test('machine-made usernames and emails are never shown as a login name', () => {
  assert.equal(hasOwnUsername({ username: 'ice-1a2b3c4d-5e6f', email: 'binh@example.com' }), false)
  assert.equal(hasOwnUsername({ username: 'binh@example.com', email: 'binh@example.com' }), false)
  assert.equal(hasOwnUsername({ username: undefined, email: 'binh@example.com' }), false)
  assert.equal(hasOwnUsername({ username: '0901234567', email: 'binh@example.com' }), true)
  assert.equal(hasOwnUsername({ username: 'ice-binh', email: null }), true)
})

test('deleting an account needs the word typed, with or without marks', () => {
  assert.equal(isDeleteConfirmed(' xóa '), true)
  assert.equal(isDeleteConfirmed('XOA'), true)
  assert.equal(isDeleteConfirmed('ok'), false)
})
