import assert from 'node:assert/strict'
import { test } from 'node:test'
import { COURSE } from '../config/site.js'
import { getPageMeta, getRouteSeo, getStructuredData, publicPages } from './seo.js'

const pages = Object.entries(publicPages)

test('every public page has its own short title and description', () => {
  assert.equal(new Set(pages.map(([, page]) => page.title)).size, pages.length)
  assert.equal(new Set(pages.map(([, page]) => page.description)).size, pages.length)
  for (const [path, { title, description }] of pages) {
    assert.ok(title.length >= 25 && title.length <= 75, `${path}: tiêu đề dài ${title.length} ký tự`)
    assert.ok(description.length >= 70 && description.length <= 220, `${path}: mô tả dài ${description.length} ký tự`)
    assert.doesNotMatch(title + description, /undefined|NaN|video/i, path)
  }
})

test('only public pages are offered to search engines', () => {
  assert.equal(getRouteSeo('/vinh-danh/').indexable, true)
  for (const path of ['/dang-nhap', '/quan-tri', '/giao-vien', '/bai-hoc', '/luyen-de/1', '/thi-thu/1/vao-phong', '/ket-qua/1', '/doc-hieu/1/tu-vung', '/khong-co']) {
    const seo = getRouteSeo(path)
    const { canonical, meta } = getPageMeta(path, seo)
    assert.equal(canonical, null, path)
    assert.ok(meta.some(([, key, content]) => key === 'robots' && content === 'noindex,nofollow'), path)
  }
})

test('structured data states the real price and answers', () => {
  const data = getStructuredData(COURSE.path, [{ question: 'Hỏi?', answer: 'Đáp.' }])['@graph']
  const course = data.find((item) => item['@type'] === 'Course')
  assert.equal(course.offers.price, COURSE.price)
  assert.equal(course.offers.priceCurrency, 'VND')
  assert.equal(course.hasCourseInstance.endDate, '2027-06-11')
  assert.equal(data.find((item) => item['@type'] === 'FAQPage').mainEntity[0].acceptedAnswer.text, 'Đáp.')
  assert.equal(getStructuredData('/')['@graph'].some((item) => item['@type'] === 'Course'), false)
  assert.doesNotMatch(JSON.stringify(data), /undefined|null|""/)
})
