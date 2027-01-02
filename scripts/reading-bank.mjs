// node scripts/reading-bank.mjs : đọc bản thảo trong content/reading, kiểm lỗi rồi ghi kho bài vào src/content/reading.
// Có một lỗi là dừng, không ghi gì. Cách viết bản thảo nằm trong content/reading/README.md.
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'

const SOURCE = 'content/reading'
const TARGET = 'src/content/reading'
const KINDS = new Set(['y-chinh', 'dong-nghia', 'trai-nghia', 'quy-chieu', 'khong-nhac-den', 'suy-luan', 'dien-dat-lai', 'tom-tat', 'vi-tri', 'chi-tiet', 'muc-dich'])
const TRAPS = new Set(['chep', 'nguoc', 'qua', 'them', 'lac', 'hep', 'nghia', 'gan'])
const ORDER_FIXED = /^(Paragraph \d|\[(I|II|III|IV)\])$/
const WORDS_PER_READING = 10
// Nghĩa đúng trong từng bài, dùng khi học sinh chạm vào từ: từ chưa có trong kho, hoặc trong kho mang nghĩa khác.
// "*" là nghĩa chung cho mọi bài. Để trống nghĩa là cụm đó không dùng trong bài, đừng gợi ý.
const SENSES = JSON.parse(await readFile(`${SOURCE}/nghia-khac.json`, 'utf8'))

const cells = (text) => text.split('|').map((cell) => cell.trim())
const bare = (text) => text.replace(/[{}]/g, '').replace(/\[(I|II|III|IV)\]\s*/g, '')
const marks = (text) => [...text.matchAll(/\{([^}]*)\}/g)].map((match) => match[1])
const countWords = (text) => text.match(/[A-Za-z0-9][A-Za-z0-9'’.,%-]*/g)?.length ?? 0

// Xáo đáp án theo một dãy số cố định: chạy lại ra đúng thứ tự cũ, và chữ cái đúng rải đều A, B, C, D.
let seed = 7
const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648

const errors = []

function parse(file, text) {
  const readings = []
  let reading
  let paragraph
  let question
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim()
    if (!line) return
    const at = `${file}:${index + 1}`
    const bad = (message) => errors.push(`${at} ${message}: ${line.slice(0, 80)}`)
    if (line.startsWith('===')) {
      const [id, unit, level, title] = cells(line.slice(3))
      if (!/^[a-z0-9-]+$/.test(id) || !title || !/^[ABCD]$/.test(level)) bad('dòng đầu bài sai')
      reading = { id, unit: Number(unit), level, title, summary: '', hook: null, sources: [], paragraphs: [], questions: [], grammar: null }
      readings.push(reading)
      paragraph = question = null
      return
    }
    const tagged = /^(sum|hook|src|pic|P|Q|G)\|\s*(.*)$/.exec(line)
    if (tagged) {
      const [, tag, rest] = tagged
      const parts = cells(rest)
      if (tag === 'sum') reading.summary = rest
      else if (tag === 'hook') {
        const [ask, ...options] = parts
        const answer = options.pop()
        const right = options.findIndex((option) => option.startsWith('*'))
        if (right < 0 || options.length !== 3) bad('câu đoán sai')
        reading.hook = { ask, options: options.map((option) => option.replace(/^\*/, '').trim()), right, answer }
      } else if (tag === 'src') reading.sources = rest.split('||').map((source) => source.split(' ; ').map((part) => part.trim()))
      else if (tag === 'P') {
        paragraph = { gist: [parts.find((part) => part.startsWith('*'))?.slice(1).trim(), parts.find((part) => !part.startsWith('*'))], lines: [] }
        if (!paragraph.gist[0] || !paragraph.gist[1]) bad('ý đoạn sai')
        reading.paragraphs.push(paragraph)
        question = null
      } else if (tag === 'Q') {
        const [kind, stem, proof = '', flags = ''] = parts
        if (!KINDS.has(kind)) bad('kiểu câu hỏi lạ')
        question = { kind, stem, ...(flags.includes('prove') && { prove: true }), options: [], raw: proof, at }
        reading.questions.push(question)
        paragraph = null
      } else if (tag === 'G') reading.grammar = { point: parts[0], raw: parts[1], note: parts[2], at }
      return
    }
    if (question && /^[*-] /.test(line)) {
      const [option, why = ''] = line.slice(2).split('::').map((part) => part.trim())
      const [trap, ...note] = cells(why)
      if (line[0] === '*') question.options.push([option, null, why])
      else {
        if (!TRAPS.has(trap)) bad('kiểu bẫy lạ')
        question.options.push([option, trap, note.join(' | ')])
      }
      if (!question.options.at(-1)[2]) bad('thiếu giải thích')
      return
    }
    if (paragraph && line.includes('||')) {
      const [english, vietnamese] = line.split('||').map((part) => part.trim())
      if (!english || !vietnamese) bad('thiếu câu hoặc bản dịch')
      paragraph.lines.push([english, vietnamese])
      return
    }
    bad('không hiểu dòng này')
  })
  return readings
}

