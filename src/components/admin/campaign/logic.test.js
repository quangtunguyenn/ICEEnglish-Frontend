import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

let server
let logic

before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  logic = await server.ssrLoadModule('/src/components/admin/campaign/logic.js')
})

after(async () => {
  await server?.close()
})

const round = (week, opensOn, extra = {}) => ({
  week, opensOn, title: `Tập ${week}`, minutes: 5, questions: [], passages: {}, mainButton: 'EXAM', published: true,
  sessionAt: null, ...extra,
})
const question = (id, extra = {}) => ({ id, type: 'GRAMMAR', text: `Đề ${id}`, options: ['one', 'two', 'three', 'four'], answer: 'A', explanation: 'Vì vậy', passage: '', ...extra })
const filledForm = (extra = {}) => ({
  ...logic.newForm([], '2026-12-27'), title: 'Tập 1', source: 'Đề mẫu', questions: ['a', 'b', 'c', 'd', 'e'].map((id) => question(id)), ...extra,
})

test('Vietnam wall time never depends on the zone of the computer', () => {
  assert.equal(logic.vietnamNow(Date.UTC(2026, 11, 27, 18, 30)), '2026-12-28T01:30')
  const before = process.env.TZ
  try {
    for (const zone of ['America/Los_Angeles', 'Asia/Tokyo']) {
      process.env.TZ = zone
      assert.equal(logic.formatMoment('2027-01-03T20:00:00.123456'), '20:00 Chủ nhật 3/1')
      assert.equal(logic.defaultSession('2026-12-28'), '2027-01-03T20:00')
    }
  } finally {
    if (before === undefined) delete process.env.TZ
    else process.env.TZ = before
  }
  assert.equal(logic.mondayFrom('2026-12-28'), '2026-12-28')
  assert.equal(logic.mondayFrom('2026-12-29'), '2027-01-04')
  assert.equal(logic.mondayFrom('2026-12-27'), '2026-12-28')
  assert.equal(logic.formatMoment(null), '')
})

test('weeks are ordered live, coming, then past, with the same live rule as the server', () => {
  const rounds = [round(1, '2026-12-07'), round(2, '2026-12-14'), round(3, '2026-12-21'), round(4, '2026-12-28', { published: false }), round(5, '2027-01-04')]
  const today = '2026-12-27'
  assert.deepEqual(logic.orderRounds(rounds, today).map((item) => item.week), [3, 4, 5, 2, 1])
  assert.deepEqual(rounds.map((item) => logic.getRoundState(item, rounds, today)), ['past', 'past', 'live', 'draft', 'waiting'])
  // Chưa có tuần nào mở thì tuần sắp tới đứng đầu.
  assert.deepEqual(logic.orderRounds(rounds, '2026-12-01').map((item) => item.week), [1, 2, 3, 4, 5])
  assert.equal(logic.getRestingSchool(rounds[2], [round(2, '2026-12-14', { winner: 'Dĩ An' })]), 'Dĩ An')
})

test('a round survives the trip through the form unchanged', () => {
  const saved = round(3, '2026-12-21', {
    topic: 'Mệnh đề', source: 'Đề ACA số 1', inviteLine: 'Vào nha', sessionAt: '2026-12-26T19:30:00', sessionUrl: 'https://meet.example/x', examId: 'e1',
    videoUrl: null, winner: null, passages: { p: 'Bài (1) ______' },
    questions: [{ type: 'CLOZE_TEST', text: 'Câu <u>a</u>', options: ['1', '2', '3', '4'], answer: 'B', explanation: '**vì**', passage: 'p' }],
  })
  const request = logic.toRequest(logic.toForm(saved), true)
  assert.deepEqual(request.questions, saved.questions)
  assert.deepEqual(request.passages, saved.passages)
  assert.equal(request.sessionAt, '2026-12-26T19:30')
  assert.equal(request.noSession, false)
  assert.equal(request.published, true)
  assert.equal('id' in request.questions[0], false)
  assert.equal(logic.toRequest(logic.toForm(round(1, '2026-12-07')), false).noSession, true)
})

