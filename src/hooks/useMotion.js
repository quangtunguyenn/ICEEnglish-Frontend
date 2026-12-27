import { useEffect, useRef } from 'react'

let gsapPromise

function loadGsap() {
  gsapPromise ??= Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
    ([{ gsap }, { ScrollTrigger }]) => {
      gsap.registerPlugin(ScrollTrigger)
      // Thanh địa chỉ trên điện thoại ẩn hiện không được làm giật các đoạn cuộn.
      ScrollTrigger.config({ ignoreMobileResize: true })
      return { gsap, ScrollTrigger }
    },
  )
  return gsapPromise
}

/** Phần tử [data-reveal] trồi lên khi cuộn tới. Phần tử đang nằm trong màn hình được giữ nguyên để không chớp. */
export function revealOnScroll(gsap, scope) {
  scope.querySelectorAll('[data-reveal]').forEach((element) => {
    if (element.getBoundingClientRect().top < window.innerHeight * 0.92) return
    const delay = Number(element.dataset.reveal) || 0
    gsap.from(element, {
      y: 44,
      autoAlpha: 0,
      duration: 0.7,
      delay,
      ease: 'power3.out',
      scrollTrigger: { trigger: element, start: 'top 90%', once: true },
    })
  })
}

/**
 * Gắn chuyển động GSAP cho một vùng. Thư viện chỉ tải khi trang đã rảnh, nội dung luôn hiện sẵn khi chưa có
 * chuyển động. Chạy cả khi máy bật "giảm chuyển động": nhiều laptop bật sẵn mà chủ máy không biết, và ICE đã
 * quyết định hiệu ứng luôn chạy, nên giữ chúng ngắn, nhẹ và không nhấp nháy.
 */
export function useMotion(setup) {
  const scopeRef = useRef(null)
  const setupRef = useRef(setup)

  useEffect(() => {
    let context
    let cancelled = false
    const start = () => loadGsap().then(({ gsap, ScrollTrigger }) => {
      const scope = scopeRef.current
      if (cancelled || !scope) return
      context = gsap.context(() => {
        revealOnScroll(gsap, scope)
        setupRef.current?.({ gsap, ScrollTrigger, scope })
      }, scope)
    }).catch(() => {})
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(start, { timeout: 1500 })
      : window.setTimeout(start, 300)
    return () => {
      cancelled = true
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
      context?.revert()
    }
  }, [])

  return scopeRef
}
