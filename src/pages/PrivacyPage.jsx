import { CONTACT } from '../config/site'

const UPDATED = '27/12/2026'

const SECTIONS = [
  {
    title: 'ICE lưu những gì',
    items: [
      'Khi bạn xin tư vấn: họ tên, số điện thoại, năm sinh và điểm mục tiêu.',
      'Khi bạn là học viên: tài khoản, họ tên, thông tin dự thi thử (số báo danh, ngày sinh, giới tính), bài làm, điểm và danh sách từ bạn đã lưu.',
      'Khi bạn làm thử không cần tài khoản: câu trả lời và điểm của lần làm đó, không gắn với tên hay số điện thoại.',
      'Trên máy của bạn: phiên đăng nhập và bài đang làm dở, để tải lại trang không bị mất bài.',
    ],
  },
  {
    title: 'Dùng để làm gì',
    items: [
      'Gọi lại tư vấn đúng nhu cầu, chấm bài, lưu tiến bộ và hỗ trợ khi bạn gặp lỗi.',
      'ICE không bán và không trao đổi thông tin của bạn với bên quảng cáo.',
      'Nếu ICE bật công cụ đo lượt truy cập, công cụ đó chỉ nhận số liệu ẩn danh, không nhận tên, số điện thoại hay bài làm.',
    ],
  },
  {
    title: 'Ai xem được, lưu ở đâu',
    items: [
      'Chỉ người phụ trách của ICE được xem thông tin tư vấn và điểm của học viên.',
      'Dữ liệu nằm trên máy chủ đặt tại Singapore, đường truyền được mã hóa.',
      'Điểm và chia sẻ của học viên chỉ được đăng công khai khi bạn đó đồng ý.',
    ],
  },
  {
    title: 'Quyền của bạn',
    items: [
      'Bạn có thể yêu cầu xem, sửa, xóa thông tin hoặc ngừng nhận cuộc gọi bất cứ lúc nào.',
      'Bạn chưa đủ 18 tuổi thì nên hỏi ba mẹ trước khi để lại số. Phụ huynh cũng có thể yêu cầu xóa thông tin của con.',
    ],
  },
]

export function PrivacyPage() {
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
          Gọi <a className="link whitespace-nowrap" href={`tel:${CONTACT.phones[0].tel}`}>{CONTACT.phones[0].label}</a> hoặc
          viết tới <a className="link" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>{CONTACT.legalName && `, đơn vị chịu trách nhiệm: ${CONTACT.legalName}`}.
        </p>
      </section>
    </article>
  )
}
