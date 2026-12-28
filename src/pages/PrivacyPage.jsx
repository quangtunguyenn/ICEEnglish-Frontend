import { CONTACT } from '../config/site'
import { useSite } from '../services/site'

const UPDATED = '27/12/2026'

const SECTIONS = [
  {
    title: 'ICE lưu những gì',
    items: [
      'Làm bài của tuần: máy chủ chỉ nhận mã ngẫu nhiên của trình duyệt, tên trường bạn chọn, đáp án và thời gian làm. Không có tên, không có số điện thoại. Câu bạn gửi cho thầy cũng gắn với mã đó.',
      'Giữ chỗ thi thử và xem buổi chữa đề: tên gọi, số Zalo, trường, điểm bài vừa làm.',
      'Xin tư vấn hoặc ghi danh: họ tên, số điện thoại, email nếu bạn điền, năm sinh, điểm mục tiêu và trạng thái học phí.',
      'Tạo tài khoản: họ tên, email, mật khẩu đã mã hóa một chiều, và dữ liệu học của bạn (từ đã lưu, câu sai, lịch sử làm bài, lộ trình) để đổi máy không mất.',
      'Học viên của lớp: thêm thông tin dự thi thử (số báo danh, ngày sinh, giới tính), bài làm và điểm.',
      'Trên máy của bạn: phiên đăng nhập, bài làm dở, sổ từ và sổ câu sai. Xóa dữ liệu trình duyệt là mất.',
    ],
  },
  {
    title: 'Dùng để làm gì',
    items: [
      'Chấm bài, nhắc lịch ôn, xếp chỗ, gọi hoặc nhắn đúng việc bạn đã nhờ.',
      'Bảng thi đua giữa các trường chỉ đếm số bạn tham gia, không hiện tên và điểm của ai.',
      'Email chỉ dùng để đăng nhập, lấy lại mật khẩu và báo tình trạng ghi danh. Thư tóm tắt hằng tuần chỉ gửi khi bạn tự bật, bấm một lần là tắt.',
      'ICE không bán và không trao đổi thông tin của bạn với bên quảng cáo.',
    ],
  },
  {
    title: 'Trợ lý AI',
    items: [
      'Câu bạn hỏi được gửi tới dịch vụ AI của Cloudflare để tạo câu trả lời. ICE không lưu nội dung đó. Lịch sử chat chỉ nằm trong thẻ trình duyệt bạn đang mở.',
      'Số điện thoại và email bạn lỡ gõ vào sẽ được che trước khi gửi đi. Đừng gửi mật khẩu hay chuyện riêng vào khung chat.',
    ],
  },
  {
    title: 'Ai xem được, giữ bao lâu',
    items: [
      'Chỉ người phụ trách của ICE xem được thông tin liên lạc và điểm của bạn. Phụ huynh xem được báo cáo học tập khi bạn tự gửi đường dẫn; bạn đổi hoặc tắt đường dẫn đó lúc nào cũng được.',
      'Dữ liệu nằm trên máy chủ tại Singapore, đường truyền được mã hóa. Các bên giúp website chạy: Cloudflare (trang web và AI), Render và Neon (máy chủ, dữ liệu), Resend (gửi email), Cloudinary (lưu ảnh của website).',
      'Thông tin giữ chỗ tự xóa sau 270 ngày, bài làm của khách sau 180 ngày. Thông tin xin tư vấn, ghi danh và tài khoản giữ tới khi bạn xóa hoặc nhờ ICE xóa.',
      'Phiếu điểm gửi ba mẹ nằm trọn trong đường dẫn, ICE không giữ bản nào.',
      'Điểm và lời kể của học viên chỉ được đăng công khai khi bạn đó đồng ý.',
    ],
  },
  {
    title: 'Quyền của bạn',
    items: [
      'Bạn tự hủy chỗ đã giữ ngay trên trang vé, tự xóa tài khoản trong mục Tài khoản, hoặc gọi ICE để xem, sửa, xóa thông tin và ngừng nhận cuộc gọi.',
      'Bạn chưa đủ 18 tuổi thì hỏi ba mẹ trước khi để lại số. Phụ huynh cũng có thể yêu cầu xóa thông tin của con.',
    ],
  },
]

export function PrivacyPage() {
  const { info } = useSite()
  return (
    <article className="shell max-w-3xl pb-20 pt-8 sm:pb-28 sm:pt-14">
      <h1 className="display-2">Chính sách bảo mật</h1>
      <p className="lead mt-4">ICE English giữ thông tin của bạn như thế nào, nói ngắn gọn. Cập nhật {UPDATED}.</p>
      {SECTIONS.map((section) => (
        <section className="mt-10" key={section.title}>
          <h2 className="text-2xl font-extrabold">{section.title}</h2>
          <ul className="mt-4 grid list-disc gap-2.5 pl-5 leading-relaxed marker:text-ice-gold-600">
            {section.items.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>
      ))}
      <section className="mt-10">
        <h2 className="text-2xl font-extrabold">Liên hệ</h2>
        <p className="mt-4 leading-relaxed">
          Gọi <a className="link whitespace-nowrap" href={`tel:${CONTACT.phones[0].tel}`}>{CONTACT.phones[0].label}</a>{info.zalo ? ' hoặc nhắn Zalo của ICE' : ''}{info.legalName && `. Đơn vị chịu trách nhiệm: ${info.legalName}`}.
        </p>
      </section>
    </article>
  )
}
