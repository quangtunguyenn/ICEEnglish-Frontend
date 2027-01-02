import { useEffect } from 'react'

/** Trên điện thoại, nút trợ lý tạm ẩn khi bài đang ở trên màn hình (xem ChatWidget); đang làm câu hỏi thì ẩn cả thanh tab để đủ chỗ cho bốn đáp án (xem TabBar). */
export function useQuietChat(ref, working = false) {
  useEffect(() => {
    const root = document.documentElement
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) root.setAttribute('data-quiz', working ? 'lam' : '')
      else root.removeAttribute('data-quiz') }, { rootMargin: '-20% 0px -10% 0px' })
    if (ref.current) observer.observe(ref.current)
    return () => {
      observer.disconnect()
      root.removeAttribute('data-quiz')
    }
  }, [ref, working])
}
