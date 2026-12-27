import assert from 'node:assert/strict'
import { test } from 'node:test'
import { freeFirst } from './freeFirst.js'

const items = [
  { id: 1, accessible: false }, { id: 2, accessible: true }, { id: 3 }, { id: 4, accessible: true },
]

test('guests see free items first, in their original order', () => {
  assert.deepEqual(freeFirst(items, true).map((item) => item.id), [2, 4, 1, 3])
})

test('students keep the original list', () => {
  assert.equal(freeFirst(items, false), items)
})
