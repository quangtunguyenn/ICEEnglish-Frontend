const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms) })

/**
 * Tải mã của một trang. Trượt thì thử lại một lần; vẫn trượt thì thường là web vừa có bản mới trong lúc bạn đang mở
 * bản cũ, nên lấy lại tệp và mở lại trang (window.iceRecover trong index.html, mỗi phút tối đa bốn lần).
 * Mất mạng hoặc vừa mở lại rồi thì báo lỗi để PageGuard hiện lời nhắn.
 */
export async function loadPage(load, { pause = 600, recover = globalThis.window?.iceRecover } = {}) {
  try {
    return await load()
  } catch {
    await wait(pause)
  }
  try {
    return await load()
  } catch (error) {
    // Trang sắp được mở lại, giữ khung chờ thay vì nháy lời báo lỗi.
    if (recover?.(error?.message)) return new Promise(() => {})
    throw error
  }
}
