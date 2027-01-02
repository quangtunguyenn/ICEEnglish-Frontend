// Bộ nhớ tự học: từ đã lưu, câu từng sai và tiến bộ. Luôn ghi vào máy trước nên dùng được ngay, không cần
// tài khoản và không chờ mạng. Có tài khoản thì tự gộp lên máy chủ để đổi máy vẫn còn.
import { track } from '../services/analytics.js'
import { getStudyDocs, putStudyDoc } from '../services/account.js'
import { getSession, subscribeSession } from '../services/session.js'
import { dayToKey, toDay } from './dates.js'
import { emptyDoc, KINDS, mergeDocs, tidyDoc } from './merge.js'
import { FIXED_STAGE, liveEntries, reviewed } from './srs.js'
import { getTopicNo } from './topicNumbers.js'

const STORAGE_KEY = 'ice-study'
const GUEST = 'guest'
const PUSH_DELAY = 3000
// Sổ đã có vài trăm từ thì mỗi lần gửi là cả trăm KB: gom lâu hơn cho đỡ tốn 4G. Rời trang là gửi ngay.
const BIG_PUSH_DELAY = 25000
const BIG_BOOK = 300
const RETRY_DELAY = 45000
const isEmptyDoc = (kind, data) => JSON.stringify(data) === JSON.stringify(emptyDoc(kind))
const parkedKey = (owner) => `${STORAGE_KEY}:${owner}`

const newState = (owner) => ({
  owner,
  docs: Object.fromEntries(KINDS.map((kind) => [kind, { version: 0, dirty: false, data: emptyDoc(kind) }])),
})

let state = newState(GUEST)
let savedText = null
let snapshot = toSnapshot(state)
let pushTimer = 0
let pushing = null
let connecting = null
let connectTimer = 0
const EMPTY_SNAPSHOT = toSnapshot(newState(GUEST))
const listeners = new Set()

function toSnapshot({ owner, docs }) {
  return { owner, words: docs.words.data.items, mistakes: docs.mistakes.data, progress: docs.progress.data }
}

/** Lấy bản mới nhất trên máy; tab khác có thể vừa ghi. */
function pull() {
  let text = null
  try { text = localStorage.getItem(STORAGE_KEY) } catch { return }
  if (text === savedText) return
  savedText = text
  try {
    const saved = JSON.parse(text)
    if (saved?.owner && KINDS.every((kind) => saved.docs?.[kind]?.data)) state = saved
  } catch { /* Bản lưu hỏng thì bắt đầu lại từ trống. */ }
  snapshot = toSnapshot(state)
}

function commit(next) {
  state = next
  snapshot = toSnapshot(state)
  try {
    savedText = JSON.stringify(state)
    localStorage.setItem(STORAGE_KEY, savedText)
  } catch { /* Hết chỗ hoặc bị chặn: vẫn dùng được tới khi đóng trang. */ }
  listeners.forEach((listener) => listener())
}

function update(kind, change) {
  pull()
  const doc = state.docs[kind]
  const data = tidyDoc(kind, change(doc.data))
  commit({ ...state, docs: { ...state.docs, [kind]: { ...doc, data, dirty: true } } })
  schedulePush(kind === 'words' && Object.keys(data.items).length > BIG_BOOK ? BIG_PUSH_DELAY : PUSH_DELAY)
}

/* ── Đồng bộ với tài khoản ── */

const isSynced = () => state.owner !== GUEST && getSession()?.userId === state.owner

function schedulePush(delay) {
  if (!isSynced()) return
  clearTimeout(pushTimer)
  pushTimer = setTimeout(pushStudy, delay)
}

async function pushKind(kind) {
  for (let attempt = 0; attempt < 4 && isSynced() && state.docs[kind].dirty; attempt += 1) {
    const { data: sent, version } = state.docs[kind]
    const result = await putStudyDoc(kind, version, sent)
    if (!isSynced()) return
    pull()
    const doc = state.docs[kind]
    const next = result.conflict
      ? { version: result.version, dirty: true, data: mergeDocs(kind, doc.data, { ...emptyDoc(kind), ...result.data }) }
      : { version: result.version, dirty: doc.data !== sent && JSON.stringify(doc.data) !== JSON.stringify(sent), data: doc.data }
    commit({ ...state, docs: { ...state.docs, [kind]: next } })
  }
}

/** Đẩy phần chưa lưu lên máy chủ. Mất mạng thì để đó, lát nữa tự thử lại. */
export function pushStudy() {
  clearTimeout(pushTimer)
  pushing ??= (async () => {
    try {
      for (const kind of KINDS) await pushKind(kind)
    } catch {
      schedulePush(RETRY_DELAY)
    } finally {
      pushing = null
    }
  })()
  return pushing
}

