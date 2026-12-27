import { Link } from 'react-router-dom'
import { Icon } from '../../components/Icon'
import { TOTAL_WORDS } from '../../content/vocabulary/topics'
import { EXAM } from '../../config/site'

const TOOLS = [
  { to: '/luyen-de', icon: 'paper', title: 'Đề có lời giải', text: 'Nộp là có điểm và gói ôn đúng chỗ em sai.' },
  { to: '/thi-thu', icon: 'clock', title: 'Phòng thi thử', text: `${EXAM.questions} câu, ${EXAM.minutes} phút, đồng hồ chạy như thi thật.` },
  { to: '/tu-vung', icon: 'cards', title: `${TOTAL_WORDS.toLocaleString('vi-VN')} từ theo chủ đề`, text: 'Có phát âm, ví dụ và thẻ lật.' },
  { to: '/on-tap', icon: 'refresh', title: 'Ôn đúng lúc sắp quên', text: 'Từ mới và câu sai tự quay lại hỏi em.' },
  { to: '/cach-lam-bai', icon: 'target', title: 'Cách làm từng dạng', text: 'Các bước, ví dụ và bẫy hay gặp.' },
  { to: '/lo-trinh', icon: 'flag', title: 'Lộ trình tới ngày thi', text: 'Chọn mục tiêu, xem mỗi tuần nên học gì.' },
]

export function FreeTools() {
  return (
    <section aria-labelledby="tools-title" className="py-14 sm:py-24">
      <div className="shell">
        <h2 className="display-2 max-w-2xl" data-reveal id="tools-title">Từ đây tới thứ Hai sau, em tự học bằng mấy món này</h2>
        <p className="lead mt-4 max-w-2xl" data-reveal>Miễn phí hết. Không cần tài khoản để bắt đầu.</p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {TOOLS.map((tool) => (
            <li key={tool.to}>
              <Link className="panel group flex h-full items-center gap-4 p-4 transition-transform hover:-translate-y-0.5 sm:p-6" to={tool.to}>
                <span className="grid size-13 shrink-0 place-items-center rounded-full bg-ice-gold-100 text-ice-navy transition-colors group-hover:bg-ice-gold"><Icon name={tool.icon} size="1.5rem" /></span>
                <span><span className="block text-lg font-bold leading-snug text-ice-navy">{tool.title}</span><span className="leading-snug">{tool.text}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
