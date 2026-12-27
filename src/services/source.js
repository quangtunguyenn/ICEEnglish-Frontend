// Bạn biết ICE qua đâu. Chỉ nhớ tên kênh trên máy này để ICE biết nên dồn sức vào TikTok, Facebook hay Zalo.
import { countSource } from './analytics.js'

const KEY = 'ice-source'
const KNOWN = { tiktok: 'tiktok', facebook: 'facebook', fb: 'facebook', instagram: 'facebook', zalo: 'zalo', google: 'google', lop: 'lop', ban: 'ban', phieu: 'phieu' }
const COUNTERS = { tiktok: 'from_tiktok', facebook: 'from_facebook', zalo: 'from_zalo', google: 'from_google', lop: 'from_friend', ban: 'from_friend', phieu: 'from_friend' }

/** Mã trên đường dẫn đáng tin nhất, rồi tới trình duyệt trong ứng dụng, sau cùng là trang vừa rời. */
export function detectSource({ search = '', pathname = '', userAgent = '', referrer = '' }) {
  const params = new URLSearchParams(search)
  const tagged = (params.get('nguon') || params.get('utm_source') || '').toLowerCase()
  if (tagged) return KNOWN[tagged] ?? (/^[a-z0-9-]{2,30}$/.test(tagged) ? tagged : '')
  if (pathname.startsWith('/lop/')) return 'lop'
  if (pathname === '/phieu') return 'phieu'
  if (/tiktok|musical_ly|bytedance/i.test(userAgent)) return 'tiktok'
  if (/zalo/i.test(userAgent)) return 'zalo'
  if (/FBAN|FBAV|FB_IAB|Instagram/i.test(userAgent)) return 'facebook'
  const host = /^https?:\/\/([^/:]+)/.exec(referrer)?.[1] ?? ''
  const match = /(?:^|\.)(tiktok|facebook|instagram|zalo|google)\./.exec(host)
  return match ? KNOWN[match[1]] : ''
}

/** Ghi nhận kênh đầu tiên đưa bạn tới; những lần sau không ghi đè. */
export function rememberSource() {
  if (typeof window === 'undefined') return
  try {
    if (localStorage.getItem(KEY) !== null) return
    const source = detectSource({ ...pickLocation(), userAgent: navigator.userAgent, referrer: document.referrer })
    localStorage.setItem(KEY, source)
    if (COUNTERS[source]) countSource(COUNTERS[source])
  } catch { /* Trình duyệt chặn bộ nhớ thì thôi. */ }
}

const pickLocation = () => ({ search: window.location.search, pathname: window.location.pathname })

export function getSource() {
  try { return localStorage.getItem(KEY) ?? '' } catch { return '' }
}
