import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

let server
let pages
let ExamPager

before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  pages = await Promise.all(['HomePage', 'AboutPage', 'MasterclassPage', 'HonorsPage'].map(async (name) => {
    const module = await server.ssrLoadModule(`/src/pages/${name}.jsx`)
    return module[name]
  }))
  ;({ ExamPager } = await server.ssrLoadModule('/src/components/ExamListControls.jsx'))
})

after(async () => {
  await server?.close()
})

test('page arrows use decorative SVGs instead of platform-dependent glyphs', () => {
  const classes = ['feature-link', 'about-hero-link', 'masterclass-feature-link', 'honors-hero-link']
  pages.forEach((Page, index) => {
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Page)))
    assert.doesNotMatch(html, /[↗→↓←]/u)
    const link = html.match(new RegExp(`<a[^>]*class="${classes[index]}"[^>]*>[\\s\\S]*?</a>`))
    assert.ok(link, `Missing arrow link: ${classes[index]}`)
    assert.match(link[0], /<svg aria-hidden="true"[^>]*>/)
  })
})

test('pagination keeps accessible labels and uses SVG arrows', () => {
  const html = renderToStaticMarkup(createElement(ExamPager, { page: 1, totalPages: 3, onPageChange() {} }))
  assert.doesNotMatch(html, /[←→]/u)
  assert.match(html, /aria-label="Trang trước"[^>]*>[\s\S]*?<svg aria-hidden="true"/)
  assert.match(html, /aria-label="Trang sau"[^>]*>[\s\S]*?<svg aria-hidden="true"/)
})
