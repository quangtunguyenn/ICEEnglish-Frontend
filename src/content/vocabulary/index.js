export { getTopic, TOPIC_GROUPS, TOPICS, TOTAL_WORDS } from './topics.js'

const toWord = (topic, [word, pos, phonetic, meaning, exampleSentence, exampleSentenceTranslate, extra]) => ({
  id: `${topic}:${word}`, topic, word, pos, phonetic, meaning, exampleSentence, exampleSentenceTranslate, extra,
})

const files = import.meta.glob('./*.json', { import: 'default' })
const cache = new Map()

/** Từ của một chủ đề, cùng hình dạng với từ vựng của bài học để dùng chung bộ thẻ. */
const camps = import.meta.glob('./camps/*.json', { import: 'default' })
const campCache = new Map()

/** Từ của một trại trên đường leo núi: một tệp nhỏ cho năm sáu màn liền nhau, điện thoại chỉ tải đúng chặng đang học. */
export function loadCamp(id) {
  if (!campCache.has(id)) {
    const request = camps[`./camps/${id}.json`]().then((rows) => rows.map(([topic, ...row]) => toWord(topic, row)))
    request.catch(() => campCache.delete(id))
    campCache.set(id, request)
  }
  return campCache.get(id)
}

export function loadTopic(id) {
  if (!cache.has(id)) {
    const request = files[`./${id}.json`]().then((rows) => {
      const words = rows.map((row) => toWord(id, row))
      // Để use() của React đọc được ngay khi dữ liệu đã có, trang không phải qua khung chờ.
      Object.assign(request, { status: 'fulfilled', value: words })
      return words
    })
    request.catch(() => cache.delete(id))
    cache.set(id, request)
  }
  return cache.get(id)
}
