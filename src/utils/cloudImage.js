// Ảnh nằm ở kho Cloudinary của ICE. Chỉ xin bản vừa cỡ màn hình và để Cloudinary tự chọn định dạng nhẹ nhất.
const CLOUD_URL = /^(https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/)(v\d+\/[\w./-]+)$/

/** Đường dẫn không phải của kho ảnh thì giữ nguyên. */
export function cloudImage(url, width) {
  return String(url ?? '').replace(CLOUD_URL, `$1f_auto,q_auto,c_limit,w_${width}/$2`)
}

/** Đoạn chữ dán vào nội dung đề để hiện ảnh. */
export const imageMarkup = (url, alt) => `![${String(alt ?? '').replace(/[[\]\n*<>]/g, ' ').trim()}](${url})`
