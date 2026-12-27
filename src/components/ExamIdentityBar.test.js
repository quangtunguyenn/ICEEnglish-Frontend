import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
let ExamIdentityBar

before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  ;({ ExamIdentityBar } = await server.ssrLoadModule('/src/components/ExamIdentityBar.jsx'))
})

after(async () => {
  await server?.close()
})

const countLogos = (html) => (html.match(/<img alt=""[^>]*src="\/brand\/mark-white\.svg"/g) || []).length

test('hides the candidate while preserving homework controls and one decorative logo', () => {
  const html = renderToStaticMarkup(createElement(
    ExamIdentityBar,
    {
      showIdentity: false,
      candidateName: 'Học sinh kiểm thử',
      candidateSbd: '12345',
      examStartedAt: '2026-11-15T10:00:00.000Z',
      title: 'Bài tập về nhà',
    },
    createElement('div', null, 'Số câu đã trả lời'),
  ))

  assert.doesNotMatch(html, /Học sinh kiểm thử|SBD:|Môn thi:|Ngày thi:/)
  assert.match(html, /Bài tập về nhà/)
  assert.match(html, /Số câu đã trả lời/)
  assert.equal(countLogos(html), 1)
})

test('shows the candidate, subject and date next to one decorative logo', () => {
  const html = renderToStaticMarkup(createElement(
    ExamIdentityBar,
    { candidateName: 'Học sinh kiểm thử', candidateSbd: '12345', examStartedAt: '2026-11-15T18:00:00.000Z' },
    createElement('button', null, 'Nộp bài'),
  ))

  assert.match(html, /Học sinh kiểm thử/)
  assert.match(html, /SBD: 12345/)
  assert.match(html, /Môn thi: Tiếng Anh/)
  assert.match(html, /Ngày thi: 16\/11\/2026/)
  assert.match(html, /Nộp bài/)
  assert.equal(countLogos(html), 1)
})

test('shows the exam title when there is no candidate number', () => {
  const html = renderToStaticMarkup(createElement(ExamIdentityBar, { candidateName: 'Bạn', candidateSbd: '—', title: 'Đề luyện 01' }))
  assert.match(html, /Đề luyện 01/)
  assert.doesNotMatch(html, /SBD:/)
})