test('the session follows the opening day until someone sets another time', () => {
  const form = logic.newForm([round(1, '2026-12-21')], '2026-12-27')
  assert.equal(form.week, '2')
  assert.equal(form.opensOn, '2026-12-28')
  assert.equal(form.sessionAt, '2027-01-03T20:00')
  assert.equal(logic.changeOpensOn(form, '2027-01-04').sessionAt, '2027-01-10T20:00')
  assert.equal(logic.changeOpensOn({ ...form, sessionAt: '2027-01-02T19:00' }, '2027-01-04').sessionAt, '2027-01-02T19:00')
})

test('save errors match what the server would refuse', () => {
  assert.deepEqual(logic.getSaveErrors(filledForm()), [])
  assert.deepEqual(logic.getSaveErrors(filledForm({ questions: [] })), [])
  // Một tập có thể chỉ một câu, hoặc cả đề 40 câu.
  assert.deepEqual(logic.getSaveErrors(filledForm({ questions: [question('a')] })), [])
  assert.match(logic.getSaveErrors(filledForm({ questions: Array.from({ length: 41 }, (_, index) => question(`q${index}`)) })).join(), /tối đa 40 câu/)
  assert.match(logic.getSaveErrors(filledForm(), [1]).join(), /Đã có tuần 1/)
  assert.match(logic.getSaveErrors(filledForm({ week: '61' })).join(), /0 đến 60/)
  assert.match(logic.getSaveErrors(filledForm({ sessionUrl: 'http://a.b' })).join(), /https/)
  assert.deepEqual(logic.getQuestionIssues(question('x', { options: ['One', 'one ', 'b', 'c'], answer: '', passage: 'p' })), ['có lựa chọn trùng nhau', 'chưa chọn đáp án', 'bài đọc đang trống'])
})

test('nothing goes live before every line of the checklist is done', () => {
  const failing = (form, options) => logic.getChecklist(form, { reviewed: true, ...options }).filter((item) => !item.ok).map((item) => item.id)
  assert.deepEqual(failing(filledForm({ examId: 'e1' }), { publishedExamIds: ['e1'] }), [])
  assert.deepEqual(failing(filledForm({ examId: 'e1' }), { publishedExamIds: ['e2'] }), ['exam'])
  assert.deepEqual(failing(filledForm(), {}), ['exam'])
  assert.deepEqual(failing(filledForm({ mainButton: 'CLASS' }), {}), [])
  assert.deepEqual(failing(filledForm({ mainButton: 'CLASS', source: ' ', questions: [], opensOn: '2026-12-29' }), { reviewed: false }), ['reviewed', 'questions', 'source'])
})

const preview = {
  parts: [
    { id: 'P2', orderIndex: 2, partType: 'GRAMMAR', partName: 'Ngữ pháp', passageText: null, questions: [
      { id: 'q9', orderIndex: 9, content: '**Question 9.** She <u>go</u> home.', optA: 'a', optB: 'b', optC: 'c', optD: 'd', correctOpt: 'C', explanation: 'x' },
    ] },
    { id: 'P1', orderIndex: 1, partType: 'CLOZE_TEST', partName: 'Điền từ', passageText: 'A (7) ______ way to {{q:8}} (8) ______ it.', questions: [
      { id: 'q8', orderIndex: 8, content: 'Choose the best option for blank (8).', optA: 'do', optB: 'does', optC: 'did', optD: 'done', correctOpt: 'A', explanation: 'Chỗ (8)' },
      { id: 'q7', orderIndex: 7, content: 'Question 7.', optA: 'good', optB: 'well', optC: 'better', optD: 'best', correctOpt: 'A', explanation: 'Chỗ (7)' },
    ] },
  ],
}

