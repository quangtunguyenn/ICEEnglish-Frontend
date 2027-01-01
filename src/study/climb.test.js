import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { TOPICS } from '../content/vocabulary/topics.js'
import { forecast, getClimb, getQuests, getStage, getStageState, getStages, isStageOpen, MOUNTAINS, STAGES, SUMMIT } from './climb.js'
import { buildClimbSteps, buildTest, estimate, knownShare, PLACEMENT, toTiles } from './climbSession.js'
import { dayToKey } from './dates.js'
import { mergeDocs, tidyDoc } from './merge.js'
import { getStreak } from './progress.js'
import { getTopicNo } from './topicNumbers.js'

const folder = new URL('../content/vocabulary/', import.meta.url)
const read = (name) => JSON.parse(readFileSync(new URL(name, folder), 'utf8'))
const camp = (id) => read(`camps/${id}.json`).map(([, word, pos, , meaning, exampleSentence]) => ({ word, meaning, pos, exampleSentence }))
const learn = (stages, s = 1, due = 200) => Object.fromEntries(stages.flatMap((stage) => stage.words.map((word) => [word.toLowerCase(), { b: 1, s, n: 1, due }])))
const daysOf = (...list) => Object.fromEntries(list.map((day) => [dayToKey(day), { r: 1 }]))

test('mỗi từ trong kho nằm đúng một màn và số từ bằng đúng độ cao Fansipan', () => {
  const inStages = STAGES.flatMap((stage) => stage.words.map((word) => word.toLowerCase()))
  const inBank = readdirSync(folder).filter((name) => name.endsWith('.json')).flatMap(read).map(([word]) => word.toLowerCase())
  assert.equal(new Set(inStages).size, inStages.length)
  assert.deepEqual([...inStages].sort(), [...inBank].sort())
  assert.equal(inStages.length, SUMMIT)
  for (const mountain of MOUNTAINS) {
    assert.equal(getStages(mountain.id).reduce((sum, stage) => sum + stage.words.length, 0), mountain.size, mountain.name)
  }
  assert.ok(STAGES.every((stage) => stage.words.length >= 8 && stage.words.length <= 15))
})

test('tệp của từng trại khớp với các màn', () => {
  for (const id of new Set(STAGES.map((stage) => stage.camp))) {
    const words = new Set(camp(id).map((word) => word.word))
    for (const stage of STAGES.filter((item) => item.camp === id)) assert.ok(stage.words.every((word) => words.has(word)), `trại ${id}`)
  }
})

test('chủ đề nào cũng có số riêng để ghi vào sổ', () => {
  const numbers = TOPICS.map((topic) => getTopicNo(topic.id))
  assert.ok(numbers.every((number) => number > 0))
  assert.equal(new Set(numbers).size, TOPICS.length)
})

test('sao theo độ nhớ chứ không theo số lần học', () => {
  const stage = getStage(1)
  const stars = (words) => getStageState(stage, words, 100).stars
  assert.equal(stars({}), 0)
  assert.equal(stars(learn([stage], 1)), 1)
  assert.equal(stars(learn([stage], 2)), 2)
  assert.equal(stars(learn([stage], 4)), 3)
  const words = learn([stage], 4)
  delete words[stage.words[0].toLowerCase()]
  assert.equal(stars(words), 0)
  assert.equal(getStageState(stage, learn([stage], 1, 100), 100).due, stage.words.length)
})

test('mở màn theo thứ tự, vượt cấp thì mở cả núi', () => {
  const fresh = getClimb({}, null, 100)
  assert.equal(fresh.altitude, 0)
  assert.equal(fresh.next.id, 1)
  assert.ok(isStageOpen(getStage(1), fresh))
  assert.ok(!isStageOpen(getStage(2), fresh))

  const one = getClimb(learn([getStage(1)]), null, 100)
  assert.equal(one.altitude, getStage(1).words.length)
  assert.equal(one.next.id, 2)

  const skipped = getClimb({}, { skip: [1] }, 100)
  assert.equal(skipped.altitude, 82)
  assert.equal(skipped.next.mountain, 2)
  assert.ok(getStages(1).every((stage) => isStageOpen(stage, skipped)))

  const all = getClimb(learn(STAGES), null, 100)
  assert.equal(all.altitude, SUMMIT)
  assert.equal(all.next, null)
  assert.equal(all.stagesLeft, 0)
})

test('dự báo không hứa quá khả năng và chừa hai tuần cuối để ôn', () => {
  const start = { altitude: 0, stagesLeft: 262 }
  assert.deepEqual(forecast(start, 2, 0, 200), { reaches: true, day: 130, before: 70 })
  const slow = forecast(start, 1, 0, 160)
  assert.equal(slow.reaches, false)
  assert.equal(slow.metres, Math.round((147 / 262) * SUMMIT))
  assert.equal(slow.peak.id, 4)
  assert.equal(forecast(start, 1, 199, 200).metres, 0)
})

