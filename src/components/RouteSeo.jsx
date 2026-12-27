import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { track } from '../services/analytics'
import { getRouteSeo, updatePageSeo } from '../utils/seo'

export function RouteSeo() {
  const { pathname } = useLocation()

  useEffect(() => {
    updatePageSeo(pathname, getRouteSeo(pathname))
    track('$pageview')
  }, [pathname])

  return null
}
