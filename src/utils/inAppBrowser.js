/**
 * Trình duyệt nằm trong Facebook, Zalo, TikTok, Instagram... Google không cho đăng nhập ở đó,
 * nên phải ẩn nút Google thay vì để học sinh gặp trang báo lỗi.
 */
export function isInAppBrowser(userAgent = globalThis.navigator?.userAgent ?? '') {
  return /FBAN|FBAV|FB_IAB|Instagram|Zalo|TikTok|musical_ly|Bytedance|BytedanceWebview|Line\/|; wv\)/i.test(userAgent)
}
