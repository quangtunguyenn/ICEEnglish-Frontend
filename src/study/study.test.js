import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'
import { createQuiz } from '../utils/wordDeck.js'
import { FIXED_STAGE, reviewed } from './srs.js'

const memory = () => {
  const data = new Map()
  return new Proxy({
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, String(value)) },
    removeItem: (key) => { data.delete(key) },
  }, { ownKeys: () => [...data.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) })
}

let vite, store, notifyAuthChange, logout
const calls = { remote: {}, online: true }
const token = (userId) => `x.${Buffer.from(JSON.stringify({ userId, role: 'MEMBER' })).toString('base64url')}.x`
const settle = () => new Promise((resolve) => setTimeout(resolve, 30))

before(async () => {
  globalThis.localStorage = memory()
  globalThis.sessionStorage = memory()
  globalThis.window = Object.assign(new EventTarget(), { location: { pathname: '/' } })
  globalThis.document = Object.assign(new EventTarget(), { hidden: false })
  vite = await createServer({ appType: 'custom', logLevel: 'silent', server: { middlewareMode: true, hmr: false, ws: false } })
  const { api, logout: signOut } = await vite.ssrLoadModule('/src/services/api.js')
  logout = signOut
  api.defaults.adapter = async (config) => {
    if (!calls.online) throw Object.assign(new Error('offline'), { config, code: 'ERR_CANCELED' })
    const respond = (data) => ({ data, status: 200, statusText: 'OK', headers: {}, config })
    return respond(config.method === 'get' ? calls.remote : { conflict: false, version: 1 })
  }
  ;({ notifyAuthChange } = await vite.ssrLoadModule('/src/services/session.js'))
  store = await vite.ssrLoadModule('/src/study/store.js')
  store.startStudySync()
})
after(async () => { await vite.close(); process.exitCode ??= 0; setTimeout(() => process.exit(), 50).unref() })

async function signIn(userId) {
  localStorage.setItem('accessToken', token(userId))
  notifyAuthChange()
  await settle()
}
async function signOut() {
  logout({ clean: true })
  await settle()
}
const words = () => Object.keys(store.getStudy().words)
const word = (name) => [{ word: name, meaning: `nghĩa của ${name}` }]

test('work done offline waits for its owner and never reaches the next student on the same machine', async () => {
  calls.online = false
  await signIn('an')
  store.saveWords(word('resilient'))
  assert.equal(store.getStudy().owner, 'an')
  await signOut()
  assert.deepEqual(words(), [])

  calls.online = true
  await signIn('binh')
  assert.deepEqual(words(), [])
  store.saveWords(word('notion'))
  await signOut()

  await signIn('an')
  assert.deepEqual(words(), ['resilient'])
  await signOut()
})

test('words saved before signing up follow the student into the account', async () => {
  store.saveWords(word('campus'))
  await signIn('chi')
  assert.deepEqual(words(), ['campus'])
  assert.equal(store.getStudy().owner, 'chi')
  await signOut()
})

test('repeating a question on the same day does not clear it from the mistake book', () => {
  let item = { s: 0, due: 100 }
  item = reviewed(item, true, { day: 100, now: 1 })
  assert.equal(item.s, 1)
  for (let round = 0; round < FIXED_STAGE + 2; round += 1) item = reviewed(item, true, { day: 100, now: 2 })
  assert.equal(item.s, 1)
  assert.equal(reviewed(item, false, { day: 100 }).s, 0)
  assert.equal(reviewed(item, true, { day: item.due }).s, 2)
})

test('a quiz never offers a second meaning that is also right', () => {
  const words = [
    { id: '1', word: 'polite', meaning: 'lịch sự, nhã nhặn' },
    { id: '2', word: 'courteous', meaning: 'nhã nhặn' },
    { id: '3', word: 'boil', meaning: 'sôi' },
    { id: '4', word: 'knock', meaning: 'gõ cửa' },
  ]
  for (let round = 0; round < 20; round += 1) {
    assert.ok(!createQuiz(words)[0].some((option) => option.id === '2'))
  }
})
