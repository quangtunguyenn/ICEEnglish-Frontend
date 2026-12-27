// Soạn một buổi ôn: chọn thẻ tới hạn và ra câu hỏi khó dần theo mức đã nhớ.
import { shuffleItems } from '../utils/wordDeck.js'
import { toDay } from './dates.js'
import { lemmas } from './lemma.js'
import { getDue } from './srs.js'

export const SESSION_WORDS = 14
export const SESSION_MISTAKES = 6
const CHOICES = 4
const TOKEN = /[a-z]+(?:[-'’][a-z]+)*/gi

export const toCard = (key, item) => ({
  id: key,
  word: item.w,
  pos: item.k ?? '',
  meaning: item.m,
  phonetic: item.p ?? '',
  exampleSentence: item.e ?? '',
  exampleSentenceTranslate: item.t ?? '',
  stage: item.s ?? 0,
  seen: (item.n ?? 0) > 0,
})

/** Tách câu ví dụ tại chỗ có từ đang học, kể cả khi từ đã chia. Không tìm thấy thì trả `null`. */
export function splitExample(sentence, word) {
  const expected = String(word).toLowerCase().match(TOKEN) ?? []
  const tokens = [...String(sentence).matchAll(TOKEN)]
  if (!expected.length) return null
  for (let start = 0; start + expected.length <= tokens.length; start += 1) {
    const fits = expected.every((base, offset) => {
      const actual = tokens[start + offset][0].toLowerCase()
      return actual === base || (base === 'your' && /^(?:my|his|her|its|our|their)$/.test(actual)) || lemmas(actual).some((item) => item.base === base)
    })
    if (!fits) continue
    const from = tokens[start].index
    const last = tokens[start + expected.length - 1]
    const to = last.index + last[0].length
    return [sentence.slice(0, from), sentence.slice(from, to), sentence.slice(to)]
  }
  return null
}

const splitMeaning = (meaning) => meaning.toLocaleLowerCase('vi-VN').split(/[,;()]/).map((part) => part.trim()).filter(Boolean)

/** Đáp án nhiễu: cùng loại từ, không trùng hay gần trùng nghĩa với đáp án đúng. */
export function pickChoices(card, pool, field) {
  const isPhrase = card.word.includes(' ')
  const used = new Set([card[field].toLocaleLowerCase('vi-VN')])
  const meanings = new Set(splitMeaning(card.meaning))
  const candidates = shuffleItems(pool).filter((item) => {
    const value = item[field]?.toLocaleLowerCase('vi-VN')
    if (!value || used.has(value) || item.word.toLowerCase() === card.word.toLowerCase()) return false
    if (splitMeaning(item.meaning).some((part) => meanings.has(part))) return false
    used.add(value)
    return true
  })
  const fit = (item) => (item.pos && item.pos === card.pos ? 0 : 1) + (item.word.includes(' ') === isPhrase ? 0 : 1)
  return shuffleItems([card, ...candidates.sort((a, b) => fit(a) - fit(b)).slice(0, CHOICES - 1)])
}

/** Thẻ mới thì xem trước, đã nhớ sơ thì chọn nghĩa, nhớ kỹ hơn thì điền câu, nghe và tự gõ. */
export function getTaskType(card, listening) {
  if (!card.seen) return 'learn'
  if (card.stage <= 1) return 'meaning'
  if (card.stage === 3 && splitExample(card.exampleSentence, card.word)) return 'cloze'
  if (card.stage === 4 && listening) return 'listen'
  return card.stage >= 5 ? 'type' : 'reverse'
}

const FIELD = { meaning: 'meaning', listen: 'meaning', reverse: 'word', cloze: 'word' }

export function toStep(card, type, pool) {
  return { kind: 'word', id: card.id, type, card, choices: FIELD[type] ? pickChoices(card, pool, FIELD[type]) : [] }
}

/** Một buổi ôn vừa sức: từ tới hạn trước, xen câu sai cần làm lại ở giữa. */
export function buildSession({ words = {}, mistakes = { items: {}, passages: {} }, filler = [], listening = false, day = toDay(), only = '' }) {
  const dueWords = only === 'mistakes' ? [] : getDue(words, day).slice(0, SESSION_WORDS).map(([key, item]) => toCard(key, item))
  const dueMistakes = only === 'words' ? [] : getDue(mistakes.items, only === 'mistakes' ? Infinity : day)
    .slice(0, only === 'mistakes' ? SESSION_WORDS : SESSION_MISTAKES)
  const pool = [...Object.entries(words).filter(([, item]) => !item.del).map(([key, item]) => toCard(key, item)), ...filler]

  const wordSteps = dueWords.map((card) => toStep(card, getTaskType(card, listening), pool))
  const mistakeSteps = dueMistakes.map(([id, item]) => ({ kind: 'mistake', id, type: 'question', item, passage: item.pid ? mistakes.passages?.[item.pid] ?? '' : '' }))
  if (!mistakeSteps.length || !wordSteps.length) return { steps: [...wordSteps, ...mistakeSteps], pool }

  const steps = []
  const gap = Math.max(1, Math.floor(wordSteps.length / mistakeSteps.length))
  wordSteps.forEach((step, index) => {
    steps.push(step)
    if ((index + 1) % gap === 0 && mistakeSteps.length) steps.push(mistakeSteps.shift())
  })
  return { steps: [...steps, ...mistakeSteps], pool }
}

const normalizeAnswer = (value) => value.toLowerCase().replace(/[’']/g, "'").replace(/[-\s]+/g, ' ').trim()
export const isTypedRight = (typed, word) => normalizeAnswer(typed) === normalizeAnswer(word)

/** Gợi ý cho bài tự gõ: chữ đầu mỗi từ và số chữ còn lại. */
export const getHint = (word) => word.split(/([\s-]+)/).map((part) => (/[a-z]/i.test(part) ? part[0] + '_'.repeat(Math.max(0, part.length - 1)) : part)).join('')
