const SIZE = 1000
const NAVY = '#09235c'

/** Ảnh PNG nền trắng của mã QR, có một dòng chữ bên dưới để nằm trong nhóm chat vẫn biết là mã gì. */
async function drawQr(text, caption) {
  const { encode } = await import('uqr')
  const { data, size } = encode(text, { border: 3 })
  const cell = Math.floor(SIZE / size)
  const side = cell * size
  const canvas = document.createElement('canvas')
  canvas.width = side
  canvas.height = side + 70
  const pen = canvas.getContext('2d')
  pen.fillStyle = '#fff'
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.fillStyle = NAVY
  data.forEach((row, y) => row.forEach((dark, x) => { if (dark) pen.fillRect(x * cell, y * cell, cell, cell) }))
  pen.font = `700 44px ${getComputedStyle(document.body).fontFamily}`
  pen.textAlign = 'center'
  pen.fillText(caption, side / 2, side + 22, side - 60)
  return new Promise((resolve, reject) => { canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Không vẽ được mã QR'))), 'image/png') })
}

/** Chép mã QR dạng ảnh. Trình duyệt không cho chép ảnh thì tải ảnh về máy. Trả về 'copied', 'saved' hoặc 'failed'. */
export async function copyQr(text, caption) {
  const image = drawQr(text, caption)
  try {
    // Đưa thẳng lời hứa vào ClipboardItem: Safari chỉ cho chép ngay trong lúc bấm.
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': image })])
    return 'copied'
  } catch { /* Thử tải về. */ }
  try {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(await image)
    link.download = 'ma-qr-gia-su-mai-thi.png'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    return 'saved'
  } catch {
    return 'failed'
  }
}
