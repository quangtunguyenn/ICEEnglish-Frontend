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
      assert.equal(logic.defaultClosing('2026-12-28'), '2027-01-03T18:00')
    }
  } finally {
    if (before === undefined) delete process.env.TZ
    else process.env.TZ = before
  }
  assert.equal(logic.formatMoment(null), '')
})

test('episodes are ordered live, coming, then past, with the same live rule as the server', () => {
  const rounds = [round(1, '2026-12-07'), round(2, '2026-12-14'), round(3, '2026-12-21'), round(4, '2026-12-28', { published: false }), round(5, '2027-01-04')]
  const today = '2026-12-27'
  assert.deepEqual(logic.orderRounds(rounds, today).map((item) => item.week), [3, 4, 5, 2, 1])
  assert.deepEqual(rounds.map((item) => logic.getRoundState(item, rounds, today)), ['past', 'past', 'live', 'draft', 'waiting'])
  // Chưa có tập nào mở thì tập sắp tới đứng đầu.
  assert.deepEqual(logic.orderRounds(rounds, '2026-12-01').map((item) => item.week), [1, 2, 3, 4, 5])
})

test('a round survives the trip through the form unchanged', () => {
  const saved = round(3, '2026-12-21', {
    topic: 'Mệnh đề', source: 'Đề ACA số 1', closesAt: '2026-12-25T21:30:00', inviteLine: 'Vào nha', sessionAt: '2026-12-26T19:30:00', sessionUrl: 'https://meet.example/x', examId: 'e1',
    videoUrl: null, winner: null, passages: { p: 'Bài (1) ______' },
    questions: [{ type: 'CLOZE_TEST', text: 'Câu <u>a</u>', options: ['1', '2', '3', '4'], answer: 'B', explanation: '**vì**', passage: 'p' }],
  })
  const request = logic.toRequest(logic.toForm(saved), true)
  assert.deepEqual(request.questions, saved.questions)
  assert.deepEqual(request.passages, saved.passages)
  assert.equal(request.closesAt, '2026-12-25T21:30')
  assert.equal(request.sessionAt, '2026-12-26T19:30')
  assert.equal(request.noSession, false)
  assert.equal(request.published, true)
  assert.equal('id' in request.questions[0], false)
  assert.equal(logic.toRequest(logic.toForm(round(1, '2026-12-07')), false).noSession, true)
})

test('every episode picks its own closing time, and a session only when ICE sets one', () => {
  const form = logic.newForm([round(1, '2026-12-23')], '2026-12-27')
  assert.equal(form.week, '2')
  assert.equal(form.opensOn, '2026-12-30')
  assert.equal(form.closesAt, '2027-01-03T18:00')
  assert.equal(logic.toRequest(form, false).sessionAt, null)
  assert.equal(logic.newForm([], '2026-12-29').opensOn, '2026-12-29')
  // Giờ gợi ý thì đi theo ngày mở; giờ ICE tự chọn thì giữ nguyên khoảng cách.
  assert.equal(logic.changeOpensOn(form, '2027-01-05').closesAt, '2027-01-10T18:00')
  const own = logic.changeOpensOn({ ...form, closesAt: '2026-12-31T21:30', sessionAt: '2027-01-02T19:00' }, '2027-01-05')
  assert.deepEqual([own.closesAt, own.sessionAt], ['2027-01-06T21:30', '2027-01-08T19:00'])
})

test('save errors match what the server would refuse', () => {
  assert.deepEqual(logic.getSaveErrors(filledForm()), [])
  assert.deepEqual(logic.getSaveErrors(filledForm({ questions: [] })), [])
  // Một tập có thể chỉ một câu, hoặc cả đề 40 câu.
  assert.deepEqual(logic.getSaveErrors(filledForm({ questions: [question('a')] })), [])
  assert.match(logic.getSaveErrors(filledForm({ questions: Array.from({ length: 41 }, (_, index) => question(`q${index}`)) })).join(), /tối đa 40 câu/)
  assert.match(logic.getSaveErrors(filledForm(), [1]).join(), /Đã có tập 1/)
  assert.match(logic.getSaveErrors(filledForm({ week: '61' })).join(), /0 đến 60/)
  assert.match(logic.getSaveErrors(filledForm({ closesAt: '' })).join(), /Chọn giờ khóa sổ/)
  assert.match(logic.getSaveErrors(filledForm({ closesAt: '2026-12-20T10:00' })).join(), /sau ngày mở bài/)
  assert.match(logic.getSaveErrors(filledForm({ closesAt: '2027-06-20T10:00' })).join(), /trong vòng 60 ngày/)
  assert.match(logic.getSaveErrors(filledForm({ noSession: false })).join(), /Chọn giờ buổi chữa chung/)
  assert.match(logic.getSaveErrors(filledForm({ sessionUrl: 'http://a.b' })).join(), /https/)
  assert.deepEqual(logic.getQuestionIssues(question('x', { options: ['One', 'one ', 'b', 'c'], answer: '', passage: 'p' })), ['có lựa chọn trùng nhau', 'chưa chọn đáp án', 'bài đọc đang trống'])
})

