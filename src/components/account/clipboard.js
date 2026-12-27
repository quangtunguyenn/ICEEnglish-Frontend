/** Chép chữ vào bộ nhớ tạm. Trả về `false` khi trình duyệt không cho, để trang mời người dùng tự chép. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch { /* Trình duyệt trong Zalo, Facebook thường chặn cách trên, thử cách cũ. */ }
  const area = document.createElement('textarea')
  area.value = text
  area.readOnly = true
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
  const focused = document.activeElement
  document.body.append(area)
  area.select()
  area.setSelectionRange(0, text.length)
  let copied = false
  try { copied = document.execCommand('copy') } catch { /* Không chép được thì báo lại. */ }
  area.remove()
  focused?.focus?.()
  return copied
}