test('questions copied from an exam keep their markup and get the numbers of the week', () => {
  const flat = logic.flattenExam(preview)
  assert.deepEqual(flat.map((item) => item.id), ['q7', 'q8', 'q9'])
  const form = logic.addExamQuestions(filledForm({ questions: [question('a')] }), flat)
  assert.equal(form.questions.length, 4)
  assert.equal(form.passages['part-P1'], 'A (2) ______ way to 8 (3) ______ it.')
  assert.equal(form.questions[1].text, 'Choose the best option for blank (2).')
  assert.equal(form.questions[2].text, 'Choose the best option for blank (3).')
  assert.equal(form.questions[2].explanation, 'Chỗ (3)')
  assert.equal(form.questions[3].text, 'She <u>go</u> home.')
  assert.equal(form.questions[3].type, 'GRAMMAR')
  assert.equal(form.questions[3].passage, '')
  assert.ok(flat.every((item) => logic.isAlreadyAdded(item, form)))
  assert.deepEqual(logic.getOrphanBlanks(form, 'part-P1'), [])
})

test('moving and deleting questions carries the blanks of the passage along', () => {
  const start = logic.addExamQuestions(filledForm({ questions: [question('a')] }), logic.flattenExam(preview).slice(0, 2))
  const moved = logic.moveQuestion(start, 0, 2)
  assert.match(moved.passages['part-P1'], /A \(1\) ______ way .* \(2\) ______/)
  assert.equal(moved.questions[1].text, 'Choose the best option for blank (2).')
  assert.equal(logic.moveQuestion(moved, 2, 0).passages['part-P1'], start.passages['part-P1'])
  const removed = logic.removeQuestion(start, 1)
  assert.match(removed.passages['part-P1'], /^A good way .* \(2\) ______ it/)
  assert.equal(logic.moveQuestion(start, 0, -1), start)
})

test('a list written as (1) in a reading passage is not mistaken for a blank', () => {
  const form = filledForm({ passages: { p: 'Two reasons: (1) cost, (2) time.' }, questions: [question('a', { type: 'READING_8', passage: 'p' }), question('b')] })
  assert.equal(logic.moveQuestion(form, 0, 1).passages.p, 'Two reasons: (1) cost, (2) time.')
})

test('the schedule file is checked before it is sent', () => {
  assert.equal(logic.parseRoundsFile('\uFEFF[{"week":1},{"week":2}]').length, 2)
  assert.throws(() => logic.parseRoundsFile('{'), /không phải tệp lịch/)
  assert.throws(() => logic.parseRoundsFile('{"week":1}'), /danh sách các tuần/)
  assert.throws(() => logic.parseRoundsFile('[{"week":"1"}]'), /chưa có số tuần/)
  assert.throws(() => logic.parseRoundsFile('[{"week":1},{"week":1}]'), /hai lần/)
})

const seat = { id: 'abc', name: 'Nguyễn Văn Bình', phone: '0901234567', sessionAt: '2027-01-03T20:00:00', createdAt: '2026-12-30T10:00:00', attended: false }

test('messages are filled in with the ticket and the real session', () => {
  const week = round(4, '2026-12-28', { examId: 'e1' })
  assert.equal(logic.buildMessage(1, seat, week),
    'Chào Bình, thầy bên ICE nè. Em có một chỗ rồi. Đề làm được từ bây giờ tới 18:00 Chủ nhật, đường vào đây: https://iceenglish.vn/ve#abc. 20:00 Chủ nhật thầy chữa đúng mấy câu em sai. Có gì cứ nhắn thầy.')
  assert.match(logic.buildMessage(1, { ...seat, sessionAt: '2027-01-02T19:30:00' }, week), /19:30 thứ Bảy ngày 2\/1 thầy chữa/)
  // Giữ chỗ sau khi khóa sổ thì buổi chữa là tuần sau, không hứa hạn đã qua.
  const late = logic.buildMessage(1, { ...seat, createdAt: '2027-01-03T21:00:00', sessionAt: '2027-01-10T20:00:00' }, week)
  assert.doesNotMatch(late, /18:00/)
  assert.match(late, /20:00 Chủ nhật ngày 10\/1/)
  assert.doesNotMatch(logic.buildMessage(1, { ...seat, sessionAt: null }, round(4, '2026-12-28')), /Đề làm được|thầy chữa/)
  assert.equal(logic.buildMessage(2, seat, week), 'Bình ơi, em làm đề chưa? Còn tới 18:00 mai. Làm xong thì tối mai thầy chữa trúng bài của em luôn.')
  assert.equal(logic.buildMessage(3, seat, week), 'Một tiếng nữa thầy vào lớp. Đường vào: https://iceenglish.vn/ve#abc. Em để sẵn bài và cây bút nha.')
  const parents = logic.buildMessage(6, seat, week)
  assert.match(parents, /\[tên thầy cô\][\s\S]*Nguyễn Văn Bình vừa làm[\s\S]*\[link\][\s\S]*699\.000đ tới ngày thi/)
  for (const { number } of logic.TEMPLATES) assert.doesNotMatch(logic.buildMessage(number, seat, week), /undefined|null|—/)
  assert.equal(logic.callName('Trần Minh Anh'), 'Minh Anh')
  assert.equal(logic.zaloLink('+84 901 234 567'), 'https://zalo.me/0901234567')
})

