import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

let server
let starter
before(async () => {
  server = await createServer({ appType: 'custom', logLevel: 'silent', server: { middlewareMode: true, hmr: false } })
  starter = await server.ssrLoadModule('/src/services/starterContent.js')
})
after(() => server.close())

/** Máy chủ giả: nhớ những gì đã nạp, có thể cho hỏng ở một lệnh để thử nạp tiếp. */
function fakeApi({ failOn } = {}) {
  const store = { lessons: [], readings: [], exams: [] }
  let serial = 0
  const read = async (file) => JSON.parse(await file.text())
  const find = (list, id) => list.find((item) => (item.video_id ?? item.id) === id)
  const api = {
    failOn,
    store,
    getVideoTitles: async () => structuredClone(store.lessons),
    getAdminReadingBlogs: async () => ({ items: structuredClone(store.readings) }),
    getAdminExams: async () => structuredClone(store.exams),
    uploadLearningBundle: async (file) => {
      const { video } = await read(file)
      const item = { video_id: `v${++serial}`, title: video.title, position: video.position, guest: false }
      store.lessons.push(item)
      return { videoId: item.video_id }
    },
    setVideoGuestAccess: async (id, value) => { find(store.lessons, id).guest = value },
    importReadingBlog: async (file) => {
      const item = { id: `r${++serial}`, title: (await read(file)).blog.title, status: 'DRAFT' }
      store.readings.push(item)
      return { id: item.id }
    },
    setReadingGuestAccess: async (id, value) => { find(store.readings, id).guest = value },
    publishReadingBlog: async (id) => { find(store.readings, id).status = 'PUBLISHED' },
    importExam: async (file, examType) => {
      const item = { id: `e${++serial}`, title: (await read(file)).exam.title, examType, status: 'DRAFT', revealed: false }
      store.exams.push(item)
      return { id: item.id }
    },
    setExamGuestAccess: async (id, value) => { find(store.exams, id).guest = value },
    getExamAnswersRevealed: async (id) => find(store.exams, id).revealed,
    toggleExamAnswersRevealed: async (id) => { find(store.exams, id).revealed = !find(store.exams, id).revealed },
    publishExam: async (id) => {
      if (api.failOn === 'publishExam') throw new Error('mất mạng')
      find(store.exams, id).status = 'PUBLISHED'
    },
  }
  return api
}

test('loads every starter item, published and opened as intended', async () => {
  const api = fakeApi()
  const progress = []
  await starter.loadStarterContent((count) => progress.push(count), api)
  assert.deepEqual(progress, [1, 2, 3, 4, 5, 6, 7, 8])
  assert.equal(starter.STARTER_TOTAL, 8)
  assert.deepEqual(api.store.lessons.map((item) => item.guest), [true, true, true, false])
  assert.deepEqual(api.store.readings.map((item) => [item.status, item.guest]), [['PUBLISHED', true], ['PUBLISHED', false]])
  assert.deepEqual(
    api.store.exams.map((item) => [item.examType, item.status, item.guest, item.revealed]),
    [['MOCK', 'PUBLISHED', true, false], ['GENERAL_EXAM', 'PUBLISHED', true, true]],
  )
})

test('continues after a failure without creating duplicates', async () => {
  const api = fakeApi({ failOn: 'publishExam' })
  await assert.rejects(starter.loadStarterContent(undefined, api), /mất mạng/)
  assert.equal(api.store.exams[0].status, 'DRAFT')
  api.failOn = ''
  await starter.loadStarterContent(undefined, api)
  await starter.loadStarterContent(undefined, api)
  assert.equal(api.store.lessons.length, 4)
  assert.equal(api.store.readings.length, 2)
  assert.equal(api.store.exams.length, 2)
  assert.ok(api.store.exams.every((item) => item.status === 'PUBLISHED'))
  assert.equal(api.store.exams.find((item) => item.examType === 'GENERAL_EXAM').revealed, true)
})

test('keeps a lesson position the admin already uses', async () => {
  const api = fakeApi()
  api.store.lessons.push({ video_id: 'mine', title: 'Bài của tôi', position: '3.1', guest: false })
  await starter.loadStarterContent(undefined, api)
  assert.equal(api.store.lessons.find((item) => item.title === 'Sống xanh').position, null)
  assert.equal(api.store.lessons[0].guest, false)
})

test('starter exams follow the 40-question format', async () => {
  for (const [name, minutes] of [['de-luyen-01', undefined], ['de-thi-thu-01', 50]]) {
    const { exam, parts } = (await server.ssrLoadModule(`/src/content/starter/${name}.json`)).default
    const questions = parts.flatMap((part) => part.questions)
    assert.equal(exam.duration_minutes, minutes)
    assert.deepEqual(questions.map((question) => question.order_index), Array.from({ length: 40 }, (_, index) => index + 1))
    for (const question of questions) {
      assert.deepEqual(Object.keys(question.options), ['A', 'B', 'C', 'D'])
      assert.equal(new Set(Object.values(question.options)).size, 4, `${name} câu ${question.order_index}`)
      assert.ok(question.options[question.correct_option] && question.explanation, `${name} câu ${question.order_index}`)
    }
  }
})
