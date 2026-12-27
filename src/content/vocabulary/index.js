export { getTopic, TOPIC_GROUPS, TOPICS, TOTAL_WORDS } from './topics.js'

const files = import.meta.glob('./*.json', { import: 'default' })
const cache = new Map()

/** Từ của một chủ đề, cùng hình dạng với từ vựng của bài học để dùng chung bộ thẻ. */
export function loadTopic(id) {
  if (!cache.has(id)) {
    const request = files[`./${id}.json`]().then((rows) => {
      const words = rows.map(([word, pos, phonetic, meaning, exampleSentence, exampleSentenceTranslate, extra]) => ({
        id: `${id}:${word}`, topic: id, word, pos, phonetic, meaning, exampleSentence, exampleSentenceTranslate, extra,
      }))
      // Để use() của React đọc được ngay khi dữ liệu đã có, trang không phải qua khung chờ.
      Object.assign(request, { status: 'fulfilled', value: words })
      return words
    })
    request.catch(() => cache.delete(id))
    cache.set(id, request)
  }
  return cache.get(id)
}
