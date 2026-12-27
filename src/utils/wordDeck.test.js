import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createQuiz, shuffleOrder } from './wordDeck.js'

test('shuffling always changes the order and keeps every card', () => {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const next = shuffleOrder([0, 1, 2, 3])
    assert.notDeepEqual(next, [0, 1, 2, 3])
    assert.deepEqual([...next].sort(), [0, 1, 2, 3])
  }
  assert.deepEqual(shuffleOrder([0]), [0])
  assert.deepEqual(shuffleOrder([]), [])
})

test('each quiz question has the answer once and no duplicated meanings', () => {
  const words = [
    { id: '1', word: 'garden', meaning: 'Khu vườn' },
    { id: '2', word: 'yard', meaning: 'khu vườn' },
    { id: '3', word: 'boil', meaning: 'sôi' },
    { id: '4', word: 'knock', meaning: 'gõ cửa' },
    { id: '5', word: 'fence', meaning: 'hàng rào' },
    { id: '6', word: 'roof', meaning: 'mái nhà' },
  ]
  createQuiz(words).forEach((choices, index) => {
    assert.equal(choices.filter((choice) => choice.id === words[index].id).length, 1)
    assert.equal(choices.length, 4)
    const meanings = choices.map((choice) => choice.meaning.toLocaleLowerCase('vi-VN'))
    assert.equal(new Set(meanings).size, meanings.length)
  })
})
