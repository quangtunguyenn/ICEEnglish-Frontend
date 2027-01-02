// Chạy sau `vite build`: dựng sẵn HTML cho các trang công khai để điện thoại yếu thấy nội dung ngay,
// Google và Zalo, Facebook đọc được tiêu đề, mô tả của từng trang. Đồng thời sinh sitemap.xml.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { createElement } from 'react'
import { prerender } from 'react-dom/static'
import { StaticRouter } from 'react-router-dom'
import { createServer } from 'vite'

const PAGE_MODULES = {
  '/': 'HomePage',
  '/khoa-hoc/ice-masterclass': 'MasterclassPage',
  '/vinh-danh': 'HonorsPage',
  '/luyen-de': 'PracticePage',
  '/thi-thu': 'MockExamPage',
  '/tu-vung': 'VocabularyPage',
  '/tu-vung/chu-de': 'VocabularyPage',
  '/tu-vung/do-do-cao': 'ClimbPages',
  '/doc-hieu': 'ReadingPage',
  '/doc-hieu/soi-bay': 'TrapRacePage',
  '/ve-chung-toi': 'AboutPage',
  '/chinh-sach-bao-mat': 'PrivacyPage',
  '/gia-su': 'CampaignPage',
  '/giu-cho': 'CampaignPages',
  '/cach-lam-bai': 'StrategiesPage',
  '/lo-trinh': 'RoadmapPage',
  '/phu-huynh': 'ParentsPage',
}
const getTopicId = (route) => (PAGE_MODULES[route] ? undefined : /^\/tu-vung\/([\w-]+)$/.exec(route)?.[1])
const getReadingId = (route) => (PAGE_MODULES[route] ? undefined : /^\/doc-hieu\/([\w-]+)$/.exec(route)?.[1])
const getModule = (route) => (getTopicId(route) ? 'VocabularyTopicPage' : getReadingId(route) ? 'ReadingPage' : PAGE_MODULES[route])

// Bản dựng sẵn luôn là của khách chưa đăng nhập.
const emptyStorage = { getItem: () => null, setItem() {}, removeItem() {} }
for (const name of ['localStorage', 'sessionStorage']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: emptyStorage })
}

const escapeHtml = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const inlineJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c')

