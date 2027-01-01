// Từ học trong kho chỉ lưu lịch ôn. Lúc cần hiện chữ thì lấy lại nghĩa, phiên âm, ví dụ từ đúng những trại có từ đó.
import { loadCamp } from '../content/vocabulary/index.js'
import { getCampOf } from './climb.js'
import { liveEntries } from './srs.js'
import { getItemTopic } from './topicNumbers.js'

const isBare = (item) => !item.m

/** Từ vựng tra theo khóa, chỉ tải những trại chứa các từ đang cần. */
export async function loadWords(keys) {
  const camps = [...new Set(keys.map(getCampOf).filter(Boolean))]
  const lists = await Promise.all(camps.map(loadCamp))
  return new Map(lists.flat().map((word) => [word.word.toLowerCase(), word]))
}

/** Điền chữ cho các mục trong sổ. Mục không còn trong kho thì bỏ qua, không hiện thẻ trống. */
export async function fillBook(items, only = null) {
  const entries = only ?? liveEntries(items)
  const bare = entries.filter(([, item]) => isBare(item)).map(([key]) => key)
  const bank = bare.length ? await loadWords(bare) : new Map()
  return Object.fromEntries(entries.flatMap(([key, item]) => {
    if (!isBare(item)) return [[key, item]]
    const word = bank.get(key)
    if (!word) return []
    return [[key, {
      ...item, w: word.word, m: word.meaning, k: word.pos, p: word.phonetic, e: word.exampleSentence, t: word.exampleSentenceTranslate, from: getItemTopic(item),
    }]]
  }))
}
