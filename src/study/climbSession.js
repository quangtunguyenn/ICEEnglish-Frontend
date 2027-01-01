// Soạn một màn 12 từ theo đúng thứ tự trí nhớ cần: đoán trước, xem đáp án, nhớ lại nhiều kiểu, rồi tự viết ra.
import { shuffleItems } from '../utils/wordDeck.js'
import { pickChoices, splitExample } from './cards.js'

const GROUP = 4
const SPELLED = 5
const MAX_TILES = 12

const isSpellable = (card) => /^[a-z]+$/i.test(card.word) && card.word.length >= 4 && card.word.length <= MAX_TILES
/** Câu ví dụ có bỏ trống được đúng chỗ của từ không. Từ đầu câu lộ chữ hoa nên không dùng. */
export function canBlank(card) {
  const parts = splitExample(card.exampleSentence, card.word)
  return Boolean(parts && parts[0].trim())
}

export function toTask(card, type, pool) {
  const field = type === 'cloze' || type === 'reverse' ? 'word' : 'meaning'
  return { id: `${type}:${card.word}`, type, card, choices: type === 'spell' ? [] : pickChoices(card, pool, field) }
}

/** Các chữ cái xáo trộn để ghép lại thành từ. */
export function toTiles(word) {
  const letters = [...word.toLowerCase()].map((letter, index) => ({ id: index, letter }))
  let tiles = shuffleItems(letters)
  for (let attempt = 0; attempt < 6 && tiles.map((tile) => tile.letter).join('') === word.toLowerCase(); attempt += 1) tiles = shuffleItems(letters)
  return tiles
}

/**
 * `cards`: từ của màn, `pool`: từ cùng trại để làm đáp án nhiễu. Mỗi nhóm bốn từ: đoán nghĩa trong câu rồi ghép cặp.
 * Sau đó trộn cả màn: nghe, chọn từ, điền câu như đề thi; cuối cùng ghép chữ.
 */
export function buildClimbSteps(cards, pool, { listening = false } = {}) {
  const order = shuffleItems(cards)
  const steps = []
  for (let start = 0; start < order.length; start += GROUP) {
    const rest = order.length - start - GROUP
    // Nhóm cuối lẻ một hai từ thì gộp luôn vào nhóm trước.
    const size = rest > 0 && rest < 3 ? GROUP + rest : GROUP
    const group = order.slice(start, start + size)
    for (const card of group) steps.push({ ...toTask(card, 'guess', pool), phase: 'gap' })
    steps.push({ id: `match:${start}`, type: 'match', cards: group, phase: 'gap' })
    if (size > GROUP) break
  }
  const recall = shuffleItems(cards).map((card, index) => {
    const kinds = [canBlank(card) && 'cloze', 'reverse', listening && 'listen'].filter(Boolean)
    return { ...toTask(card, kinds[index % kinds.length], pool), phase: 'nho' }
  })
  const spelled = shuffleItems(cards.filter(isSpellable)).slice(0, SPELLED)
  const last = shuffleItems([
    ...spelled.map((card) => toTask(card, 'spell', pool)),
    ...shuffleItems(cards.filter((card) => !spelled.includes(card) && canBlank(card))).slice(0, 7 - spelled.length).map((card) => ({ ...toTask(card, 'cloze', pool), id: `last:${card.word}` })),
  ]).map((step) => ({ ...step, phase: 'chot' }))
  return [...steps, ...recall, ...last]
}

/** Đề kiểm tra: mỗi từ một câu, phân nửa chọn nghĩa, phân nửa điền câu như đề thi. */
export function buildTest(cards, pool, count) {
  return shuffleItems(cards).slice(0, count).map((card, index) => toTask(card, index % 2 && canBlank(card) ? 'cloze' : 'meaning', pool))
}

export const TEST_SIZE = 20
export const TEST_PASS = 16

/** Bài đo độ cao đi từ núi thấp lên, qua được vòng nào thì lên tiếp vòng sau. Mỗi vòng: núi và số từ hỏi, cần đúng mấy câu. */
export const PLACEMENT = [
  { from: [[1, 3], [2, 7]], need: 8 },
  ...[3, 4, 5, 6, 7].map((id) => ({ from: [[id, 8]], need: 7 })),
]

/** Tỉ lệ biết thật sau khi trừ phần đoán mò: bốn lựa chọn thì cứ ba câu sai do đoán có một câu đúng do may. */
export function knownShare(right, wrong, total) {
  return total ? Math.max(0, Math.min(1, (right - wrong / 3) / total)) : 0
}

/**
 * Ước lượng vốn từ từ các vòng đã làm: núi đã qua tính đủ, núi dừng lại tính theo tỉ lệ biết thật.
 * Trả về một khoảng chứ không phải một con số, vì mỗi núi chỉ hỏi vài từ.
 */
export function estimate(rounds, mountains) {
  let passed = 0
  const ids = []
  for (const [index, answers] of rounds.entries()) {
    const { from, need } = PLACEMENT[index]
    const names = from.map(([id]) => id)
    const right = answers.filter((answer) => answer.right).length
    const size = mountains.filter((mountain) => names.includes(mountain.id)).reduce((sum, mountain) => sum + mountain.size, 0)
    if (right >= need) {
      passed += size
      ids.push(...names)
      continue
    }
    const wrong = answers.filter((answer) => !answer.right && !answer.skipped).length
    const share = knownShare(right, wrong, answers.length)
    const spread = Math.max(0.1, 1.3 * Math.sqrt((Math.max(share, 0.08) * (1 - Math.min(share, 0.92))) / answers.length))
    const round = (value) => Math.round(value / 10) * 10
    return { ids, passed, low: round(passed + Math.max(0, share - spread) * size), high: round(passed + Math.min(1, share + spread) * size) }
  }
  return { ids, passed, low: passed, high: passed }
}