/** Đăng xuất khi còn phần chưa lưu lên tài khoản: cất riêng theo chủ, lần đăng nhập sau trên máy này gộp lại. */
function park() {
  if (state.owner === GUEST || !KINDS.some((kind) => state.docs[kind].dirty)) return
  try { localStorage.setItem(parkedKey(state.owner), JSON.stringify(state.docs)) } catch { /* Hết chỗ thì đành bỏ. */ }
}

function readParked(owner) {
  try {
    const docs = JSON.parse(localStorage.getItem(parkedKey(owner)))
    return KINDS.every((kind) => docs?.[kind]?.data) ? docs : null
  } catch { return null }
}

/**
 * Gắn dữ liệu trên máy với tài khoản ngay lúc đăng nhập, không chờ mạng. Nhờ vậy mất mạng giữa chừng thì phần học
 * của bạn này không bị tính cho bạn đăng nhập sau trên cùng máy.
 */
function claim(userId) {
  const parked = readParked(userId)
  if (state.owner === userId && !parked) return
  if (state.owner !== userId) park()
  const local = state.owner === GUEST || state.owner === userId ? state : newState(userId)
  commit({
    owner: userId,
    docs: Object.fromEntries(KINDS.map((kind) => {
      const doc = local.docs[kind]
      const data = parked ? mergeDocs(kind, doc.data, parked[kind].data) : doc.data
      const sameOwner = local.owner === userId
      return [kind, { version: sameOwner ? doc.version : 0, dirty: (sameOwner && doc.dirty) || Boolean(parked) || (!sameOwner && !isEmptyDoc(kind, data)), data }]
    })),
  })
  try { localStorage.removeItem(parkedKey(userId)) } catch { /* Còn sót thì lần sau gộp lại, không tính trùng. */ }
}

async function connect() {
  const session = getSession()
  pull()
  if (!session?.isLearner || !session.userId) {
    // Đăng xuất: dữ liệu đã nằm trên tài khoản, không để lại trên máy dùng chung.
    if (state.owner !== GUEST) {
      park()
      commit(newState(GUEST))
    }
    return
  }
  const { userId } = session
  claim(userId)
  const remote = await getStudyDocs()
  if (getSession()?.userId !== userId) return
  pull()
  if (state.owner !== userId) return
  const docs = Object.fromEntries(KINDS.map((kind) => {
    const { version, data } = remote?.[kind] ?? { version: 0, data: null }
    const mine = state.docs[kind].data
    if (!data) return [kind, { version: 0, dirty: !isEmptyDoc(kind, mine), data: mine }]
    const base = { ...emptyDoc(kind), ...data }
    const merged = mergeDocs(kind, base, mine)
    return [kind, { version, dirty: JSON.stringify(merged) !== JSON.stringify(tidyDoc(kind, base)), data: merged }]
  }))
  commit({ owner: userId, docs })
  schedulePush(500)
}

function syncStudy() {
  connecting ??= connect()
    .catch(() => {
      // Chưa có mạng: dùng bản trên máy, lát nữa tự gộp với bản trên tài khoản.
      clearTimeout(connectTimer)
      connectTimer = setTimeout(syncStudy, RETRY_DELAY)
    })
    .finally(() => { connecting = null })
  return connecting
}

/** Gọi một lần lúc mở trang. */
export function startStudySync() {
  let user = getSession()?.userId ?? ''
  pull()
  syncStudy()
  subscribeSession(() => {
    const current = getSession()?.userId ?? ''
    if (current === user) return
    user = current
    // Lần kết nối trước có thể đang dở với tài khoản cũ.
    Promise.resolve(connecting).then(syncStudy)
  })
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return
    pull()
    listeners.forEach((listener) => listener())
  })
  window.addEventListener('online', () => syncStudy())
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && isSynced() && KINDS.some((kind) => state.docs[kind].dirty)) pushStudy()
  })
}

/* ── Đọc và ghi ── */

