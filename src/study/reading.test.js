import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'
import { READINGS } from '../content/reading/catalog.js'
import { TRAP_CARDS } from '../content/reading/traps.js'
import { UNITS } from '../content/reading/units.js'
import { getPageMeta, getReadingSeo, getRouteSeo, ownsItsSeo } from '../utils/seo.js'
import { mergeDocs } from './merge.js'
import { formatTime, getJourney, getLevel, getMinutes, getNewStations, getPair, getPicks, getQuote, getStars, getTrapProfile, getWords, REAL_PAIRS, STATIONS, toPieces, toPlain, TRAPS, TRIP_KM, readDare, getContext, getTrapQuestions } from './reading.js'
import { SKILLS } from './skills.js'

const BANK = new URL('../content/reading/bai/', import.meta.url)
const readings = readdirSync(BANK).map((file) => JSON.parse(readFileSync(new URL(file, BANK), 'utf8')))
const photos = JSON.parse(readFileSync(new URL('../content/reading/photos.json', import.meta.url), 'utf8'))
const publicFile = (path) => new URL(`../../public/${path}`, import.meta.url)
const doneAll = (list, item = { s: 3, r: 5, n: 5 }) => ({ done: Object.fromEntries(list.map(({ id, words }, index) => [id, { ...item, w: words, at: 100 + index }])) })

