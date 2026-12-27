// Thông tin kinh doanh dùng chung cho toàn website. Sửa ở đây là mọi trang đổi theo.
// Mục nào để trống ('' hoặc null) sẽ tự ẩn, không hiện chữ "chưa cập nhật".
export const CONTACT = {
  phones: [
    { label: '0356 002 416', tel: '0356002416' },
    { label: '0327 357 150', tel: '0327357150' },
  ],
  email: 'contact@iceenglish.com',
  facebook: 'https://www.facebook.com/website.iceenglish.vn',
  tiktok: 'https://www.tiktok.com/@ice.english2',
  zalo: '', // Ví dụ: 'https://zalo.me/0356002416'
  address: '', // Địa chỉ lớp học tại Bình Dương
  legalName: '', // Tên hộ kinh doanh hoặc công ty và mã số thuế
}

export const COURSE = {
  name: 'ICE Masterclass',
  path: '/khoa-hoc/ice-masterclass',
  price: 699000,
  examsPerWeek: 2,
  sessionsPerWeek: 3,
  sprintExams: 40,
  schedule: '', // Lịch học, ví dụ: 'Tối thứ 3, 5, 7 lúc 19:30'
  openingDate: '', // Ngày khai giảng gần nhất, ví dụ: '11/01/2027'
  trial: '', // Chính sách học thử hoặc hoàn phí
  teacher: null, // Ví dụ: { name: 'Thầy ...', bio: '...', photo: '/students/thay.webp' }
}

export const EXAM = {
  year: 2027,
  // Bộ GD&ĐT dự kiến tổ chức thi ngày 11 và 12/6/2027.
  startsAt: Date.parse('2027-06-11T07:30:00+07:00'),
  dateLabel: '11/6/2027',
  questions: 40,
  minutes: 50,
}

const DAY = 86400000

export function getExamCountdown(now = Date.now()) {
  const left = Math.max(0, EXAM.startsAt - now)
  return {
    over: left === 0,
    days: Math.floor(left / DAY),
    hours: Math.floor((left % DAY) / 3600000),
    minutes: Math.floor((left % 3600000) / 60000),
    seconds: Math.floor((left % 60000) / 1000),
  }
}

/** Số đề còn kịp luyện nếu bắt đầu vào thời điểm `from`, theo nhịp đề mỗi tuần của Masterclass. */
export function countExamsLeft(from) {
  return Math.max(0, Math.floor(((EXAM.startsAt - from) / (7 * DAY)) * COURSE.examsPerWeek))
}

export const formatPrice = (value) => `${value.toLocaleString('vi-VN')}đ`
export const formatScore = (value) => Number(value).toLocaleString('vi-VN', { maximumFractionDigits: 2 })
