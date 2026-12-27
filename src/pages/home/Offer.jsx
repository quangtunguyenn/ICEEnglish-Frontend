import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { Bubble, Button } from '../../components/ui'
import { CONTACT, COURSE, EXAM, formatPrice } from '../../config/site'
import { track } from '../../services/analytics'

export const COURSE_STAGES = [
  { title: 'Củng cố ngữ pháp', text: 'Lấp chỗ hổng căn bản trước khi vào đề.' },
  { title: 'Rèn luyện không giới hạn', text: 'Luyện từng dạng bài trên website, lúc nào cũng làm được.' },
  { title: 'Giải đề xuyên suốt', text: `Mỗi tuần ${COURSE.examsPerWeek} đề, có giảng viên chữa cùng.` },
  { title: 'Tăng tốc đúng thời điểm', text: `Khoảng ${COURSE.sprintExams} đề nước rút, có đề từ các Sở GD&ĐT.` },
]

export const COURSE_INCLUDES = [
  `${COURSE.examsPerWeek} đề luyện mới mỗi tuần`,
  `${COURSE.sessionsPerWeek} buổi chữa đề online mỗi tuần cùng giảng viên`,
  '1 đề đánh giá năng lực thường xuyên',
  `Khoảng ${COURSE.sprintExams} đề nước rút, có đề từ các Sở GD&ĐT`,
  'Toàn bộ kho đề, phòng thi thử, từ vựng và bài đọc trên website',
]

export function CoursePriceCard({ children }) {
  return (
    <div className="relative">
      <div aria-hidden="true" className="sheet absolute inset-0 -rotate-2 bg-ice-gold-200" />
      <div className="sheet px-6 py-7 sm:p-9">
        <p className="text-lg font-bold">{COURSE.name}</p>
        <p className="mt-3 text-[clamp(2.9rem,1.9rem+4vw,4.2rem)] font-extrabold leading-none tracking-tight">{formatPrice(COURSE.price)}</p>
        <p className="mt-3 text-ice-text">
          Học phí cả khóa. Chia cho {COURSE.sprintExams} đề nước rút là chưa tới 17.500đ một đề, rẻ hơn ly trà sữa.
        </p>
        <ul className="mt-6 grid gap-3.5 border-t-2 border-dashed border-ice-line pt-6">
          {COURSE_INCLUDES.map((item) => (
            <li className="flex gap-3 font-medium leading-snug" key={item}>
              <Bubble className="mt-[-0.1rem]" on="navy" size="1.6rem"><Icon name="check" size="0.9rem" strokeWidth={3.5} /></Bubble> {item}
            </li>
          ))}
        </ul>
        {(COURSE.schedule || COURSE.openingDate || COURSE.trial) && (
          <dl className="mt-6 grid gap-2 border-t-2 border-dashed border-ice-line pt-6">
            {[['Lịch học', COURSE.schedule], ['Khai giảng', COURSE.openingDate], ['Học thử', COURSE.trial]].filter(([, value]) => value).map(([label, value]) => (
              <div className="flex justify-between gap-4" key={label}><dt>{label}</dt><dd className="text-right font-bold">{value}</dd></div>
            ))}
          </dl>
        )}
        <div className="mt-7 grid gap-4">{children}</div>
      </div>
    </div>
  )
}

export function CourseRoadmap() {
  return (
    <ol className="relative grid gap-7" data-roadmap>
      <span aria-hidden="true" className="absolute bottom-3 left-[1.34rem] top-3 w-1 rounded-full bg-ice-line" />
      <span aria-hidden="true" className="absolute bottom-3 left-[1.34rem] top-3 w-1 origin-top rounded-full bg-ice-gold" data-roadmap-line />
      {COURSE_STAGES.map((stage, index) => (
        <li className="relative flex gap-5" key={stage.title}>
          <Bubble on="gold" size="2.9rem">{index + 1}</Bubble>
          <div>
            <h3 className="text-xl font-bold leading-snug">{stage.title}</h3>
            <p className="mt-1 leading-relaxed">{stage.text}</p>
          </div>
        </li>
      ))}
      <li className="relative flex items-center gap-5">
        <Bubble on="navy" size="2.9rem"><Icon name="flag" size="1.3rem" /></Bubble>
        <p className="text-xl font-bold text-ice-navy">Ngày thi {EXAM.dateLabel}</p>
      </li>
    </ol>
  )
}

