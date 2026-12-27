import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dayToKey } from '../../study/dates.js'
import { isDeleteConfirmed } from './accountRules.js'
import { compareParts, getTrend, summarizeReport } from './reportSummary.js'

const TODAY = 20800
const at = (daysAgo) => (TODAY - daysAgo) * 86400000 + 3600000
const attempt = (score, daysAgo, parts = {}, examId = `e${daysAgo}`) => ({ examId, title: `Đề ${daysAgo}`, score, at: at(daysAgo), parts })

test('trend compares equal groups of recent exams', () => {
  assert.equal(getTrend([6]), null)
  assert.deepEqual(getTrend([5, 6]), { size: 1, before: 5, now: 6, direction: 'up' })
  assert.deepEqual(getTrend([9, 5, 5, 5, 6, 6, 6]), { size: 3, before: 5, now: 6, direction: 'up' })
  assert.equal(getTrend([7, 7, 6, 6]).direction, 'down')
  assert.equal(getTrend([6, 6.2]).direction, 'same')
})

test('strongest and weakest parts need enough answers', () => {
  assert.equal(compareParts({ a: attempt(5, 1, { CLOZE_TEST: [3, 4], READING_8: [1, 8] }) }), null)
  const parts = compareParts({ a: attempt(5, 1, { CLOZE_TEST: [9, 12], READING_8: [2, 8] }), b: attempt(6, 2, { READING_8: [2, 8] }) })
  assert.equal(parts.strongest.partType, 'CLOZE_TEST')
  assert.deepEqual(parts.weakest, { partType: 'READING_8', correct: 4, answered: 16 })
  assert.equal(parts.even, false)
  assert.equal(compareParts({ a: attempt(5, 1, { CLOZE_TEST: [6, 12], READING_8: [4, 8] }) }).even, true)
})

test('report counts the last 14 days, scores and the gap to the goal', () => {
  const report = summarizeReport({
    name: 'An',
    days: { [dayToKey(TODAY)]: { e: 1 }, [dayToKey(TODAY - 13)]: { r: 3 }, [dayToKey(TODAY - 14)]: { w: 2 } },
    history: { a: attempt(5, 20), b: attempt(6, 13), c: attempt(6.5, 0), broken: { score: null, at: at(1) } },
    goal: { target: 8 },
    words: 12,
    updatedAt: '2026-12-27T08:30:00',
  }, TODAY)
  assert.equal(report.days.length, 14)
  assert.equal(report.studiedDays, 2)
  assert.equal(report.examCount, 3)
  assert.equal(report.recentExams, 2)
  assert.deepEqual(report.points.map((point) => point.score), [5, 6, 6.5])
  assert.equal(report.current, 5.83)
  assert.deepEqual(report.goal, { target: 8, questions: 9, reached: false })
  assert.equal(report.repeated, false)
  assert.equal(report.words, 12)
  assert.equal(new Date(report.updatedAt).toISOString(), '2026-12-27T01:30:00.000Z')
})

test('an empty report does not invent numbers', () => {
  const report = summarizeReport({ name: '', history: {}, days: {}, goal: null, words: 0, updatedAt: null }, TODAY)
  assert.deepEqual([report.examCount, report.studiedDays, report.current, report.trend, report.parts, report.goal, report.updatedAt], [0, 0, null, null, null, null, null])
  assert.deepEqual(summarizeReport({ goal: { target: 8 } }, TODAY).goal, { target: 8, questions: null, reached: false })
  assert.equal(summarizeReport({ goal: { target: 6 }, history: { a: attempt(6, 1), b: attempt(7, 0, {}, 'e1') } }, TODAY).goal.reached, true)
})

test('deleting an account needs the exact word, with or without accents', () => {
  for (const text of ['XÓA', 'xoá', ' xoa ', 'Xóa']) assert.equal(isDeleteConfirmed(text), true, text)
  for (const text of ['', 'xo', 'xóa đi', undefined]) assert.equal(isDeleteConfirmed(text), false, String(text))
})
