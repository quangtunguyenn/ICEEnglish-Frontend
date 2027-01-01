// Tra kho từ vựng theo chữ trong bài: nhận ra cả dạng đã chia (studied, brought up) và cụm nhiều từ.
import { loadTopic, TOPICS } from '../content/vocabulary/index.js'
import { toPlainText } from '../utils/plainText.js'
import { lemmas } from './lemma.js'

const MAX_PHRASE = 6
const POSSESSIVES = new Set(['my', 'your', 'his', 'her', 'its', 'our', 'their', 'your'])
const TOKEN = /[a-z]+(?:[-'’][a-z]+)*/gi
const SENTENCE = /[^.!?\n]+(?:[.!?]+(?=\s|$)|\n|$)/g

// Trong kho mang một nghĩa nhưng ngoài bài đọc hay mang nghĩa khác (he found that, a sort of): không tự gợi ý
// để khỏi dạy sai, trợ lý AI sẽ giải nghĩa theo đúng câu khi học sinh chạm vào.
const AMBIGUOUS = new Set(['found', 'star', 'board', 'account', 'cast', 'plot', 'master', 'mock', 'sort', 'track', 'program', 'process',
  'shift', 'reference', 'charge', 'trap', 'spare', 'relief', 'objective', 'casual', 'reserved', 'promotion', 'major', 'fine', 'hard', 'late',
  'state', 'fit', 'deal', 'part', 'space', 'power', 'appear', 'content', 'record', 'term', 'attend', 'scale', 'conduct', 'current', 'secure',
  'reserve', 'strain', 'capacity', 'flow', 'spite', 'adoption', 'mount', 'prompt', 'specialty', 'concrete', 'outlet', 'secondary', 'margin',
  'oversight', 'operation', 'grant', 'appeal', 'manifest', 'rest', 'rank', 'root', 'plant', 'firm', 'craft', 'spirit', 'mass', 'complete',
  'upward', 'prime', 'race', 'direct', 'like', 'alike', 'extend', 'stem', 'offset', 'grid', 'stroke', 'pose', 'panel', 'toll', 'dual', 'concern'])

// Dạng chia nào hợp với loại từ nào, để number không bị nhận nhầm thành so sánh hơn của numb.
const FITS = {
  same: () => true,
  plural: (pos) => !/^adj|^adv|^prep|^conj|^det/.test(pos),
  verb: (pos) => /v|phr|idiom/.test(pos) && pos !== 'adv',
  comparative: (pos) => /^adj|^adv/.test(pos),
}

export function createBank(words) {
  const singles = new Map()
  const phrases = new Map()
  for (const word of words) {
    const tokens = word.word.toLowerCase().match(TOKEN) ?? []
    if (tokens.length === 1) {
      if (!singles.has(tokens[0])) singles.set(tokens[0], word)
    } else if (tokens.length <= MAX_PHRASE) {
      const list = phrases.get(tokens[0]) ?? []
      list.push({ word, tokens })
      phrases.set(tokens[0], list)
    }
  }
  for (const list of phrases.values()) list.sort((a, b) => b.tokens.length - a.tokens.length)

  function matchAt(tokens, start) {
    for (const { base } of lemmas(tokens[start])) {
      for (const phrase of phrases.get(base) ?? []) {
        const fits = phrase.tokens.every((expected, offset) => {
          const actual = tokens[start + offset]
          if (!actual) return false
          if (expected === 'your') return POSSESSIVES.has(actual)
          return actual === expected || lemmas(actual).some((item) => item.base === expected)
        })
        if (fits) return { word: phrase.word, length: phrase.tokens.length }
      }
    }
    for (const { base, kind } of lemmas(tokens[start])) {
      const word = singles.get(base)
      if (word && FITS[kind](word.pos)) return { word, length: 1 }
    }
    return null
  }

  return {
    /** Từ trong kho ứng với một từ hoặc cụm từ người dùng chọn. */
    find(text) {
      const tokens = String(text).toLowerCase().match(TOKEN) ?? []
      const match = tokens.length ? matchAt(tokens, 0) : null
      if (!match || match.length !== tokens.length) return null
      return { word: match.word, sure: !AMBIGUOUS.has(match.word.word) }
    },
    /** Mọi từ của kho xuất hiện trong bài, kèm câu chứa nó. Mỗi từ chỉ trả một lần. */
    scan(text) {
      const found = new Map()
      for (const sentence of toPlainText(text).match(SENTENCE) ?? []) {
        const tokens = sentence.toLowerCase().match(TOKEN) ?? []
        for (let index = 0; index < tokens.length;) {
          const match = matchAt(tokens, index)
          if (match && !found.has(match.word.word) && !AMBIGUOUS.has(match.word.word)) found.set(match.word.word, { word: match.word, sentence: sentence.trim() })
          index += match?.length ?? 1
        }
      }
      return [...found.values()]
    },
  }
}

let bank = null

/** Cả kho từ, chỉ tải ở trang kết quả và lúc tra từ. */
export function loadBank() {
  bank ??= Promise.all(TOPICS.map((topic) => loadTopic(topic.id)))
    .then((lists) => createBank(lists.flat()))
    .catch((error) => { bank = null; throw error })
  return bank
}
