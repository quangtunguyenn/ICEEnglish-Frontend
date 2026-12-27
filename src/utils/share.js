/**
 * Mở bảng chia sẻ của máy, không có thì chép sẵn vào bộ nhớ tạm.
 * Trả về 'shared', 'copied', 'cancelled' hoặc 'failed'.
 */
export async function shareLink({ title, text = '', url }) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url })
      return 'shared'
    } catch (error) {
      if (error?.name === 'AbortError') return 'cancelled'
    }
  }
  return (await copyText([text, url].filter(Boolean).join(' '))) ? 'copied' : 'failed'
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
