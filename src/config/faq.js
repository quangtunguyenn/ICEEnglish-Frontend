// Câu hỏi thường gặp. Trang chủ, trang khóa học, dữ liệu cho Google và trợ lý AI cùng đọc từ đây.
import { COURSE, EXAM, formatPrice } from './site.js'

const WEEK = `${COURSE.classesPerWeek} buổi online mỗi tuần: 1 buổi luyện đề, 1 buổi thi khảo sát chất lượng và ${COURSE.extraClassesPerWeek} buổi extra class để ôn tập, giải đáp, luyện thêm`

export const FAQ = [
  {
    question: 'Em mất gốc thì theo nổi không?',
    answer: 'Khóa bắt đầu bằng phần củng cố ngữ pháp rồi mới tăng dần độ khó. Ngọc Trâm vào học khi được 4,6 điểm, giữa kỳ 1 em ấy được 7.',
  },
  {
    question: 'Học online hay phải tới lớp?',
    answer: `Học online hoàn toàn. Lớp có ${WEEK}. Bạn ở nhà vẫn học được, không mất công đi lại buổi tối.`,
  },
  {
    question: `${formatPrice(COURSE.price)} gồm những gì?`,
    answer: `Học phí cả khóa gồm ${WEEK}. Bạn làm ${COURSE.examsPerWeek} đề ${COURSE.examSet} mỗi tuần và được giảng viên sửa, có hệ thống bài giảng, khoảng ${COURSE.sprintExams} đề nước rút, cùng tài khoản mở toàn bộ kho đề, từ vựng và bài đọc trên website.`,
  },
  {
    question: `Đề ${COURSE.examSet} là đề gì?`,
    answer: `${COURSE.examSet} là bộ đề ICE tự biên soạn và chỉ dùng trong lớp ICE. Mỗi tuần bạn làm ${COURSE.examsPerWeek} đề: một đề luyện, một đề khảo sát chất lượng.`,
  },
  {
    question: 'Để lại số điện thoại rồi sao nữa?',
    answer: 'ICE gọi lại, hỏi điểm hiện tại và mục tiêu của bạn để tư vấn. Để lại số không có nghĩa là phải đăng ký. Bạn quyết định học thì mới đóng học phí.',
  },
  {
    question: 'Chưa đăng ký khóa học thì dùng website được không?',
    answer: 'Được. Đề có chữ "Miễn phí" làm được ngay và có chấm điểm. Kho từ vựng, thẻ ôn tập, lộ trình và trợ lý hỏi đáp cũng miễn phí. Tạo tài khoản miễn phí thì đổi máy vẫn còn kết quả.',
  },
  {
    question: `Năm ${EXAM.year} thi trên giấy hay trên máy?`,
    answer: 'Bộ GD&ĐT chưa công bố phương án cuối cùng cho từng nơi thi. Cấu trúc đề giống nhau dù thi cách nào, và phòng thi thử của ICE giúp bạn quen luôn việc đọc và chọn đáp án trên máy.',
  },
]

/** Trang khóa học có thêm câu của phụ huynh, bỏ câu chỉ dành cho người dùng thử. */
export const COURSE_FAQ = [
  FAQ[0],
  FAQ[1],
  FAQ[2],
  FAQ[3],
  {
    question: 'Ba mẹ theo dõi con học bằng cách nào?',
    answer: 'Con mở mục Tài khoản và gửi ba mẹ một đường dẫn riêng. Ba mẹ bấm vào là thấy điểm từng đề, số ngày học và dạng bài còn yếu, không cần tài khoản hay mật khẩu.',
  },
  {
    question: 'Học bằng điện thoại được không?',
    answer: 'Được. Đề, từ vựng và bài đọc đều làm được trên điện thoại. Có máy tính thì nên thi thử trên máy tính để quen màn hình lớn.',
  },
  {
    question: 'Trợ lý AI có thay giảng viên không?',
    answer: 'Không. Trợ lý trả lời nhanh lúc bạn tự học ở nhà và vẫn có thể nhầm. Câu nào còn lấn cấn thì mang vào buổi extra class hỏi giảng viên.',
  },
  FAQ[4],
  FAQ[6],
]
