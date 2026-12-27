export function disableBrowserScrollRestoration(history) {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
}

/** Cuộn tới phần tử theo id. Trang còn đang tải thì thử lại trong 3 giây; trả về hàm hủy. */
export function scrollToElement(id, { smooth = false } = {}) {
  let attempts = 0
  let timer
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const tick = () => {
    const target = document.getElementById(id)
    if (target) target.scrollIntoView({ behavior: smooth && !reduce ? 'smooth' : 'instant', block: 'start' })
    else if (attempts++ < 30) timer = setTimeout(tick, 100)
  }
  tick()
  return () => clearTimeout(timer)
}

export function scrollCurrentPageLinkToTop(event) {
  if (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) return

  const link = event.target.closest('a[href]')
  if (
    !link ||
    link.target === '_blank' ||
    link.hasAttribute('download') ||
    link.origin !== window.location.origin ||
    link.pathname !== window.location.pathname ||
    link.hash
  ) return

  window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
}

export function scrollExamQuestionIntoView(question) {
  const container = question?.parentElement
  if (!container) return
  const top = question.getBoundingClientRect().top - container.getBoundingClientRect().top +
    container.scrollTop - container.clientTop
  container.scrollTo({ top, behavior: 'smooth' })
}