export function subscribeStudy(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getStudy() {
  return snapshot
}

export const getEmptyStudy = () => EMPTY_SNAPSHOT

export const wordKey = (word) => String(word ?? '').trim().toLocaleLowerCase('en').replace(/\s+/g, ' ')

const countDay = (days, name, amount = 1, day = dayToKey(toDay())) => ({
  ...days,
  [day]: { ...days[day], [name]: (days[day]?.[name] ?? 0) + amount },
})

/** Ghi nhận hôm nay có học: `e` nộp đề, `r` ôn thẻ, `w` lưu từ. */
function logDay(name, amount) {
  update('progress', (progress) => ({ ...progress, days: countDay(progress.days, name, amount) }))
}

/** Từ của kho chỉ cần lưu lịch ôn, chữ nghĩa lấy lại từ kho lúc mở (xem book.js). `b` là số của chủ đề. */
const toStored = (item, source) => (item.topic && (!source || source === item.topic) && getTopicNo(item.topic)
  ? { b: getTopicNo(item.topic) }
  : {
      w: item.word.trim(),
      m: item.meaning.trim(),
      ...(item.pos && { k: item.pos }),
      ...(item.phonetic && { p: item.phonetic }),
      ...(item.exampleSentence && { e: item.exampleSentence }),
      ...(item.exampleSentenceTranslate && { t: item.exampleSentenceTranslate }),
      ...(source && { from: source }),
    })

/** Lưu từ vào sổ, trả về số từ mới. Từ đã có thì giữ nguyên lịch ôn. */
export function saveWords(words, source = '') {
  pull()
  const now = Date.now()
  const fresh = words.filter((item) => {
    const existing = state.docs.words.data.items[wordKey(item.word)]
    return wordKey(item.word) && item.meaning && (!existing || existing.del)
  })
  if (!fresh.length) return 0
  update('words', (doc) => ({
    items: {
      ...doc.items,
      ...Object.fromEntries(fresh.map((item, index) => [wordKey(item.word), {
        ...toStored(item, source),
        s: 0,
        due: toDay(),
        add: now + index,
        upd: now,
      }])),
    },
  }))
  logDay('w', fresh.length)
  track('words_saved', { count: fresh.length })
  return fresh.length
}

export function removeWord(key) {
  update('words', (doc) => ({ items: { ...doc.items, [key]: { del: 1, upd: Date.now() } } }))
}

/** Cất câu sai để hẹn làm lại. Câu đã có trong sổ mà sai lần nữa thì hẹn lại từ đầu. */
function saveMistakes(mistakes, passages = {}) {
  if (!mistakes.length) return
  const now = Date.now()
  update('mistakes', (doc) => ({
    items: {
      ...doc.items,
      ...Object.fromEntries(mistakes.map(({ id, ...item }) => [id, { ...item, s: 0, due: toDay() + 1, upd: now }])),
    },
    passages: { ...doc.passages, ...passages },
  }))
}

/** Làm xong bài của tuần: cất câu sai và tính hôm nay có học. */
export function saveQuiz(mistakes, passages) {
  saveMistakes(mistakes, passages)
  logDay('e')
}

export function removeMistake(key) {
  update('mistakes', (doc) => ({ ...doc, items: { ...doc.items, [key]: { del: 1, upd: Date.now() } } }))
}

export function recordReview(kind, key, correct) {
  update(kind, (doc) => {
    if (!doc.items[key]) return doc
    const item = reviewed(doc.items[key], correct, { key })
    // Câu sai đã đúng đủ số lần cách ngày thì ra khỏi sổ.
    const fixed = kind === 'mistakes' && item.s >= FIXED_STAGE
    return { ...doc, items: { ...doc.items, [key]: fixed ? { del: 1, upd: item.upd } : item } }
  })
  logDay('r')
}

/** Ghi điểm một lần nộp bài. Mở lại trang kết quả không tính thêm. */
export function recordExam(id, attempt) {
  pull()
  if (!id || state.docs.progress.data.history[id]) return
  update('progress', (progress) => ({
    ...progress,
    history: { ...progress.history, [id]: attempt },
    days: countDay(progress.days, 'e', 1, dayToKey(toDay(attempt.at))),
  }))
}

/** Cất câu sai của một lần nộp bài vào sổ, đúng một lần dù mở lại trang kết quả bao nhiêu lần. */
export function saveExamMistakes(id, mistakes, passages) {
  pull()
  const attempt = state.docs.progress.data.history[id]
  if (!attempt || attempt.kept) return
  saveMistakes(mistakes, passages)
  update('progress', (progress) => ({ ...progress, history: { ...progress.history, [id]: { ...progress.history[id], kept: 1 } } }))
}

export function setGoal(changes) {
  update('progress', (progress) => ({ ...progress, goal: { ...progress.goal, ...changes, upd: Date.now() } }))
}

/* ── Leo núi ── */

function updateClimb(change, { day = '', amount = 1 } = {}) {
  update('progress', (progress) => ({
    ...progress,
    climb: { ...progress.climb, ...change(progress.climb ?? {}), upd: Date.now() },
    ...(day && { days: countDay(progress.days, day, amount) }),
  }))
}

/** Ghi kết quả học từ trong kho: `results` là `[từ, nhớ đúng hay không]`. Từ mới thì vào sổ, từ cũ thì tính như một lần ôn. */
export function recordWords(results) {
  if (!results.length) return
  const now = Date.now()
  update('words', (doc) => {
    const items = { ...doc.items }
    for (const [card, right] of results) {
      const key = wordKey(card.word)
      const existing = items[key]
      const item = existing && !existing.del ? existing : { b: getTopicNo(card.topic), s: 0, n: 0, due: toDay(), add: now }
      items[key] = reviewed(item, right, { key, now })
    }
    return { items }
  })
}

/** Học xong một màn. Chơi lại màn cũ (`again`) thì tính là ôn, không tính thêm màn mới trong ngày. */
export function finishStage(results, { again = false } = {}) {
  recordWords(results)
  if (again) logDay('r', results.length)
  else logDay('c')
  track('stage_done', { words: results.length, right: results.filter(([, right]) => right).length })
}

/** Qua bài lên đỉnh thì cắm cờ. Thi trước khi học hết núi là vượt cấp: núi được tính đủ độ cao. */
export function passMountain(id, { skip = false } = {}) {
  updateClimb((climb) => ({
    flags: { ...climb.flags, [id]: climb.flags?.[id] ?? toDay() },
    ...(skip && { skip: [...new Set([...(climb.skip ?? []), id])] }),
  }), { day: 't' })
  track('mountain_passed', { id, skip })
}

/** Kết quả đo độ cao lúc mới vào. */
export function savePlacement(ids, metres) {
  updateClimb((climb) => ({ skip: [...new Set([...(climb.skip ?? []), ...ids])], placed: metres }), { day: 't' })
  track('placement_done', { metres })
}

export const setPace = (pace) => updateClimb(() => ({ pace }))

/** Ghi một lượt đua, trả về `true` nếu phá kỷ lục của chính mình. */
export function recordRace(score) {
  pull()
  const best = state.docs.progress.data.climb?.best ?? 0
  updateClimb(() => ({ best: Math.max(best, score) }), { day: 'g' })
  track('race_done', { score })
  return score > best
}

/* ── Chuyến tàu đọc hiểu ── */

function updateRead(change, { day = '', amount = 1 } = {}) {
  update('progress', (progress) => ({
    ...progress,
    read: { ...progress.read, ...change(progress.read ?? {}), upd: Date.now() },
    ...(day && { days: countDay(progress.days, day, amount) }),
  }))
}

/**
 * Đọc xong một bài. Làm lại thì giữ kết quả tốt hơn và không cộng thêm cây số.
 * `traps` là danh sách kiểu bẫy vừa dính, `words` là số từ của bài, `seconds` là thời gian làm.
 */
export function finishReading(id, { stars, right, total, words, seconds = 0, traps = [] }) {
  updateRead((read) => {
    const old = read.done?.[id]
    const better = !old || stars * 100 + right >= (old.s ?? 0) * 100 + (old.r ?? 0)
    const counts = { ...read.traps }
    for (const trap of traps) counts[trap] = (counts[trap] ?? 0) + 1
    return {
      done: { ...read.done, [id]: { ...(better ? { s: stars, r: right, n: total, w: words, c: Math.round(seconds) } : old), at: old?.at ?? toDay(), t: Date.now() } },
      traps: counts,
    }
  }, { day: 'b' })
  track('reading_done', { id, stars, right, total })
}

/**
 * Ghi mấy câu soi bẫy vừa làm. Xong cả lượt (`done`) mới tính là có học hôm nay. `score` có khi chơi tính giờ:
 * trả về `true` nếu phá kỷ lục của chính mình.
 */
export function recordTrapCards({ cards, traps = [], score = null, done = score !== null }) {
  pull()
  const best = state.docs.progress.data.read?.best ?? 0
  updateRead((read) => {
    const counts = { ...read.traps }
    for (const trap of traps) counts[trap] = (counts[trap] ?? 0) + 1
    return { traps: counts, cards: (read.cards ?? 0) + cards, best: Math.max(best, score ?? 0) }
  }, { day: done ? 's' : '' })
  if (done) track('traps_done', { ...(score !== null && { score }) })
  return score !== null && score > best
}

/** Luyện riêng một kiểu bẫy: câu nào tránh được thì gỡ bớt khỏi hồ sơ, câu nào dính thì ghi thêm. */
export function recordDrill(trap, { caught, traps = [] }) {
  pull()
  updateRead((read) => {
    const counts = { ...read.traps }
    for (const id of traps) counts[id] = (counts[id] ?? 0) + 1
    return { traps: counts, fixed: { ...read.fixed, [trap]: Math.min(counts[trap] ?? 0, (read.fixed?.[trap] ?? 0) + caught) } }
  }, { day: 's' })
  track('traps_done')
}

export const countWords = (words) => liveEntries(words).length
