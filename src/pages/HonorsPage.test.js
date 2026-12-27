import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

let server
let html
let students

before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  const { HonorsPage } = await server.ssrLoadModule('/src/pages/HonorsPage.jsx')
  ;({ students } = await server.ssrLoadModule('/src/config/students.js'))
  html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(HonorsPage)))
})

after(async () => {
  await server?.close()
})

// Dockerfile chạy riêng bài kiểm tra này theo tên, giữ phần đầu tên khi sửa.
test('honors portraits exist with exact filenames and contain WebP data', async () => {
  const photos = students.filter((student) => student.photo)
  assert.equal(photos.length, 8)
  for (const { photo } of photos) {
    const data = await readFile(new URL(`../../public${photo}`, import.meta.url))
    assert.equal(data.toString('latin1', 0, 4) + data.toString('latin1', 8, 12), 'RIFFWEBP', `Invalid WebP: ${photo}`)
  }
  const shown = [...html.matchAll(/src="(\/students\/[^"]+)"/g)].map((match) => match[1])
  assert.ok(shown.length > 0, 'No portrait images were rendered')
  assert.ok(shown.every((src) => photos.some((student) => student.photo === src)))
})

test('honors page preserves each student result, gain and feedback', () => {
  const rows = html.match(/<tr class="border-t[\s\S]*?<\/tr>/g) ?? []
  const stories = html.match(/<figure[^>]*data-story[\s\S]*?<\/figure>/g) ?? []
  const expected = [
    ['Lê Duy Mạnh Phước', '6,8', '8,75', '+1,95', true],
    ['Nguyễn Phương Trang', '7,3', '8,75', '+1,45', true],
    ['Nguyễn Thanh Xuân', '8', '8,5', '+0,5', false],
    ['Nguyễn Thiên Quỳnh Anh', '7,3', '8', '+0,7', false],
    ['Huỳnh Nguyễn Quỳnh Anh', '9,4', '9,5', '+0,1', false],
    ['Nguyễn Như Hà Anh', null, '8,5', null, false],
    ['Lê Hà Khánh Ly', null, '8', null, false],
    ['Nguyễn Viết Trung Nguyên', '6,5', '9', '+2,5', true],
    ['Nguyễn Kim Bảo Ngọc', '8,25', '8,75', '+0,5', true],
    ['Nguyễn Bảo Nhi', '7,8', '8,75', '+0,95', false],
    ['Tô Hoàng Ngọc Trâm', '4,6', '7', '+2,4', true],
  ]
  assert.equal(rows.length, expected.length)
  for (const [name, before, after, gain, feedback] of expected) {
    const row = rows.find((item) => item.includes(`>${name}</th>`))
    assert.ok(row, `Missing student: ${name}`)
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((match) => match[1].replace(/<[^>]+>/g, ''))
    assert.deepEqual(cells, [before ?? '–Chưa ghi lại', after, gain ?? ''], name)

    const story = stories.find((item) => item.includes(name))
    assert.equal(Boolean(story), feedback, name)
    if (feedback) {
      const student = students.find((item) => item.name === name)
      const quote = story.match(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/)[1].replace(/<[^>]+>/g, '')
      assert.equal(quote, `“${student.feedback}”`, `${name}: lời kể phải giữ nguyên văn`)
      assert.match(story, /<mark[^>]*data-marker/)
    }
  }
  // Mức tăng trung bình chỉ tính các bạn có điểm trước khi học.
  assert.match(html, /9 bạn có điểm trước và sau khi học, cả 9 đều tăng/)
  assert.match(html, /\+1,2</)
})