test('the suggested message depends on the session, and sent marks keep only ids and numbers', () => {
  assert.equal(logic.suggestTemplate(seat, [], '2026-12-30T10:05'), 1)
  assert.equal(logic.suggestTemplate(seat, [1], '2027-01-02T20:00'), 2)
  assert.equal(logic.suggestTemplate(seat, [1, 2], '2027-01-03T19:00'), 3)
  assert.equal(logic.suggestTemplate(seat, [1], '2027-01-04T09:00'), 5)
  assert.equal(logic.suggestTemplate({ ...seat, attended: true }, [1, 4], '2027-01-07T09:00'), 7)
  const sent = logic.toggleSent(logic.toggleSent({}, 'abc', 2, true), 'abc', 1, true)
  assert.deepEqual(sent, { abc: [1, 2] })
  assert.deepEqual(logic.pruneSent({ ...sent, gone: [1] }, [seat]), { abc: [1, 2] })
  assert.deepEqual(logic.toggleSent(sent, 'abc', 1, false), { abc: [2] })
})

const stats = {
  week: 3, schools: [{ school: 'Dĩ An', count: 12 }], otherSchools: [], takesExam: { YES: 9 },
  questions: [
    { number: 1, answer: 'A', picks: [15, 3, 1, 1, 0], wrong: 5, total: 20 },
    { number: 2, answer: 'B', picks: [10, 6, 2, 0, 2], wrong: 12, total: 18 },
    { number: 3, answer: 'C', picks: [1, 0, 0, 0, 19], wrong: 1, total: 1 },
  ],
  classes: [
    { code: 'a', name: '12A1', school: 'Dĩ An', count: 25, reachedAt: '2026-12-24T10:00:00' },
    { code: 'b', name: '12A2', school: 'Dĩ An', count: 20, reachedAt: '2026-12-23T10:00:00' },
    { code: 'c', name: '12A3', school: 'Dĩ An', count: 22, reachedAt: '2026-12-25T10:00:00' },
    { code: 'd', name: '12A4', school: 'Dĩ An', count: 21, reachedAt: '2026-12-26T10:00:00' },
    { code: 'e', name: '12A5', school: 'Dĩ An', count: 14, reachedAt: null },
  ],
  teacherQuestions: [{ school: 'Dĩ An', question: 'Sao câu 2 chọn B?', createdAt: '2026-12-24T10:00:00' }], examQuestions: [],
}

test('the teacher sees the most missed questions first, and thin samples last', () => {
  assert.equal(logic.countEntries(stats), 20)
  assert.deepEqual(logic.rankQuestions(stats.questions).map((item) => item.number), [2, 1, 3])
  const text = logic.summarizeStats(round(3, '2026-12-21', { questions: [question('a'), question('b', { text: 'Pick <u>this</u>' })] }), stats, null)
  assert.match(text, /1\. Câu 2: 12\/18 bạn sai \(66,6%\), đáp án B\. Chọn: A 10, B 6, C 2, D 0, bỏ trống 2\.\n {3}Pick this/)
  assert.match(text, /Sao câu 2 chọn B\?/)
  assert.doesNotMatch(text, /ĐỀ THI TRỌN|undefined/)
})

