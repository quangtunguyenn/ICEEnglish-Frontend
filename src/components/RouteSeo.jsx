import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { track } from '../services/analytics'
import { getRouteSeo, ownsItsSeo, updatePageSeo } from '../utils/seo'

export function RouteSeo() {
  const { pathname } = useLocation()

  useEffect(() => {
    // Trang một bài đọc tự gắn thẻ của nó. Gắn thẻ chung ở đây sẽ đè mất, Google lại tưởng trang không cho tìm.
    if (!ownsItsSeo(pathname)) updatePageSeo(pathname, getRouteSeo(pathname))
    track('$pageview')
  }, [pathname])

  return null
}
