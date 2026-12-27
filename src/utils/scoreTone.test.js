import assert from 'node:assert/strict'
import test from 'node:test'
import { getScoreTone } from './scoreTone.js'

test('uses the same colours as the answer sheet: red, navy, green', () => {
  const tones = [
    [4.99, 'Cần ôn thêm', 'needs-work', 'wrong'],
    [5, 'Đạt', 'pass', 'navy'],
    [8, 'Rất tốt', 'excellent', 'right'],
  ]

  for (const [score, label, key, bubble] of tones) {
    const tone = getScoreTone(score)
    assert.equal(tone.label, label)
    assert.equal(tone.stroke, `stroke-ice-score-${key}`)
    assert.equal(tone.fill, `bg-ice-score-${key}`)
    assert.equal(tone.bubble, bubble)
  }
})
