// Thông tin kinh doanh dùng chung cho toàn website. Sửa ở đây là mọi trang đổi theo.
// Giảng viên, lịch học, ngày khai giảng, Zalo, địa chỉ, tài khoản ngân hàng: điền trong trang quản trị,
// mục Cài đặt (đọc qua services/site.js). Mục nào chưa điền thì tự ẩn.
export const CONTACT = {
  phones: [
    { label: '0356 002 416', tel: '0356002416' },
    { label: '0327 357 150', tel: '0327357150' },
  ],
  facebook: 'https://www.facebook.com/website.iceenglish.vn',
  tiktok: 'https://www.tiktok.com/@iceenglishluyenthithptqg',
}

export const COURSE = {
  name: 'ICE Masterclass',
  path: '/khoa-hoc/ice-masterclass',
  price: 699000,
  examSet: 'ACA', // Bộ đề ICE tự biên soạn, trọn bộ chỉ có trong lớp
  examsPerWeek: 2,
  extraClassesPerWeek: 3,
  classesPerWeek: 5, // 2 buổi làm đề và 3 buổi extra class, tất cả online
  sprintExams: 40,
}

/** Một tuần ở lớp Masterclass, tất cả các buổi đều online. */
export const CLASS_WEEK = {
  exams: [
    { title: 'Buổi luyện đề', text: `Làm một đề ${COURSE.examSet}, giảng viên ICE sửa bài.` },
    { title: 'Buổi thi khảo sát chất lượng', text: 'Thêm một đề nữa, làm nghiêm túc như thi thật, giảng viên sửa.' },
  ],
  extras: { title: 'Extra class', text: 'Ôn tập, giải đáp, luyện thêm và củng cố chỗ còn hổng.' },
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

const toVietnamDay = (time) => Math.floor((time + 7 * 3600000) / DAY)

/** Số ngày trên lịch từ hôm nay tới ngày thi, giống cách em đếm lịch: sáng hay tối cùng ngày đều ra một số. */
export const getDaysToExam = (now) => Math.max(0, toVietnamDay(EXAM.startsAt) - toVietnamDay(now))

/** Số đề còn kịp luyện nếu bắt đầu vào thời điểm `from`, theo nhịp đề mỗi tuần của Masterclass. */
export function countExamsLeft(from) {
  return Math.max(0, Math.floor(((EXAM.startsAt - from) / (7 * DAY)) * COURSE.examsPerWeek))
}

/** Số buổi extra class từ `from` tới ngày thi, đã trừ một tuần nghỉ Tết. */
export function countExtraClasses(from) {
  return Math.max(0, Math.floor((EXAM.startsAt - from) / (7 * DAY)) - 1) * COURSE.extraClassesPerWeek
}

export const formatPrice = (value) => `${value.toLocaleString('vi-VN')}đ`
export const formatScore = (value) => Number(value).toLocaleString('vi-VN', { maximumFractionDigits: 2 })
