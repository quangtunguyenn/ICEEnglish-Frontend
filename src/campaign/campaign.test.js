import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

let server, score, slip, source, time, board
before(async () => {
  globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} }
  server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } })
  ;[score, slip, source, time, board] = await Promise.all(['/src/campaign/score.js', '/src/campaign/slip.js', '/src/services/source.js', '/src/campaign/time.js', '/src/campaign/board.js'].map((path) => server.ssrLoadModule(path)))
})
after(() => server.close())

const question = (answer = 'A', extra = {}) => ({ text: 'She ____ home.', options: ['go', 'goes', 'going', 'gone'], answer, ...extra })

test('công thức và khoảng dao động khớp với kế hoạch', () => {
  assert.deepEqual(score.estimateScore(6, 10), { exact: false, score: 5.5, low: 4, high: 7 })
  assert.equal(score.estimateScore(20, 30).score, 6.5)
  assert.deepEqual([score.estimateScore(10, 20).low, score.estimateScore(10, 20).high], [4, 6.5])
  assert.deepEqual([score.estimateScore(20, 30).low, score.estimateScore(20, 30).high], [5.5, 7.5])
  assert.equal(score.estimateScore(0, 5).score, 3.5)
  assert.equal(score.estimateScore(5, 5).atLeast, true)
  assert.deepEqual(score.estimateScore(31, 40), { exact: true, score: 7.75, low: null, high: null })
  assert.equal(score.formatScore(7.75), '7,75')
})

test('điểm luôn nằm trong thang 0 tới 10 và đúng nhiều hơn không bao giờ thấp điểm hơn', () => {
  for (let answered = 5; answered <= 40; answered += 1) {
    let previous = -1
    for (let correct = 0; correct <= answered; correct += 1) {
      const result = score.estimateScore(correct, answered)
      assert.ok(result.score >= previous && result.score <= 10)
      if (!result.exact) assert.ok(result.low >= 0 && result.high <= 10 && result.low <= result.score && result.high >= result.score)
      previous = result.score
    }
  }
})

test('năm kiểu làm bài xét đúng thứ tự', () => {
  const ten = Array.from({ length: 10 }, () => question())
  const answers = (right, total = 10) => Array.from({ length: total }, (_, index) => (index < right ? 'A' : 'B'))
  const style = (extra) => score.getStyle({ questions: ten, minutes: 10, seconds: 400, answers: answers(6), ...extra })
  assert.equal(style({ answers: answers(8), seconds: 60 }), 'binh')
  assert.equal(style({ seconds: 200 }), 'huy')
  assert.equal(style({ seconds: 560 }), 'mai')
  assert.equal(style({}), 'vy')
  const reading = ten.map((item, index) => (index >= 6 ? question('A', { type: 'READING_10' }) : item))
  assert.equal(style({ questions: reading }), 'tri')
})

test('đề dài hiện điểm tạm mỗi 10 câu và không lộ đáp án', () => {
  const long = Array.from({ length: 30 }, () => question())
  const answers = (right, wrong = 0) => long.map((_, index) => (index < right ? 'A' : index < right + wrong ? 'B' : null))
  assert.equal(score.getMark(long, answers(9)), null)
  const first = score.getMark(long, answers(7, 3))
  assert.deepEqual(first, { answered: 10, correct: 7 })
  assert.equal(score.getMark(long, answers(8, 2), first), first)
  assert.deepEqual(score.getMark(long, answers(15, 5), first), { answered: 20, correct: 15 })
  assert.equal(score.getMark(long, answers(30), first), first)
  assert.equal(score.getMark(long.slice(0, 20), answers(10).slice(0, 20)), null)
})

test('câu bỏ trống không tính là sai', () => {
  assert.deepEqual(score.gradeAnswers([question(), question(), question()], ['A', 'B', null]), { answered: 2, correct: 1, wrong: 1 })
  assert.equal(score.getWeakSkills([question(), question()], ['B', null])[0].total, 1)
  assert.equal(score.getExtraNeeded(5.5, 7), 6)
  assert.equal(score.getExtraNeeded(8, 7), 0)
})

test('bài mấy câu cũng làm được, dưới 5 câu thì làm hết', () => {
  assert.deepEqual([1, 3, 5, 10, 40].map(score.getNeeded), [1, 3, 5, 5, 5])
  assert.equal(score.hasPassages({ passages: {} }), false)
  assert.equal(score.hasPassages({ passages: { p1: 'x' } }), true)
})

test('bảng trường xếp theo số bạn, bằng nhau thì cùng hạng', () => {
  const data = { ...board.EMPTY_BOARD, schools: [{ school: 'Dĩ An', count: 5 }, { school: 'Bến Cát', count: 3 }, { school: 'Nguyễn Trãi', count: 3 }, { school: 'An Mỹ', count: 1 }] }
  assert.deepEqual(board.rankSchools(data).map((item) => item.rank), [1, 2, 2, 4])
  assert.deepEqual(board.getStanding(data, 'An Mỹ'), { school: 'An Mỹ', count: 1, rank: 4, tied: false, gap: 2, next: 'Nguyễn Trãi' })
  assert.equal(board.getStanding(data, 'Dĩ An').gap, 0)
  assert.equal(board.getStanding(data, 'Bến Cát').tied, true)
  assert.equal(board.getStanding(data, 'Trường khác'), null)
  assert.deepEqual(board.searchSchools(['Bến Cát', 'Dĩ An', 'Đức Trí'], 'thpt duc'), ['Đức Trí'])
  assert.equal(board.searchSchools(['Bến Cát', 'Dĩ An'], '').length, 2)
})

test('phiếu gửi ba mẹ giữ nguyên nội dung và từ chối đường dẫn hỏng', () => {
  const data = { name: 'Mai Anh', school: 'Dĩ An', source: 'Đề ACA số 1', correct: 6, answered: 10, target: 7, weak: [{ label: 'Giới từ', correct: 1, total: 4 }], at: Date.UTC(2027, 0, 5) }
  assert.deepEqual(slip.decodeSlip(slip.encodeSlip(data)), data)
  assert.equal(slip.decodeSlip('abc'), null)
  assert.equal(slip.decodeSlip(slip.encodeSlip({ ...data, correct: 11 })), null)
  assert.equal(slip.decodeSlip(slip.encodeSlip({ ...data, name: 'x'.repeat(200) })).name.length, 30)
})

test('nhận ra kênh đưa học sinh tới', () => {
  assert.equal(source.detectSource({ search: '?nguon=tiktok' }), 'tiktok')
  assert.equal(source.detectSource({ search: '?utm_source=fb' }), 'facebook')
  assert.equal(source.detectSource({ search: '?nguon=<script>' }), '')
  assert.equal(source.detectSource({ pathname: '/lop/abcd2345', userAgent: 'Zalo iOS' }), 'lop')
  assert.equal(source.detectSource({ userAgent: 'Mozilla Zalo iOS/500' }), 'zalo')
  assert.equal(source.detectSource({ referrer: 'https://l.facebook.com/x' }), 'facebook')
  assert.equal(source.detectSource({ referrer: 'https://notgoogle.example/' }), '')
})

test('giờ học hiện đúng giờ Việt Nam', () => {
  assert.equal(time.formatSession('2027-01-03T20:00:00'), '20:00 Chủ nhật 03/01')
  assert.equal(time.parseLocal('2027-01-03T20:00').ms, Date.parse('2027-01-03T20:00:00+07:00'))
  assert.match(time.getCalendarUrl({ title: 'a', details: 'b', startsAt: '2027-01-03T20:00' }), /20270103T130000Z%2F20270103T140000Z/)
})
