import { fitSize } from '../components/admin/growth'

const STEPS = [[1, 0.86], [1, 0.72], [0.75, 0.72], [0.56, 0.6], [0.42, 0.5]]

function encode(bitmap, size, type, quality) {
  const canvas = document.createElement('canvas')
  Object.assign(canvas, size)
  const context = canvas.getContext('2d')
  // JPEG không có nền trong suốt, để trống sẽ thành nền đen.
  if (type === 'image/jpeg') {
    context.fillStyle = '#fff'
    context.fillRect(0, 0, size.width, size.height)
  }
  context.drawImage(bitmap, 0, 0, size.width, size.height)
  return new Promise((resolve) => { canvas.toBlob((blob) => resolve(blob?.type === type ? blob : null), type, quality) })
}

/** Vẽ lại ảnh ở cỡ nhỏ dần cho tới khi đủ nhẹ. Chỉ nhận tệp trình duyệt giải mã được thành ảnh thật. */
export async function shrinkPhoto(file, { side, maxBytes, webpOnly = false }) {
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('Không mở được tệp này như một tấm ảnh. Bạn chọn ảnh JPG hoặc PNG nhé.')
  }
  try {
    for (const [scale, quality] of STEPS) {
      const size = fitSize(bitmap.width, bitmap.height, Math.round(side * scale))
      // Safari không ghi được WebP nên dùng JPEG khi nơi nhận cho phép.
      const blob = await encode(bitmap, size, 'image/webp', quality) ?? (webpOnly ? null : await encode(bitmap, size, 'image/jpeg', quality))
      if (!blob) {
        if (file.type === 'image/webp' && file.size <= maxBytes) return file
        throw new Error('Trình duyệt này không thu nhỏ ảnh được. Bạn thêm ảnh bằng Chrome trên máy tính hoặc điện thoại Android nhé.')
      }
      if (blob.size <= maxBytes) return blob
    }
  } finally {
    bitmap.close()
  }
  throw new Error('Ảnh vẫn quá nặng sau khi thu nhỏ. Bạn chọn ảnh khác nhé.')
}

export function readDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Không đọc được ảnh. Bạn chọn lại nhé.'))
    reader.readAsDataURL(blob)
  })
}
