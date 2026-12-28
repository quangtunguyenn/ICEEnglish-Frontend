import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import '@fontsource-variable/lexend'
import './index.css'
import App, { preloadPage } from './App.jsx'
import { countVisit, initAnalytics } from './services/analytics.js'
import { startStudySync } from './study/store.js'
import { replayTap } from './utils/earlyTap.js'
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
  const hydrate = () => {
    // Từ đây React tự nhận các lần bấm mới, nên chỉ lấy lần bấm trước đó.
    const early = window.iceTakeTap?.()
    hydrateRoot(root, app)
    replayTap(early)
  }
  preloadPage(window.location.pathname).then(hydrate, hydrate)
} else {
  window.iceTakeTap?.()
  createRoot(root).render(app)
}
