import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import {
  disableBrowserScrollRestoration,
  scrollCurrentPageLinkToTop,
  scrollExamQuestionIntoView,
} from './navigationScroll.js'

const originalWindow = globalThis.window

after(() => {
  if (originalWindow === undefined) delete globalThis.window
  else globalThis.window = originalWindow
})

test('disables native scroll restoration so reload cannot restore an old position later', () => {
  const history = { scrollRestoration: 'auto' }
  disableBrowserScrollRestoration(history)
  assert.equal(history.scrollRestoration, 'manual')
})

test('selecting the current navigation page returns to the top', () => {
  let position
  globalThis.window = {
    location: { origin: 'https://example.test', pathname: '/video' },
    scrollTo: (options) => { position = options },
  }
  const link = {
    origin: 'https://example.test',
    pathname: '/video',
    hash: '',
    hasAttribute: () => false,
  }
  scrollCurrentPageLinkToTop({ button: 0, target: { closest: () => link } })
  assert.deepEqual(position, { top: 0, left: 0, behavior: 'instant' })
})

test('section links, external links and modified clicks do not reset the page', () => {
  let calls = 0
  globalThis.window = {
    location: { origin: 'https://example.test', pathname: '/' },
    scrollTo: () => { calls += 1 },
  }
  const link = {
    origin: 'https://example.test',
    pathname: '/',
    hash: '#lo-trinh',
    hasAttribute: () => false,
  }
  const event = { button: 0, target: { closest: () => link } }
  scrollCurrentPageLinkToTop(event)
  link.hash = ''
  link.origin = 'https://external.test'
  scrollCurrentPageLinkToTop(event)
  link.origin = 'https://example.test'
  scrollCurrentPageLinkToTop({ ...event, ctrlKey: true })
  assert.equal(calls, 0)
})

test('question navigation scrolls only its question panel', () => {
  let position
  const container = {
    scrollTop: 200,
    clientTop: 2,
    getBoundingClientRect: () => ({ top: 100 }),
    scrollTo: (options) => { position = options },
  }
  const question = { parentElement: container, getBoundingClientRect: () => ({ top: 350 }) }
  globalThis.window = { scrollTo: () => { throw new Error('Must not scroll the page') } }
  scrollExamQuestionIntoView(question)
  assert.deepEqual(position, { top: 448, behavior: 'smooth' })
  scrollExamQuestionIntoView(null)
})