test('the school board gives the next video a rank, a share and a line to read', () => {
  const now = '2026-12-24T21:05'
  const small = logic.readSchools({ schools: [{ school: 'Bến Cát', count: 6 }, { school: 'Dĩ An', count: 6 }, { school: 'Nguyễn Trãi', count: 3 }, { school: 'Trường khác', count: 5 }], otherSchools: [{ school: 'Trường Lạ', count: 2 }] })
  assert.deepEqual(small.ranked.map((item) => [item.school, item.rank]), [['Bến Cát', 1], ['Dĩ An', 1], ['Nguyễn Trãi', 3]])
  assert.equal(small.total, 20)
  assert.equal(small.canSayNumbers, false)
  assert.match(logic.suggestLine(small), /Bến Cát và Dĩ An đang bằng nhau/)
  const text = logic.summarizeSchools(round(3, '2026-12-21'), small, now)
  assert.match(text, /21:05 thứ Năm 24\/12: 20 bạn/)
  assert.match(text, /3\. Nguyễn Trãi: 3 bạn \(15%\)/)
  assert.match(text, /Trường khác: 5 bạn, các bạn tự gõ: Trường Lạ 2/)
  const big = logic.readSchools({ schools: [{ school: 'Dĩ An', count: 40 }, { school: 'Bến Cát', count: 34 }, { school: 'Nguyễn Trãi', count: 30 }] }, 'Dĩ An')
  assert.equal(big.restingCount, 40)
  assert.equal(logic.suggestLine(big), 'Bến Cát dẫn đầu với 34 bạn, hơn Nguyễn Trãi 4 bạn. Trường nào đuổi kịp?')
  assert.equal(logic.suggestLine(logic.readSchools({ schools: [] })), '')
})

test('an extra episode in the middle of the week shares the same Sunday', () => {
  assert.equal(logic.closingDay('2026-12-28'), '2027-01-03')
  assert.equal(logic.closingDay('2026-12-30'), '2027-01-03')
  const extra = logic.changeOpensOn({ opensOn: '2026-12-28', sessionAt: '', noSession: false }, '2026-12-30')
  assert.equal(extra.noSession, true)
  assert.equal(logic.changeOpensOn(extra, '2027-01-04').noSession, false)
})

test('only the first three classes to reach twenty get the private session', () => {
  const ranked = logic.rankClasses(stats.classes)
  assert.deepEqual(ranked.map((item) => [item.name, item.prize]), [['12A2', true], ['12A1', true], ['12A3', true], ['12A4', false], ['12A5', false]])
  assert.match(logic.describeClass(ranked[3]), /thứ 4/)
  assert.equal(logic.describeClass(ranked[4]), 'Còn thiếu 6 bạn')
})

const row = { week: 3, opensOn: '2026-12-21', views: 60000, visits: 600, started: 300, scored: 150, seats: 30, attended: 10, students: 1 }

test('the Monday table stops at the first failing step and never concludes from a small sample', () => {
  const statuses = (value, finished) => logic.readReport({ ...row, ...value }, finished).steps.map((step) => step.status)
  assert.deepEqual(statuses({}), ['ok', 'ok', 'ok', 'ok', 'few', 'few'])
  assert.match(logic.readReport(row).verdict, /^Chưa đủ mẫu để kết luận ở bước giữ chỗ → dự, dự → vào lớp\. Các bước còn lại đều đạt\.$/)
  // Đúng ngưỡng là đạt.
  assert.deepEqual(statuses({ visits: 60, started: 0 }), ['ok', 'few', 'few', 'ok', 'few', 'few'])
  assert.deepEqual(statuses({ started: 239 }), ['ok', 'fail', 'later', 'later', 'later', 'later'])
  assert.match(logic.readReport({ ...row, started: 239 }).verdict, /^Sửa bước vào web → câu 1: đạt 39,8%, cần 40%\./)
  assert.deepEqual(statuses({ views: null }).slice(0, 2), ['missing', 'ok'])
  assert.match(logic.readReport({ ...row, views: null }).verdict, /^Chưa nhập lượt xem\./)
  assert.deepEqual(new Set(statuses({}, false)), new Set(['running']))
  assert.equal(logic.isWeekFinished([row], 0, '2026-12-27'), false)
  assert.equal(logic.isWeekFinished([row], 0, '2026-12-28'), true)
  assert.equal(logic.isWeekFinished([row, row], 1, '2026-12-22'), true)
})