test('nothing goes live before every line of the checklist is done', () => {
  const failing = (form, options) => logic.getChecklist(form, { reviewed: true, ...options }).filter((item) => !item.ok).map((item) => item.id)
  assert.deepEqual(failing(filledForm({ mainButton: 'EXAM', examId: 'e1' }), { publishedExamIds: ['e1'] }), [])
  assert.deepEqual(failing(filledForm({ mainButton: 'EXAM', examId: 'e1' }), { publishedExamIds: ['e2'] }), ['exam'])
  assert.deepEqual(failing(filledForm({ mainButton: 'EXAM' }), {}), ['exam'])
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

test('questions copied from an exam keep their markup and get the numbers of the episode', () => {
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
  assert.throws(() => logic.parseRoundsFile('{"week":1}'), /danh sách các tập/)
  assert.throws(() => logic.parseRoundsFile('[{"week":"1"}]'), /chưa có số tập/)
  assert.throws(() => logic.parseRoundsFile('[{"week":1},{"week":1}]'), /hai lần/)
})

const seat = { id: 'abc', name: 'Nguyễn Văn Bình', phone: '0901234567', sessionAt: '2027-01-03T20:00:00', createdAt: '2026-12-30T10:00:00', attended: false }

test('messages are filled in with the ticket and the real session', () => {
  const week = round(4, '2026-12-28', { examId: 'e1', closesAt: '2027-01-02T21:00:00' })
  assert.equal(logic.buildMessage(1, seat, week),
    'Chào Bình, thầy bên ICE nè. Em có một chỗ rồi. Đề làm được từ bây giờ tới 21:00 thứ Bảy 2/1, đường vào đây: https://iceenglish.vn/ve#abc. 20:00 Chủ nhật 3/1 thầy chữa chung những câu nhiều bạn sai. Có gì cứ nhắn thầy.')
  assert.match(logic.buildMessage(1, { ...seat, sessionAt: '2027-01-02T19:30:00' }, week), /19:30 thứ Bảy 2\/1 thầy chữa chung/)
  // Giữ chỗ sau khi khóa sổ thì không hứa hạn đã qua.
  const late = logic.buildMessage(1, { ...seat, createdAt: '2027-01-03T21:00:00', sessionAt: '2027-01-10T20:00:00' }, week)
  assert.doesNotMatch(late, /21:00/)
  assert.match(late, /20:00 Chủ nhật 10\/1/)
  assert.doesNotMatch(logic.buildMessage(1, { ...seat, sessionAt: null }, round(4, '2026-12-28')), /Đề làm được|thầy chữa/)
  assert.equal(logic.buildMessage(2, seat, week), 'Bình ơi, em làm đề chưa? Còn tới 21:00 thứ Bảy 2/1. Làm xong thì 20:00 Chủ nhật 3/1 em vào buổi chữa chung nha.')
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
  const big = logic.readSchools({ schools: [{ school: 'Dĩ An', count: 40 }, { school: 'Bến Cát', count: 34 }, { school: 'Nguyễn Trãi', count: 30 }], resting: 'Dĩ An' })
  assert.equal(big.restingCount, 40)
  assert.equal(logic.suggestLine(big), 'Bến Cát dẫn đầu với 34 bạn, hơn Nguyễn Trãi 4 bạn. Trường nào đuổi kịp?')
  assert.equal(logic.suggestLine(logic.readSchools({ schools: [] })), '')
  const won = logic.readSchools({ schools: [{ school: 'Dĩ An', count: 40 }, { school: 'Bến Cát', count: 4 }], winner: 'Dĩ An' })
  assert.equal(logic.suggestLine(won), 'Dĩ An đông bạn làm bài nhất tập trước, 40 bạn. Tập này Dĩ An lên sóng!')
  assert.match(logic.summarizeSchools(round(3, '2026-12-21'), won, now), /Trường được vinh danh: Dĩ An/)
  assert.match(logic.suggestLine(small, '2026-12-25T21:30:00'), /vượt lên trước 21:30 thứ Sáu 25\/12\?/)
})

const partFile = {
  part_name: 'Part 2', part_type: 'CLOZE_TEST', passage_text: '***Mark the letter A, B, C or D to fit each of the numbered blanks from 7 to 8.***\n\nA (7) ______ way to (8) ______ it.',
  questions: [7, 8].map((number) => ({ order_index: number, content: `Question ${number}.`, opt_a: 'a', opt_b: 'b', opt_c: 'c', opt_d: 'd', correct_opt: 'b', explanation: `Chỗ (${number})` })),
}
const arrangement = {
  part_name: 'Part 3', part_type: 'ARRANGEMENT', passage_text: '***Mark the letter A, B, C or D on your answer sheet to indicate the best arrangement of utterances or sentences in each question.***',
  questions: [{ order_index: 13, content: 'a. One "quoted" line\nb. Two', opt_a: 'a – b', opt_b: 'b – a', opt_c: 'x', opt_d: 'y', correct_opt: 'A', explanation: 'Vì a trước' }],
}

test('questions pasted from an exam file are read whole, or as a piece cut anywhere', () => {
  const text = JSON.stringify({ title: 'Đề', parts: [partFile, arrangement] }, null, 2)
  assert.deepEqual(logic.parseQuestions(text).map((item) => [item.number, item.answer]), [[7, 'B'], [8, 'B'], [13, 'A']])
  // Người dùng bôi đen từ giữa phần này tới đầu phần kế.
  const fromName = text.slice(text.indexOf('"part_name"'))
  assert.equal(logic.parseQuestions(fromName).length, 3)
  assert.equal(logic.parseQuestions(`${fromName.slice(0, fromName.lastIndexOf(']'))},\n {`).length, 3)
  const fromQuestion = text.slice(text.indexOf('{', text.indexOf('"questions"')))
  assert.equal(logic.parseQuestions(fromQuestion).length, 3)
  assert.equal(logic.parseQuestions(fromQuestion.slice(1)).length, 3)
  // Đứt ngay giữa chữ của câu cuối thì vẫn lấy được các câu trước.
  assert.equal(logic.parseQuestions(text.slice(0, text.indexOf('quoted'))).length, 2)
  assert.equal(logic.parseQuestions(JSON.stringify([{ week: 1, passages: { p: 'Bài' }, questions: [{ type: 'READING_8', text: 'Câu', options: ['1', '2', '3', '4'], answer: 'C', explanation: 'x', passage: 'p' }] }]))[0].passageText, 'Bài')
  assert.throws(() => logic.parseQuestions('xin chào'), /Chưa đọc được/)
  assert.throws(() => logic.parseQuestions('[]'), /Không thấy câu hỏi/)
})

test('pasted questions join the episode with their own numbers, and a bare instruction is no reading passage', () => {
  const form = logic.addExamQuestions(filledForm({ questions: [question('a')] }), logic.parseQuestions(JSON.stringify([partFile, arrangement])))
  assert.equal(form.questions.length, 4)
  const passage = form.passages[form.questions[1].passage]
  assert.match(passage, /blanks from 2 to 3/)
  assert.match(passage, /A \(2\) ______ way to \(3\) ______ it/)
  assert.equal(form.questions[2].text, 'Choose the best option for blank (3).')
  assert.equal(form.questions[3].passage, '')
  assert.match(form.questions[3].text, /^Choose the best arrangement to make a cohesive and coherent text\.\n\na\. One/)
  assert.deepEqual(logic.getSaveErrors(form), [])
})

const row = { week: 3, opensOn: '2026-12-21', views: 60000, visits: 600, started: 300, scored: 150, seats: 30, attended: 10, students: 1 }

test('the report stops at the first failing step and never concludes from a small sample', () => {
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
  assert.equal(logic.isRoundFinished([row], 0, '2026-12-27'), false)
  assert.equal(logic.isRoundFinished([row], 0, '2026-12-28'), true)
  assert.equal(logic.isRoundFinished([row, row], 1, '2026-12-22'), true)
})
