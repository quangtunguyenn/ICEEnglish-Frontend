// Dựng mã QR ngay trên máy. Viền trắng 4 ô là mức tối thiểu để ứng dụng ngân hàng nhận ra mã.
const QUIET_ZONE = 4

/** Ma trận ô đen trắng, đã gồm viền. */
export async function buildQrMatrix(text) {
  const { encode } = await import('uqr')
  return encode(text, { ecc: 'M', border: QUIET_ZONE }).data
}

export const toSvgPath = (matrix) =>
  matrix.flatMap((row, y) => row.flatMap((dark, x) => (dark ? [`M${x} ${y}h1v1h-1z`] : []))).join('')

export function drawQr(matrix, cell = 16) {
  const canvas = document.createElement('canvas')
  canvas.width = matrix.length * cell
  canvas.height = canvas.width
  const pen = canvas.getContext('2d')
  pen.fillStyle = '#fff'
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.fillStyle = '#000'
  matrix.forEach((row, y) => row.forEach((dark, x) => { if (dark) pen.fillRect(x * cell, y * cell, cell, cell) }))
  return canvas
}
