import assert from 'node:assert/strict'
import { test } from 'node:test'
import { miniTest } from './miniTest.js'

test('each homepage question has four different options, one valid answer and an explanation', () => {
  assert.equal(miniTest.length, 5)
  assert.equal(new Set(miniTest.map((question) => question.skill)).size, 5)
  for (const question of miniTest) {
    assert.deepEqual(Object.keys(question.options), ['A', 'B', 'C', 'D'])
    assert.equal(new Set(Object.values(question.options)).size, 4, question.skill)
    assert.ok(question.options[question.answer], question.skill)
    assert.ok(question.explanation.length > 40, question.skill)
  }
})