function getHead({ title, canonical, meta }, structuredData) {
  return [
    `<title>${escapeHtml(title)}</title>`,
    ...meta.map(([attribute, key, content]) => `<meta ${attribute}="${key}" content="${escapeHtml(content)}" />`),
    canonical && `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    `<script type="application/ld+json">${inlineJson(structuredData)}</script>`,
  ].filter(Boolean).join('\n    ')
}

/** Tệp JavaScript của một trang cùng các tệp nó cần, để trình duyệt tải song song thay vì chờ nhau. */
function collectChunks(manifest, key, files = new Set()) {
  const chunk = manifest[key]
  if (!chunk || files.has(chunk.file)) return files
  files.add(chunk.file)
  chunk.imports?.forEach((item) => collectChunks(manifest, item, files))
  return files
}

// Câu hỏi của tuần nằm ngay màn hình đầu nên tải song song với mã trang, chỉ khi đúng là khách mở trang chủ hoặc trang chiến dịch.
const PRELOAD_WEEK = ";else{var k=document.createElement('link');k.rel='preload';k.as='fetch';k.crossOrigin='anonymous';k.href='/gia-su.json';document.head.append(k)}"

// Bạn bấm từ video TikTok là để làm câu trong video, nên đưa thẳng tới trang của chuỗi video.
const VIDEO_VISITOR = "if(!t&&l.pathname==='/'&&/[?&]nguon=tiktok(&|$)/.test(l.search)){l.replace('/gia-su'+l.search);return}"

/**
 * Cloudflare trả index.html cho mọi đường dẫn không có tệp riêng. Đường dẫn khác, học viên đã đăng nhập
 * hoặc link mở thẳng một bài thì bỏ bản dựng sẵn và để ứng dụng tự vẽ, tránh nháy nội dung sai.
 */
const getGuard = (route) => `<script>(function(d,l){var t;try{t=localStorage.getItem('accessToken')}catch(e){}${route === '/' ? VIDEO_VISITOR : ''}`
  + `if(t||(l.pathname.replace(/(.)\\/+$/,'$1')!==${JSON.stringify(route)})||/[?&](bai|muc)=/.test(l.search))d.className='app-only'${['/', '/gia-su'].includes(route) ? PRELOAD_WEEK : ''}})(document.documentElement,location)</script>`
  + '<style>.app-only #root{display:none}</style>'
const CLEAR_ROOT = `<script>if(document.documentElement.className==='app-only'){document.getElementById('root').textContent='';document.documentElement.className=''}</script>`

/**
 * Nội dung đã có sẵn trong HTML nên trên điện thoại chậm, thứ quyết định lúc hiện chữ là tệp định dạng. Nhúng thẳng
 * vào trang để khỏi chờ thêm một lượt tải, và xếp JavaScript xuống sau phông chữ. Đừng thêm preload cho phông: trên
 * mạng yếu trình duyệt sẽ giữ trang trắng chờ phông (đo được 3,4 giây thay vì 1 giây); phông tạm trong index.css lo phần này.
 */
async function getFastTemplate() {
  let html = await readFile('dist/index.html', 'utf8')
  for (const [tag, file] of html.matchAll(/<link rel="stylesheet"[^>]*href="\/([^"]+\.css)"[^>]*>/g)) {
    const css = await readFile(`dist/${file}`, 'utf8')
    if (css.includes('</style')) throw new Error(`Không nhúng được ${file}.`)
    html = html.replace(tag, () => `<style>${css}</style>`)
  }
  if (html.includes('rel="stylesheet"')) throw new Error('Còn tệp định dạng chưa nhúng vào trang.')
  return html.replace(/<(script type="module"|link rel="modulepreload")/g, '<$1 fetchpriority="low"')
}

const template = await getFastTemplate()
const manifest = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8'))
const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' })

try {
  const { AppRoutes, PRERENDERED_PAGES } = await server.ssrLoadModule('/src/App.jsx')
  const { getPageMeta, getReadingSeo, getRouteSeo, getStructuredData, publicPages, SITE_URL } = await server.ssrLoadModule('/src/utils/seo.js')
  const { COURSE_FAQ, FAQ } = await server.ssrLoadModule('/src/config/faq.js')
  const { PARENT_FAQ } = await server.ssrLoadModule('/src/components/account/parentFaq.js')
  const faqs = { '/': FAQ, '/khoa-hoc/ice-masterclass': COURSE_FAQ, '/phu-huynh': PARENT_FAQ }
  const { READINGS } = await server.ssrLoadModule('/src/content/reading/catalog.js')
  const readings = new Map(READINGS.map((reading) => [`/doc-hieu/${reading.id}`, reading]))
  const getSeo = (route) => (readings.has(route) ? getReadingSeo(readings.get(route)) : getRouteSeo(route))
  const routes = [...Object.keys(publicPages), ...readings.keys()]
  const missing = routes.filter((route) => !getTopicId(route) && !readings.has(route) && (!PAGE_MODULES[route] || !PRERENDERED_PAGES[route]))
  if (missing.length) throw new Error(`Thiếu trang trong PAGE_MODULES hoặc PRERENDERED_PAGES (App.jsx): ${missing.join(', ')}`)

  for (const route of routes) {
    const errors = []
    const { prelude } = await prerender(createElement(StaticRouter, { location: route }, createElement(AppRoutes)), {
      progressiveChunkSize: Number.POSITIVE_INFINITY,
      onError: (error) => { errors.push(error) },
    })
    const body = await new Response(prelude).text()
    if (errors.length) throw errors[0]
    if (!body.includes('<h1')) throw new Error(`Trang ${route} dựng ra không có tiêu đề.`)

    const loaded = new Set([...template.matchAll(/(?:src|href)="\/([^"]+\.js)"/g)].map((match) => match[1]))
    const topic = getTopicId(route)
    const reading = getReadingId(route)
    const chunks = [`src/pages/${getModule(route)}.jsx`, topic && `src/content/vocabulary/${topic}.json`, reading && `src/content/reading/bai/${reading}.json`].filter(Boolean)
      .reduce((files, key) => collectChunks(manifest, key, files), new Set())
    const preload = [
      ...[...chunks].filter((file) => !loaded.has(file))
        .map((file) => `<link rel="modulepreload" fetchpriority="low" crossorigin href="/${file}" />`),
    ].join('\n    ')
    const head = getHead(getPageMeta(route, getSeo(route)), getStructuredData(route, faqs[route]))
    const html = template
      .replace(/<!--seo-->[\s\S]*<!--\/seo-->/, () => `${head}\n    ${preload}\n    ${getGuard(route)}`)
      .replace('<div id="root"></div>', () => `<div id="root">${body}</div>${CLEAR_ROOT}`)
    if (!html.includes(CLEAR_ROOT)) throw new Error('Không tìm thấy vị trí chèn nội dung trong index.html.')

    const file = route === '/' ? 'dist/index.html' : `dist${route}.html`
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, html)
    console.log(`${file}  ${Math.round(html.length / 1024)} KB`)
  }

  const urls = routes.map((route) => `  <url><loc>${SITE_URL}${route}</loc></url>`).join('\n')
  await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
  await rm('dist/.vite', { recursive: true })
} finally {
  await server.close()
}