test('việc trong ngày: người mới chỉ cần học một màn, có từ đến hạn thì phải ôn', () => {
  const key = dayToKey(100)
  const fresh = getQuests({ days: {} }, getClimb({}, null, 100), 100)
  assert.deepEqual(fresh.quests.map((quest) => Boolean(quest.idle)), [true, false, true])
  const due = getClimb(learn([getStage(1)], 1, 100), null, 100)
  assert.equal(getQuests({ days: { [key]: { c: 1 } } }, due, 100).done, 1)
  assert.equal(getQuests({ days: { [key]: { c: 1, r: 30, g: 1 } } }, due, 100).full, true)
  assert.equal(getQuests({ days: { [key]: { c: 1 } }, climb: { pace: 2 } }, due, 100).quests[1].done, false)
})

test('một màn hỏi đủ từ, đáp án luôn có mặt và không trùng nhau', () => {
  for (const stage of [STAGES[0], STAGES[90], STAGES.at(-1)]) {
    const pool = camp(stage.camp)
    const cards = stage.words.map((word) => pool.find((item) => item.word === word))
    const steps = buildClimbSteps(cards, pool, { listening: true })
    assert.equal(new Set(steps.map((step) => step.id)).size, steps.length)
    assert.equal(steps.filter((step) => step.type === 'guess').length, cards.length)
    assert.equal(steps.filter((step) => step.type === 'match').flatMap((step) => step.cards).length, cards.length)
    for (const step of steps.filter((item) => item.choices?.length)) {
      const shown = step.choices.map((choice) => choice[step.type === 'cloze' || step.type === 'reverse' ? 'word' : 'meaning'].toLowerCase())
      assert.equal(step.choices.length, 4, step.id)
      assert.equal(new Set(shown).size, 4, step.id)
      assert.ok(step.choices.includes(step.card), step.id)
    }
    assert.equal(buildTest(cards, pool, 10).length, 10)
  }
  assert.equal(toTiles('Mountain').map((tile) => tile.letter).sort().join(''), [...'mountain'].sort().join(''))
})

test('đo độ cao trừ phần đoán mò và luôn đưa ra một khoảng', () => {
  assert.equal(knownShare(2, 6, 8), 0)
  assert.equal(knownShare(8, 0, 8), 1)
  const answers = (right, wrong) => [...Array(right).fill({ right: true }), ...Array(wrong).fill({ right: false })]
  const low = estimate([answers(3, 7)], MOUNTAINS)
  assert.deepEqual(low.ids, [])
  assert.ok(low.low >= 0 && low.low < low.high && low.high <= 723)
  const mid = estimate([answers(9, 1), answers(4, 4)], MOUNTAINS)
  assert.deepEqual(mid.ids, [1, 2])
  assert.ok(mid.low >= 723 && mid.low < mid.high && mid.high <= 990)
  assert.equal(estimate(PLACEMENT.map(({ from }) => answers(from.reduce((sum, [, count]) => sum + count, 0), 0)), MOUNTAINS).high, SUMMIT)
})

test('áo ấm giữ chuỗi khi lỡ một ngày, hết áo thì chuỗi về không', () => {
  assert.deepEqual([getStreak(daysOf(98, 99), 100).streak, getStreak(daysOf(98, 99), 100).coats], [2, 0])
  assert.equal(getStreak(daysOf(97, 98), 100).streak, 0)
  const saved = getStreak(daysOf(95, 96, 97, 99, 100), 100)
  assert.equal(saved.streak, 5)
  assert.ok(saved.covered.has(98))
  assert.equal(saved.coats, 0)
  assert.equal(getStreak(daysOf(95, 96, 97, 100), 100).streak, 1)
  const week = Array.from({ length: 20 }, (_, index) => 81 + index)
  assert.equal(getStreak(daysOf(...week), 100).coats, 2)
})

test('gộp hai máy không mất cờ, núi vượt cấp hay kỷ lục', () => {
  const doc = (climb) => ({ history: {}, days: {}, goal: null, climb })
  const a = doc({ flags: { 1: 50 }, skip: [1], best: 9, pace: 1, upd: 5 })
  const b = doc({ flags: { 1: 40, 2: 60 }, skip: [2], best: 7, pace: 3, upd: 9 })
  for (const merged of [mergeDocs('progress', a, b), mergeDocs('progress', b, a)]) {
    assert.deepEqual(merged.climb, { flags: { 1: 40, 2: 60 }, skip: [1, 2], best: 9, pace: 3, upd: 9 })
  }
  assert.deepEqual(mergeDocs('progress', a, doc(null)).climb, a.climb)
})

test('sổ học hết kho vẫn vừa giới hạn máy chủ, sổ tự lưu quá dài chỉ bớt câu ví dụ', () => {
  const upd = 1798777603160
  const full = Object.fromEntries(STAGES.flatMap((stage) => stage.words).map((word) => [word.toLowerCase(), { b: 27, s: 3, n: 12, due: 20820, add: upd, upd }]))
  assert.ok(JSON.stringify(tidyDoc('words', { items: full }, upd)).length < 400000)
  const own = Object.fromEntries(Array.from({ length: 1500 }, (_, index) => [`tu${index}`, { w: `tu${index}`, m: 'nghĩa', e: 'x'.repeat(200), t: 'y'.repeat(200), s: index % 6, upd }]))
  const slim = tidyDoc('words', { items: own }, upd)
  assert.equal(Object.keys(slim.items).length, 1500)
  assert.ok(JSON.stringify(slim).length < 400000)
  assert.ok(slim.items.tu0.e)
})