let server
before(async () => { server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' }) })
after(async () => { await server?.close() })

test('the bank has an easy, a medium and a hard reading for each of the ten units', () => {
  assert.equal(readings.length, READINGS.length)
  for (const unit of UNITS) assert.deepEqual(READINGS.filter((reading) => reading.unit === unit.id && reading.level !== 'D').map(({ level }) => level).sort(), ['A', 'B', 'C'], unit.english)
  // Bài khó ngang đề thi đi theo cặp: 8 câu với 10 câu là trọn phần đọc hiểu của một đề.
  assert.deepEqual(READINGS.filter(({ level }) => level === 'D').map(({ questions }) => questions).sort((a, b) => a - b), [8, 8, 8, 8, 8, 10, 10, 10, 10, 10])
  for (const unit of UNITS) assert.equal(READINGS.filter((reading) => reading.unit === unit.id && reading.level === 'D').length, 1, unit.english)
  for (const { id, words, questions } of READINGS) {
    const reading = readings.find((item) => item.id === id)
    assert.equal(reading.words, words, id)
    assert.equal(reading.questions.length, questions, id)
    assert.ok({ A: [5], B: [8], C: [10], D: [8, 10] }[reading.level].includes(questions), id)
    assert.equal(getMinutes(reading), getMinutes({ questions }), id)
  }
})

test('every question has one right answer, named traps and evidence in the text', () => {
  const letters = [0, 0, 0, 0]
  let longest = 0
  for (const reading of readings) {
    const has = ([p, s]) => assert.ok(reading.paragraphs[p]?.lines[s], `${reading.id}: không có câu ${p},${s}`)
    for (const { gist, lines } of reading.paragraphs) {
      assert.equal(new Set(gist).size, 2, reading.id)
      for (const [english, vietnamese] of lines) assert.ok(english && vietnamese, reading.id)
    }
    for (const question of reading.questions) {
      const where = `${reading.id}: ${question.stem}`
      assert.ok(SKILLS[question.kind], where)
      assert.equal(new Set(question.options.map(([text]) => text.toLowerCase())).size, 4, where)
      question.options.forEach(([, trap, why], index) => {
        assert.ok(why.length > 5, where)
        if (index === question.right) assert.equal(trap, null, where)
        else assert.ok(TRAPS[trap], `${where}: bẫy "${trap}"`)
      })
      assert.ok(question.proof.length, where)
      question.proof.forEach(has)
      letters[question.right] += 1
      const sizes = question.options.map(([text]) => text.length)
      if (sizes.every((size, index) => index === question.right || size < sizes[question.right])) longest += 1
    }
    assert.ok(reading.questions.some(({ prove }) => prove), `${reading.id}: thiếu câu chỉ bằng chứng`)
    has(reading.grammar.proof)
    assert.ok(reading.sources.length && reading.sources.every(([name, url]) => name && url.startsWith('https://')), reading.id)
    assert.equal(reading.hook.options.length, 3, reading.id)
    assert.ok(getWords(reading).every(({ word, meaning, exampleSentence, exampleSentenceTranslate }) => word && meaning && exampleSentence && exampleSentenceTranslate), reading.id)
  }
  const total = letters.reduce((sum, count) => sum + count, 0)
  for (const count of letters) assert.ok(count / total > 0.2 && count / total < 0.3, `Chữ cái đúng lệch: ${letters}`)
  assert.ok(longest / total < 0.35, 'Đáp án đúng dài nhất quá nhiều, học sinh đoán mò được')
})

test('questions about an underlined word show the sentence that holds it', () => {
  let count = 0
  for (const reading of readings) for (const question of reading.questions) {
    const quote = getQuote(reading, question)
    if (!['dong-nghia', 'trai-nghia', 'quy-chieu', 'dien-dat-lai'].includes(question.kind)) { assert.deepEqual(quote, []); continue }
    const [p, s] = quote.at(-1)
    const word = question.stem.match(/^The (?:word|phrase) (.+?),? in /)?.[1]
    const marked = toPieces(reading.paragraphs[p].lines[s][0]).filter((piece) => piece.mark).map((piece) => piece.text)
    assert.ok(word ? marked.includes(word) : marked.some((text) => text.length > 25), `${reading.id}: ${question.stem}`)
    count += 1
  }
  assert.equal(count, 110)
  assert.equal(toPlain('They [I] were {very} late. [IV] So'), 'They were very late. So')
})

test('every picture exists, is light and names its author and licence', () => {
  for (const { id } of READINGS) {
    const photo = photos.covers[id]
    assert.ok(photo?.by && photo.lic && photo.alt && photo.page.startsWith('https://commons.wikimedia.org/'), id)
    if (photo.lic.startsWith('CC')) assert.ok(photo.url.startsWith('https://'), id)
    for (const [file, max] of [[`${id}.webp`, 110], [`${id}-480.webp`, 40], [`${id}.jpg`, 220]]) assert.ok(statSync(publicFile(`bai-doc/${file}`)).size < max * 1024, file)
  }
  for (const { id } of STATIONS.slice(1)) {
    assert.ok(photos.stops[id]?.by, id)
    assert.ok(existsSync(publicFile(`ga/${id}.webp`)) && existsSync(publicFile(`ga/${id}-480.webp`)), id)
  }
})

test('trap cards quote a real reading and mix true statements with traps', () => {
  for (const card of TRAP_CARDS) {
    const reading = readings.find(({ id }) => id === card.reading)
    assert.ok(reading, card.id)
    assert.ok(card.trap === null || TRAPS[card.trap], card.id)
    assert.ok(card.text && card.claim && card.why, card.id)
  }
  const fair = TRAP_CARDS.filter(({ trap }) => !trap).length / TRAP_CARDS.length
  assert.ok(fair > 0.25 && fair < 0.55, `Tỷ lệ câu không bẫy: ${fair}`)
  assert.equal(new Set(TRAP_CARDS.map(({ id }) => id)).size, TRAP_CARDS.length)
})

test('the train starts at Di An, never runs backwards and reaches Hai Phong before the readings run out', () => {
  const start = getJourney(null)
  assert.deepEqual([start.km, start.station.id, start.next.id, start.count], [0, 'di-an', 'binh-thuan', 0])
  let before = start
  const passed = []
  READINGS.forEach((_, index) => {
    const now = getJourney(doneAll(READINGS.slice(0, index + 1)))
    assert.ok(now.km > before.km || before.next === null)
    passed.push(...getNewStations(before, now).map(({ id }) => id))
    before = now
  })
  assert.deepEqual([before.km, before.next, before.share], [TRIP_KM, null, 1])
  assert.deepEqual(passed, STATIONS.slice(1).map(({ id }) => id))
  assert.equal(getJourney(doneAll(READINGS.filter(({ level }) => level !== 'D'))).station.id, 'ha-noi')
})

test('stars need evidence, and suggestions follow what the student can do', () => {
  assert.equal(getStars({ right: 5, total: 5, proofs: 1, proven: 1 }), 3)
  assert.equal(getStars({ right: 5, total: 5, proofs: 1, proven: 0 }), 2)
  assert.equal(getStars({ right: 3, total: 5, proofs: 1, proven: 1 }), 2)
  assert.equal(getStars({ right: 1, total: 5, proofs: 1, proven: 1 }), 1)

  assert.equal(getPicks(null).length, 3)
  assert.ok(getPicks(null).every(({ reading }) => reading.level === 'A'))
  const easy = READINGS.filter(({ level }) => level === 'A').slice(0, 1)
  assert.equal(getLevel(doneAll(easy)), 'B')
  assert.equal(getLevel(doneAll(easy, { s: 1, r: 1, n: 5 })), 'A')
  for (let count = 1; count <= READINGS.length; count += 1) {
    const read = doneAll(READINGS.slice(0, count))
    const picks = getPicks(read)
    assert.equal(new Set(picks.map(({ reading }) => reading.id)).size, Math.min(3, count === READINGS.length ? 3 : READINGS.length - count), `đã đọc ${count} bài`)
    if (count < READINGS.length) assert.ok(picks.every(({ reading }) => !read.done[reading.id]))
  }
  // Đọc hết bài khó rồi thì gợi ý mức gần nhất còn bài.
  const [next] = getPicks(doneAll(READINGS.filter(({ level }) => level === 'C' || level === 'D')))
  assert.deepEqual([next.reading.level, next.reason], ['B', 'Vừa sức em'])
})

test('exam-level readings come in pairs, and a finished pair adds up to one exam', () => {
  assert.equal(REAL_PAIRS.length * 2, READINGS.filter(({ level }) => level === 'D').length)
  for (const [short, long] of REAL_PAIRS) {
    assert.deepEqual([short.questions, long.questions], [8, 10])
    assert.equal(getPair(null, short.id).other, long)
    assert.equal(getPair(null, long.id).other, short)
  }
  const [[short, long], [next]] = REAL_PAIRS
  const first = { [short.id]: { s: 2, r: 6, n: 8, c: 500 } }
  const half = getPair({ done: first }, short.id)
  assert.deepEqual([half.full, half.total, half.minutes, half.seconds], [false, 18, 25, 0])
  const both = getPair({ done: { ...first, [long.id]: { s: 3, r: 9, n: 10, c: 700 } } }, long.id)
  assert.deepEqual([both.full, both.right, both.seconds, both.fresh], [true, 15, 1200, next])
  // Bài làm từ hồi chưa lưu thời gian thì không tự nghĩ ra tổng thời gian.
  assert.equal(getPair({ done: { ...first, [long.id]: { s: 3, r: 9, n: 10 } } }, long.id).seconds, 0)
  assert.equal(getPair({ done: first }, 'ketchup-tung-la-nuoc-mam'), null)
})

test('the trap profile only names a favourite trap once there is enough to say so', () => {
  assert.equal(getTrapProfile(null).top, null)
  assert.equal(getTrapProfile({ traps: { qua: 2 } }).top, null)
  assert.equal(getTrapProfile({ traps: { qua: 2, them: 2 } }).top, null)
  assert.equal(getTrapProfile({ traps: { qua: 3, them: 1 } }).top.id, 'qua')
  assert.equal(getTrapProfile({ traps: { qua: 3, them: 1 }, fixed: { qua: 3 } }).top.id, 'them')
  assert.equal(getTrapProfile({ traps: { qua: 3, them: 1 }, fixed: { qua: 3, them: 1 } }).top, null)
  assert.equal(formatTime(59), '59 giây')
  assert.equal(formatTime(120), '2 phút')
  assert.equal(formatTime(425), '7 phút 5 giây')
  assert.deepEqual([5, 8, 10].map((questions) => getMinutes({ questions })), [6, 10, 15])
})

test('reading on two devices keeps the better attempt and loses nothing', () => {
  const phone = { read: { done: { a: { s: 3, r: 5, n: 5, w: 200, at: 10 }, b: { s: 1, r: 2, n: 5, w: 210, at: 12 } }, traps: { qua: 2 }, fixed: { qua: 1 }, best: 7, cards: 10, upd: 5 } }
  const laptop = { read: { done: { a: { s: 1, r: 2, n: 5, w: 200, at: 8 }, c: { s: 2, r: 6, n: 8, w: 300, at: 13 } }, traps: { qua: 1, them: 4 }, fixed: { qua: 2 }, best: 9, cards: 5, upd: 9 } }
  for (const [left, right] of [[phone, laptop], [laptop, phone]]) {
    const { read } = mergeDocs('progress', left, right)
    assert.deepEqual(Object.keys(read.done).sort(), ['a', 'b', 'c'])
    assert.deepEqual([read.done.a.s, read.done.a.at], [3, 8])
    assert.deepEqual([read.traps.qua, read.traps.them, read.best, read.cards], [2, 4, 9, 10])
    assert.deepEqual(read.fixed, { qua: 2 })
  }
})

test('each reading page has its own title, description and picture for sharing', () => {
  const titles = new Set()
  for (const reading of READINGS) {
    const path = `/doc-hieu/${reading.id}`
    const seo = getReadingSeo(reading)
    assert.ok(ownsItsSeo(path) && ownsItsSeo(`${path}/`), path)
    assert.ok(seo.title.length >= 25 && seo.title.length <= 80, `${path}: tiêu đề dài ${seo.title.length}`)
    assert.ok(seo.description.length >= 60 && seo.description.length <= 240, `${path}: mô tả dài ${seo.description.length}`)
    const { canonical, meta } = getPageMeta(path, seo)
    assert.equal(canonical, `https://iceenglish.vn${path}`)
    assert.ok(meta.some(([, key, content]) => key === 'og:image' && content.endsWith(`/bai-doc/${reading.id}.jpg`)), path)
    titles.add(seo.title)
  }
  assert.equal(titles.size, READINGS.length)
  for (const path of ['/doc-hieu', '/doc-hieu/soi-bay', '/doc-hieu/a1a4c613-5565-4c04-b4d5-7a4591bc14f3', '/doc-hieu/ketchup-tung-la-nuoc-mam/tu-vung']) assert.equal(ownsItsSeo(path), false, path)
  assert.equal(getRouteSeo('/doc-hieu/soi-bay').indexable, true)
})

test('tapping any word in any reading gives a meaning without asking the AI', async () => {
  const { loadBank } = await server.ssrLoadModule('/src/study/bank.js')
  const { lemmas } = await server.ssrLoadModule('/src/study/lemma.js')
  const { BASIC } = await server.ssrLoadModule('/src/content/reading/basic.js')
  const bank = await loadBank()
  const missing = new Set()
  for (const reading of readings) for (const { lines } of reading.paragraphs) for (const [english] of lines) for (const [word] of toPlain(english).matchAll(/\p{L}+(?:[-'’]\p{L}+)*/gu)) {
    const forms = [word.toLowerCase(), ...lemmas(word).map(({ base }) => base)]
    if (!/^\p{Lu}/u.test(word) && !forms.some((form) => reading.senses[form] || BASIC.has(form)) && !bank.find(word)) missing.add(word)
  }
  // Mấy mảnh này nằm trong tên riêng hoặc từ ghép có dấu, máy tách ra chứ không phải từ tiếng Anh.
  for (const piece of ['s', 'von', 'glocalisation']) missing.delete(piece)
  assert.deepEqual([...missing], [])
})

test('the home page and the first screen of a reading work before any data is loaded', async () => {
  const { ReadingHome } = await server.ssrLoadModule('/src/components/reading/ReadingHome.jsx')
  const { ReadingPlayer } = await server.ssrLoadModule('/src/components/reading/ReadingPlayer.jsx')
  const draw = (element) => renderToStaticMarkup(createElement(MemoryRouter, null, element))
  const home = draw(createElement(ReadingHome))
  assert.match(home, /<h1[^>]*>Chuyến tàu đọc hiểu<\/h1>/)
  for (const { id } of READINGS) assert.ok(home.includes(`/doc-hieu/${id}"`), id)
  const reading = readings.find(({ id }) => id === 'ketchup-tung-la-nuoc-mam')
  const page = draw(createElement(ReadingPlayer, { reading }))
  assert.match(page, /<h1[^>]*>Ketchup Was Once a Fish Sauce<\/h1>/)
  assert.ok(page.includes('Cá lên men') && page.includes('Xem cả bài kèm bản dịch'))
  assert.ok(!page.includes(reading.hook.answer), 'Câu trả lời lộ ra trước khi đọc')
})

test('a dare link carries the score of a friend and ignores anything else', () => {
  assert.equal(readDare('?thach=14', 88), 14)
  for (const search of ['', '?thach=', '?thach=0', '?thach=-3', '?thach=2.5', '?thach=999', '?thach=abc', '?moc=14']) assert.equal(readDare(search, 88), 0, search)
})

test('every trap can be practised alone on real questions that show enough text to answer', () => {
  const bank = readings.filter(({ level }) => level !== 'D')
  for (const trap of Object.keys(TRAPS)) {
    assert.ok(bank.filter((reading) => getTrapQuestions(reading, trap).length).length >= 12, trap)
    for (const reading of bank) for (const question of getTrapQuestions(reading, trap)) {
      const { quote, parts } = getContext(reading, question)
      const shown = ([p, s]) => (quote ? quote.some(([a, b]) => a === p && b === s) : parts ? parts.includes(p) : true)
      assert.ok(question.proof.every(shown), `${reading.id}: ${question.stem}`)
    }
  }
})
