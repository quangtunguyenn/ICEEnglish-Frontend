import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

const URL = 'https://res.cloudinary.com/ice-anh/image/upload/v1767/ice/1-bien-bao.webp'
let server
let text
let cloud
let plain

before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  text = await server.ssrLoadModule('/src/utils/textFormatting.js')
  cloud = await server.ssrLoadModule('/src/utils/cloudImage.js')
  plain = await server.ssrLoadModule('/src/utils/plainText.js')
})

after(async () => {
  await server?.close()
})

test('emphasis and underline work while HTML stays plain text', () => {
  assert.equal(text.formatInlineText('**a** *b* <u>c</u> <script>'), '<strong>a</strong> <em>b</em> <u>c</u> &lt;script&gt;')
  assert.equal(text.textToHtml('# Tiêu đề\n\nmột\nhai'), '<h2>Tiêu đề</h2><p>một<br>hai</p>')
})

test('an image from the store shows inside a question', () => {
  const html = text.textToHtml(`Look at the sign.\n\n${cloud.imageMarkup(URL, 'Biển [báo] *cấm*')}`)
  assert.equal(html, '<p>Look at the sign.</p><p><img alt="Biển  báo   cấm" class="exam-image" src="https://res.cloudinary.com/ice-anh/image/upload/f_auto,q_auto,c_limit,w_1200/v1767/ice/1-bien-bao.webp"></p>')
  assert.equal(plain.toPlainText(`Sign: ![no parking](${URL})`), 'Sign: no parking')
})

test('other addresses and attribute tricks never become an image tag', () => {
  for (const bad of ['https://evil.example/a.png', 'javascript:alert(1)', `${URL}" onerror="x`, URL.replace('res.', 'res-')]) {
    assert.doesNotMatch(text.formatInlineText(`![x](${bad})`), /<img/)
  }
  assert.match(text.formatInlineText(`![" onerror="x](${URL})`), /alt="&quot; onerror=&quot;x"/)
})

test('only store images are resized', () => {
  assert.equal(cloud.cloudImage('https://example.com/a.jpg', 100), 'https://example.com/a.jpg')
  assert.equal(cloud.cloudImage(null, 100), '')
})
