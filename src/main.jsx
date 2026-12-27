import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import '@fontsource-variable/lexend'
import './index.css'
import App from './App.jsx'
import { initAnalytics } from './services/analytics.js'
import { disableBrowserScrollRestoration } from './utils/navigationScroll.js'

disableBrowserScrollRestoration(window.history)
initAnalytics()

const root = document.getElementById('root')
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

// Trang giới thiệu đã được dựng sẵn HTML lúc build (scripts/prerender.mjs) thì chỉ cần gắn sự kiện vào.
if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)
