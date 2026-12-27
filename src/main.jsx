import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { disableBrowserScrollRestoration } from './utils/navigationScroll.js'

disableBrowserScrollRestoration(window.history)
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
