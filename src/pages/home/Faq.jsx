import { Icon } from '../../components/Icon'
import { COURSE, EXAM, formatPrice } from '../../config/site'

export const FAQ = [
  {
    question: 'Em mất gốc thì theo nổi không?',
    answer: 'Khóa bắt đầu bằng phần củng cố ngữ pháp rồi mới tăng dần độ khó. Ngọc Trâm vào học khi được 4,6 điểm, giữa kỳ 1 em ấy được 7.',
  },
  {
    question: 'Học online hay phải tới lớp?',
    answer: `Mỗi tuần có ${COURSE.sessionsPerWeek} buổi chữa đề online cùng giảng viên, đề và bài tập làm trên website. Nếu bạn ở Bình Dương và muốn học trực tiếp, nói với ICE khi được gọi lại để hỏi lớp phù hợp.`,
  },
  {
    question: `${formatPrice(COURSE.price)} gồm những gì?`,
    answer: `Mỗi tuần ${COURSE.examsPerWeek} đề và ${COURSE.sessionsPerWeek} buổi chữa đề, 1 đề đánh giá năng lực thường xuyên, khoảng ${COURSE.sprintExams} đề nước rút, cùng tài khoản mở toàn bộ kho đề, phòng thi thử, từ vựng và bài đọc.`,
  },
  {
    question: 'Để lại số điện thoại rồi sao nữa?',
    answer: 'ICE gọi lại, hỏi điểm hiện tại và mục tiêu của bạn để tư vấn. Bạn quyết định học thì ICE mới cấp tài khoản học viên. Để lại số không có nghĩa là phải đăng ký.',
  },
  {
    question: 'Chưa đăng ký thì dùng website được không?',
    answer: 'Được. Đề có chữ "Miễn phí" làm được ngay, có chấm điểm. Từ vựng và bài đọc cũng có phần mở sẵn cho mọi người.',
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
  {
    question: 'Ba mẹ theo dõi con học bằng cách nào?',
    answer: 'Điểm từng đề, lịch sử làm bài và dạng bài còn yếu đều lưu trong tài khoản của con. Ba mẹ mở xem cùng con lúc nào cũng được, hoặc gọi ICE để hỏi thêm.',
  },
  {
    question: 'Học bằng điện thoại được không?',
    answer: 'Được. Đề, từ vựng và bài đọc đều làm được trên điện thoại. Có máy tính thì nên thi thử trên máy tính để quen màn hình lớn.',
  },
  FAQ[2],
  FAQ[3],
  FAQ[5],
]

export function Faq({ items = FAQ, title = 'Hỏi nhanh, đáp thật' }) {
  return (
    <section aria-labelledby="faq-title" className="bg-white pb-18 sm:pb-32">
      <div className="shell grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
        <h2 className="display-2" id="faq-title">{title}</h2>
        <div className="border-t-2 border-ice-navy">
          {items.map((item) => (
            <details className="group border-b border-ice-line" key={item.question} name="faq">
              <summary className="flex min-h-17 list-none items-center justify-between gap-5 py-4 text-lg font-bold text-ice-navy hover:text-ice-blue [&::-webkit-details-marker]:hidden">
                {item.question}
                <span className="bubble group-open:border-ice-gold group-open:bg-ice-gold">
                  <Icon className="group-open:hidden" name="plus" size="1rem" strokeWidth={3} />
                  <Icon className="hidden group-open:block" name="minus" size="1rem" strokeWidth={3} />
                </span>
              </summary>
              <p className="max-w-2xl pb-6 pr-10 leading-relaxed">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