export function Offer() {
  return (
    <section aria-labelledby="offer-title" className="py-16 sm:py-28" id="khoa-hoc">
      <div className="shell grid items-start gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
        <div>
          <div data-reveal>
            <h2 className="display-2" id="offer-title">{COURSE.name}: có người kèm tới ngày thi</h2>
            <p className="lead mt-4 max-w-xl">
              Tự làm đề thì biết mình sai. Có giảng viên chữa thì biết vì sao sai và lần sau làm thế nào.
            </p>
          </div>
          <div className="mt-10" data-reveal><CourseRoadmap /></div>
        </div>
        <div data-reveal="0.1">
          <CoursePriceCard>
            <Button size="lg" to="/#tu-van">Nhận tư vấn</Button>
            <Button to={COURSE.path} variant="white">Xem chi tiết khóa học</Button>
          </CoursePriceCard>
        </div>
      </div>
    </section>
  )
}

const PARENT_MESSAGE = `Ba mẹ ơi, con muốn học khóa tiếng Anh này để thi THPT ${EXAM.year}: ${COURSE.name}, học phí ${formatPrice(COURSE.price)} cả khóa, mỗi tuần ${COURSE.examsPerWeek} đề và ${COURSE.sessionsPerWeek} buổi chữa đề online. Ba mẹ xem giúp con nhé!`

/** Học sinh thường phải xin ba mẹ: soạn sẵn tin nhắn để gửi đi trong một chạm. */
export function AskParents({ tone = 'white' }) {
  const [status, setStatus] = useState('')

  async function share() {
    const url = `${window.location.origin}${COURSE.path}`
    track('parent_share_clicked')
    if (navigator.share) {
      try {
        await navigator.share({ title: COURSE.name, text: PARENT_MESSAGE, url })
        return
      } catch (error) {
        if (error?.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(`${PARENT_MESSAGE} ${url}`)
      setStatus('Đã chép tin nhắn, dán vào Zalo gửi ba mẹ nhé.')
    } catch {
      setStatus(`Máy không cho chép tự động. Bạn gửi ba mẹ đường dẫn này: ${url}`)
    }
  }

  return (
    <section aria-labelledby="parents-title" className={`py-16 sm:py-24 ${tone === 'white' ? 'bg-white' : ''}`}>
      <div className="shell grid items-center gap-8 lg:grid-cols-2 lg:gap-20">
        <div data-reveal>
          <h2 className="display-2" id="parents-title">Phải hỏi ba mẹ?<br />Tin nhắn đây.</h2>
          <p className="lead mt-4 max-w-md">Bấm một cái là gửi qua Zalo hay Messenger, kèm trang giới thiệu khóa học.</p>
          <Button className="mt-7" onClick={share} size="lg" variant="navy"><Icon name="share" /> Gửi cho ba mẹ</Button>
          <p aria-live="polite" className="font-semibold text-ice-right empty:hidden mt-4">{status}</p>
        </div>
        <div className="grid gap-4" data-reveal="0.1">
          <p className="ml-auto max-w-md rounded-3xl rounded-br-md bg-ice-blue px-5 py-4 leading-relaxed text-white sm:px-6 sm:py-5 sm:text-lg">{PARENT_MESSAGE}</p>
          <p className="max-w-md rounded-3xl rounded-bl-md px-5 py-4 leading-relaxed sm:px-6 sm:py-5 sm:text-lg">
            Ba mẹ muốn hỏi thêm thì gọi ICE:{' '}
            {CONTACT.phones.map((phone, index) => (
              <span key={phone.tel}>{index > 0 && ' hoặc '}<a className="link whitespace-nowrap" href={`tel:${phone.tel}`}>{phone.label}</a></span>
            ))}.
          </p>
        </div>
      </div>
    </section>
  )
}