const keyCount = [0, 0, 0, 0]
let longest = 0

/** Xếp đáp án, tìm câu dẫn chứng và soát mọi luật của đề. */
function finish(reading) {
  const { id, paragraphs, questions } = reading
  const fail = (at, message) => errors.push(`${at} (${id}) ${message}`)

  function locate(raw, at) {
    const [, no, snippet = raw] = /^p(\d):(.*)$/.exec(raw) ?? []
    const wanted = bare(snippet).trim()
    const hits = paragraphs.flatMap((item, p) => (!no || Number(no) === p + 1 ? item.lines.flatMap(([english], s) => (bare(english).includes(wanted) ? [[p, s]] : [])) : []))
    if (hits.length !== 1) fail(at, `dẫn chứng "${raw}" khớp ${hits.length} câu`)
    return hits[0]
  }

  for (const question of questions) {
    const { raw, at } = question
    delete question.raw
    delete question.at
    if (!raw) fail(at, 'thiếu dẫn chứng')
    question.proof = raw.split(' & ').map((part) => locate(part.trim(), at)).filter(Boolean)
    const right = question.options.find((option) => !option[1])
    if (question.options.length !== 4 || question.options.filter((option) => !option[1]).length !== 1) fail(at, 'phải có bốn đáp án, một đáp án đúng')
    const fixed = question.options.every(([text]) => ORDER_FIXED.test(text))
    if (fixed) question.options.sort((a, b) => a[0].localeCompare(b[0]))
    else {
      const rest = question.options.filter((option) => option !== right).sort(() => random() - 0.5)
      const least = Math.min(...keyCount)
      const spots = [0, 1, 2, 3].filter((spot) => keyCount[spot] <= least + 1)
      rest.splice(spots[Math.floor(random() * spots.length)], 0, right)
      question.options = rest
    }
    question.right = question.options.findIndex((option) => !option[1])
    keyCount[question.right] += 1
    const lengths = question.options.map(([text]) => text.length)
    if (!fixed && lengths.filter((length) => length >= lengths[question.right]).length === 1) longest += 1
    if (question.options[question.right]?.[0].toLowerCase() === reading.title.toLowerCase()) fail(at, 'tên bài trùng đáp án đúng')
    if (['dong-nghia', 'trai-nghia', 'quy-chieu'].includes(question.kind) && !paragraphs.some(({ lines }) => lines.some(([english]) => marks(english).some((mark) => question.stem.toLowerCase().includes(` ${mark.toLowerCase()} `))))) fail(at, 'hỏi một từ không gạch chân')
  }

  // Từ nào gạch chân trong bài cũng phải có câu hỏi, như đề thật.
  paragraphs.forEach(({ lines }, index) => lines.forEach(([english]) => marks(english).forEach((mark) => {
    const asked = questions.some(({ kind, stem }) => (mark.split(' ').length > 6
      ? kind === 'dien-dat-lai' && stem.includes(`paragraph ${index + 1}`)
      : stem.toLowerCase().includes(` ${mark.toLowerCase()} `) && (stem.includes(`paragraph ${index + 1}`) || index === paragraphs.length - 1)))
    if (!asked) fail('gạch chân', `không có câu hỏi cho "${mark}"`)
  })))

  if (reading.grammar) {
    const { point, raw, note, at } = reading.grammar
    reading.grammar = { point, note, proof: locate(raw, at) }
  } else fail('', 'thiếu ngữ pháp')
  if (!reading.hook || !reading.summary || !reading.sources.length || reading.sources.some(([name, url]) => !name || !/^https:\/\//.test(url))) fail('', 'thiếu câu đoán, tóm tắt hoặc nguồn')
  reading.words = countWords(paragraphs.flatMap(({ lines }) => lines.map(([english]) => bare(english))).join(' '))
  return reading
}

/** Từ nên lưu của bài: ưu tiên từ đúng chủ đề của unit, rồi từ bậc B1, B2 hay gặp trong đề. */
function pickWords(reading, { bank, topics, getMountainOf }) {
  const topic = topics[reading.unit - 1]
  const own = SENSES[reading.id] ?? {}
  const found = new Map()
  reading.paragraphs.forEach(({ lines }, p) => lines.forEach(([english], s) => {
    for (const { word } of bank.scan(bare(english))) if (!found.has(word.word) && !(word.word.toLowerCase() in own)) found.set(word.word, { word, p, s })
  }))
  const asked = new Set(reading.questions.flatMap(({ kind, stem }) => (/nghia/.test(kind) ? [stem.toLowerCase()] : [])))
  const score = ({ word }) => {
    const mountain = getMountainOf(word.word.toLowerCase()) ?? 7
    return (word.topic === topic ? 6 : 0) + ([0, -4, 1, 3, 3, 3, 2, 1][mountain]) + (word.word.includes(' ') ? 1 : 0) + ([...asked].some((stem) => stem.includes(` ${word.word.toLowerCase()} `)) ? 5 : 0)
  }
  return [...found.values()].sort((a, b) => score(b) - score(a)).slice(0, WORDS_PER_READING)
    .sort((a, b) => a.p - b.p || a.s - b.s)
    .map(({ word, p, s }) => [word.topic, word.word, word.pos, word.phonetic, word.meaning, p, s])
}

/** Chỉ mang theo nghĩa của những từ thật sự có trong bài. */
function pickSenses(reading, lemmas) {
  const own = { ...SENSES['*'], ...SENSES[reading.id] }
  const senses = {}
  for (const { lines } of reading.paragraphs) {
    for (const [english] of lines) {
      for (const token of bare(english).toLowerCase().match(/\p{L}+(?:[-'’]\p{L}+)*/gu) ?? []) {
        const key = [token, ...lemmas(token).map(({ base }) => base)].find((form) => own[form])
        if (key) senses[key] = own[key]
      }
    }
  }
  const unused = Object.keys(SENSES[reading.id] ?? {}).filter((word) => SENSES[reading.id][word] && !senses[word])
  if (unused.length) console.warn(`${reading.id}: nghĩa không dùng tới: ${unused.join(', ')}`)
  return senses
}

const files = (await readdir(SOURCE)).filter((file) => /^unit-\d+\.txt$/.test(file)).sort()
const readings = (await Promise.all(files.map(async (file) => parse(file, await readFile(`${SOURCE}/${file}`, 'utf8'))))).flat().map(finish)
const ids = readings.map(({ id }) => id)
if (new Set(ids).size !== ids.length) errors.push('có hai bài trùng id')
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}

const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' })
try {
  const { loadBank } = await server.ssrLoadModule('/src/study/bank.js')
  const { getMountainOf } = await server.ssrLoadModule('/src/study/climb.js')
  const { UNITS } = await server.ssrLoadModule('/src/content/reading/units.js')
  const tools = { bank: await loadBank(), topics: UNITS.map(({ topic }) => topic), getMountainOf }
  const { lemmas } = await server.ssrLoadModule('/src/study/lemma.js')
  for (const reading of readings) {
    reading.vocab = pickWords(reading, tools)
    reading.senses = pickSenses(reading, lemmas)
    // Cụm trong kho trùng mặt chữ nhưng không phải nghĩa của bài (broke into pieces không phải "đột nhập").
    reading.avoid = Object.entries(SENSES[reading.id] ?? {}).filter(([, meaning]) => !meaning).map(([word]) => word)
  }
} finally {
  await server.close()
}

await rm(`${TARGET}/bai`, { recursive: true, force: true })
await mkdir(`${TARGET}/bai`, { recursive: true })
await Promise.all(readings.map((reading) => writeFile(`${TARGET}/bai/${reading.id}.json`, `${JSON.stringify(reading)}\n`)))
const catalog = readings.map(({ id, unit, level, title, summary, hook, words, questions }) => ({ id, unit, level, title, summary, ask: hook.ask, words, questions: questions.length }))
await writeFile(`${TARGET}/catalog.js`, `// Sinh bởi scripts/reading-bank.mjs, đừng sửa tay.\nexport const READINGS = [\n${catalog.map((item) => `  ${JSON.stringify(item)},`).join('\n')}\n]\n`)

const total = readings.reduce((sum, { questions }) => sum + questions.length, 0)
console.log(`${readings.length} bài, ${readings.reduce((sum, { words }) => sum + words, 0)} từ, ${total} câu hỏi. Chữ cái đúng A-D: ${keyCount.join('/')}. Đáp án đúng dài nhất: ${Math.round((longest / total) * 100)}%.`)
if (process.argv.includes('--tu')) for (const { id, vocab } of readings) console.log(`${id}: ${vocab.map(([, word, , , meaning]) => `${word} = ${meaning}`).join(' · ')}`)
