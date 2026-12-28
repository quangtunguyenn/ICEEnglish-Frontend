import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
const load = async (path) => server.ssrLoadModule(`/src/components/admin/${path}`)
const render = (component, props) => renderToStaticMarkup(createElement(component, props))
const nothing = () => {}

before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
})

after(async () => {
  await server?.close()
})

const question = { type: 'GRAMMAR', text: 'Pick <u>one</u> <img src=x onerror=alert(1)>', options: ['a', 'b', 'c', 'd'], answer: 'B', explanation: 'Vì **b**', passage: null }
const round = {
  week: 3, opensOn: '2026-12-21', closesAt: '2026-12-27T18:00:00', title: 'Giả sử <b>mai</b> thi', topic: null, source: 'Đề mẫu', minutes: 5,
  questions: Array.from({ length: 5 }, () => question), passages: {}, inviteLine: null, mainButton: 'EXAM', sessionAt: '2026-12-27T20:00:00', sessionUrl: null,
  examId: null, videoUrl: null, published: true, winner: null,
}
const seat = {
  id: 'abc', week: 3, name: 'Lê <b>An</b>', phone: '0901234567', school: 'Dĩ An', source: 'tiktok', scoreNote: '7,5', sessionAt: '2026-12-27T20:00:00',
  attended: false, examStarted: true, examCorrect: 28, examTotal: 40, createdAt: '2026-12-24T10:00:00',
}

test('the section opens on its four tabs', async () => {
  const { CampaignAdminSection } = await load('CampaignAdminSection.jsx')
  const html = render(CampaignAdminSection, {})
  for (const label of ['Các tập', 'Bài làm và xếp hạng', 'Giữ chỗ', 'Số liệu']) assert.ok(html.includes(`>${label}</button>`), label)
  assert.match(html, /Đang tải/)
})

test('the list and the editor render, with typed text escaped', async () => {
  const { RoundsTab } = await load('campaign/RoundsTab.jsx')
  const { RoundEditor } = await load('campaign/RoundEditor.jsx')
  const list = render(RoundsTab, { rounds: [round], today: '2026-12-27', onChange: nothing, onReload: nothing, onDirtyChange: nothing, guard: nothing })
  assert.match(list, /Giả sử &lt;b&gt;mai&lt;\/b&gt; thi/)
  assert.match(list, /Đang mở[\s\S]*Mở 21\/12\/2026[\s\S]*5 câu/)
  const editor = render(RoundEditor, { round, rounds: [round], today: '2026-12-27', onSaved: nothing, onDeleted: nothing, onClose: nothing, onDirtyChange: nothing })
  assert.match(editor, /Câu 1 luôn là câu trong video/)
  assert.match(editor, /Giờ khóa sổ[\s\S]*value="2026-12-27T18:00"/)
  assert.match(editor, /Hai thầy cô đã soát từng đáp án/)
  assert.match(editor, /Đang kiểm tra đã có ai làm bài chưa/)
  assert.doesNotMatch(editor, /undefined|NaN|<img/)
})

test('the preview, the seat and the message render', async () => {
  const { RoundPreview } = await load('campaign/RoundPreview.jsx')
  const { toForm } = await load('campaign/logic.js')
  const { MessageDialog, Seat } = await load('campaign/SeatsTab.jsx')
  const preview = render(RoundPreview, { form: toForm(round), onClose: nothing })
  assert.match(preview, /Pick <u>one<\/u> &lt;img/)
  assert.doesNotMatch(preview, /<img/)
  const item = render(Seat, { seat, sent: [1, 2], busy: false, onAttend: nothing, onDelete: nothing, onMessage: nothing })
  assert.match(item, /Lê &lt;b&gt;An&lt;\/b&gt;/)
  assert.match(item, /đúng 28\/40 câu/)
  assert.match(item, /Đã nhắn mẫu 1, 2/)
  const dialog = render(MessageDialog, { seat, round, sent: [], onSent: nothing, onClose: nothing })
  assert.match(dialog, /href="https:\/\/zalo\.me\/0901234567"/)
})

test('the results and the report render in words, not only colours', async () => {
  const { Stats } = await load('campaign/StatsTab.jsx')
  const { ReportTable } = await load('campaign/ReportTab.jsx')
  const stats = {
    week: 3, schools: [{ school: 'Dĩ An', count: 6 }], otherSchools: [{ school: '<b>Lạ', count: 1 }], takesExam: { YES: 5, NO: 1 },
    questions: round.questions.map((_, index) => ({ number: index + 1, answer: 'B', picks: [4, 2, 0, 0, 0], wrong: 4, total: 6 })),
    resting: null, winner: 'Dĩ An',
    teacherQuestions: [{ school: 'Dĩ An', question: '<i>Câu 2</i>', createdAt: '2026-12-24T10:00:00' }], examQuestions: [],
  }
  const html = render(Stats, { round, stats, examQuestions: null })
  assert.match(html, /66,6% sai/)
  assert.match(html, /Dĩ An[\s\S]*6 bạn/)
  assert.match(html, /&lt;b&gt;Lạ \(1\)/)
  assert.match(html, /chưa tới 30 bạn/)
  assert.match(html, /Trường được vinh danh: Dĩ An\. Tập kế tiếp Dĩ An lên sóng/)
  assert.match(html, /Đã khóa sổ 18:00 Chủ nhật 27\/12/)
  assert.match(html, /&lt;i&gt;Câu 2/)
  assert.doesNotMatch(html, /undefined|NaN|<img/)
  const rows = [
    { week: 4, opensOn: '2026-12-28', title: 'b', views: null, visits: 10, started: 1, scored: 0, seats: 0, attended: 0, students: 0, note: null },
    { week: 3, opensOn: '2026-12-21', title: 'a', views: 60000, visits: 600, started: 100, scored: 50, seats: 9, attended: 4, students: 1, note: 'Sửa câu 1' },
  ]
  const table = render(ReportTable, { rows, today: '2026-12-29', onSaved: nothing, onDirtyChange: nothing })
  assert.match(table, /Đọc tập 3[\s\S]*Sửa bước vào web → câu 1: đạt 16,6%, cần 40%/)
  assert.match(table, /hụt/)
  assert.match(table, /chưa xét/)
  assert.match(table, /Đang chạy/)
  assert.doesNotMatch(table, /undefined|NaN/)
})
