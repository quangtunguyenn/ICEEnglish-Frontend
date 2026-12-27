// Nội dung mã VietQR theo chuẩn EMVCo của NAPAS. Dựng ngay trên máy người dùng: số tiền và mã đơn
// không phải gửi cho dịch vụ tạo ảnh nào.
const field = (id, value) => `${id}${String(value.length).padStart(2, '0')}${value}`

/** CRC-16/CCITT-FALSE, viết hoa, đủ 4 ký tự. */
export function crc16(text) {
  let crc = 0xffff
  for (let index = 0; index < text.length; index += 1) {
    crc ^= text.charCodeAt(index) << 8
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/** Mã chuyển khoản tới một tài khoản với số tiền và nội dung điền sẵn. */
export function buildVietQr({ bin, accountNumber, amount, content }) {
  const account = field('00', bin) + field('01', accountNumber)
  const body = [
    field('00', '01'),
    field('01', '12'),
    field('38', field('00', 'A000000727') + field('01', account) + field('02', 'QRIBFTTA')),
    field('53', '704'),
    field('54', String(amount)),
    field('58', 'VN'),
    field('62', field('08', content)),
    '6304',
  ].join('')
  return body + crc16(body)
}
