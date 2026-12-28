const isReady = (button) => Object.keys(button).some((key) => key.startsWith('__react'))

/**
 * Bấm lại nút mà em đã bấm lúc trang còn đang tải (index.html nhớ giúp). React gắn sự kiện từng phần,
 * nên chờ tới lượt nút đó. Quá năm giây thì cứ bấm, nút đã bị thay thì bỏ qua.
 */
export function replayTap(button, wait = (next) => setTimeout(next, 40), left = 125) {
  if (!button) return
  wait(() => {
    if (!button.isConnected) return
    if (isReady(button) || left <= 0) button.click()
    else replayTap(button, wait, left - 1)
  })
}
