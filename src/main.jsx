import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import '@fontsource-variable/lexend'
import './index.css'
import App, { preloadPage } from './App.jsx'
import { countVisit, initAnalytics } from './services/analytics.js'
import { startStudySync } from './study/store.js'
import { disableBrowserScrollRestoration } from './utils/navigationScroll.js'

disableBrowserScrollRestoration(window.history)
initAnalytics()
countVisit()
startStudySync()

const root = document.getElementById('root')
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

// Trang giới thiệu đã được dựng sẵn HTML lúc build (scripts/prerender.mjs) thì chỉ cần gắn sự kiện vào.
// Chờ mã của trang tải xong đã, nếu không nội dung sẽ biến mất một nhịp rồi mới hiện lại.
if (root.hasChildNodes()) {
  const hydrate = () => hydrateRoot(root, app)
  preloadPage(window.location.pathname).then(hydrate, hydrate)
} else {
  createRoot(root).render(app)
}
