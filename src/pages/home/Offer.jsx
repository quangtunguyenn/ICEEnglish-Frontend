import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { Bubble, Button } from '../../components/ui'
import { CONTACT, countExtraClasses, COURSE, EXAM, formatPrice } from '../../config/site'
import { useNow } from '../../hooks/useNow'
import { track } from '../../services/analytics'
import { useSite } from '../../services/site'
import { shareLink } from '../../utils/share'

export const COURSE_STAGES = [
  { title: 'Củng cố ngữ pháp', text: 'Lấp chỗ hổng căn bản trước khi vào đề.' },
  { title: 'Rèn luyện không giới hạn', text: 'Luyện từng dạng bài trên website, lúc nào cũng làm được.' },
  { title: 'Giải đề xuyên suốt', text: `Mỗi tuần ${COURSE.examsPerWeek} đề ${COURSE.examSet}, giảng viên ICE chữa.` },
  { title: 'Tăng tốc đúng thời điểm', text: `Khoảng ${COURSE.sprintExams} đề nước rút, có đề từ các Sở GD&ĐT.` },
]

const COURSE_INCLUDES = [
  `${COURSE.examsPerWeek} đề ${COURSE.examSet} mỗi tuần, được giảng viên ICE chữa online`,
  `${COURSE.extraClassesPerWeek} buổi extra class online mỗi tuần: củng cố, giải đáp, mở rộng`,
  `Khoảng ${COURSE.sprintExams} đề nước rút, có đề từ các Sở GD&ĐT`,
  'Hệ thống bài giảng, kho đề, từ vựng và bài đọc trên website',
]

/** Chia học phí theo số buổi extra class còn lại, tính từ hôm nay; chưa tính các đề được chữa. */
function PricePerClass() {
  const now = useNow()
  const { info } = useSite()
  const classes = now === null ? 0 : countExtraClasses(now)
  // Chưa công bố ngày khai giảng thì chưa biết còn bao nhiêu buổi, nên không chia tiền theo buổi.
  if (classes < 12 || !info.openingDate) return <p className="mt-3 min-h-12">Đóng một lần, học tới ngày thi.</p>
  const each = Math.ceil(COURSE.price / classes / 1000) * 1000
  return <p className="mt-3 min-h-12">Đóng một lần, học tới ngày thi. Vào tuần này còn khoảng {classes} buổi extra class, chưa tới {formatPrice(each)} một buổi, chưa kể các đề được chữa.</p>
}

export function CoursePriceCard({ children }) {
  const { info } = useSite()
  const details = [['Lịch học', info.schedule], ['Khai giảng', info.openingDate], ['Học thử', info.trial], ['Hoàn học phí', info.refund]].filter(([, value]) => value)
  return (
    <div className="relative">
      <div aria-hidden="true" className="sheet absolute inset-0 -rotate-2 bg-ice-gold-200" />
      <div className="sheet px-6 py-7 text-ice-text sm:p-9">
        <p className="text-lg font-bold">{COURSE.name}</p>
        <p className="mt-3 text-[clamp(2.9rem,1.9rem+4vw,4.2rem)] font-extrabold leading-none tracking-tight text-ice-navy">{formatPrice(COURSE.price)}</p>
        <PricePerClass />
        <ul className="mt-6 grid gap-3.5 border-t-2 border-dashed border-ice-line pt-6">
          {COURSE_INCLUDES.map((item) => (
            <li className="flex gap-3 font-medium leading-snug" key={item}>
              <Bubble className="mt-[-0.1rem]" on="navy" size="1.6rem"><Icon name="check" size="0.9rem" strokeWidth={3.5} /></Bubble> {item}
            </li>
          ))}
        </ul>
        {details.length > 0 && (
          <dl className="mt-6 grid gap-2 border-t-2 border-dashed border-ice-line pt-6">
            {details.map(([label, value]) => (
              <div className="flex justify-between gap-4" key={label}><dt className="shrink-0">{label}</dt><dd className="text-right font-bold text-ice-navy">{value}</dd></div>
            ))}
          </dl>
        )}
        {info.notice && <p className="mt-5 rounded-xl bg-ice-gold-100 px-4 py-3 font-semibold text-ice-navy">{info.notice}</p>}
        <div className="mt-7 grid gap-3">{children}</div>
        <p className="mt-4 text-center text-[0.95rem] text-ice-muted">Bấm ghi danh chưa mất tiền. Còn lấn cấn thì hỏi ICE trước khi đóng học phí.</p>
      </div>
    </div>
  )
}

export const JoinButton = ({ children = 'Ghi danh Masterclass', ...props }) => (
  <Button onClick={() => track('join_tapped')} size="lg" to="/ghi-danh" {...props}>{children}</Button>
)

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
        <p className="text-xl font-bold text-ice-navy">Ngày thi {EXAM.dateLabel} <span className="font-medium">(dự kiến)</span></p>
      </li>
    </ol>
  )
}

export function Offer() {
  return (
    <section aria-labelledby="offer-title" className="bg-white py-16 sm:py-28" id="khoa-hoc">
      <div className="shell grid items-start gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
        <div>
          <div data-reveal>
            <h2 className="display-2" id="offer-title">Tuần nào cũng thi, tuần nào cũng được chữa</h2>
            <p className="lead mt-4 max-w-xl">
              Tuần nào cũng thi thử, thì ngày thi thật chỉ là một tuần bình thường.
            </p>
          </div>
          <div className="mt-10" data-reveal><CourseRoadmap /></div>
        </div>
        <div data-reveal="0.1">
          <CoursePriceCard>
            <JoinButton />
            <Button to={COURSE.path} variant="white">Xem một tuần học có gì</Button>
          </CoursePriceCard>
        </div>
      </div>
    </section>
  )
}

const PARENT_MESSAGE = `Ba mẹ ơi, con muốn học lớp tiếng Anh này để thi THPT ${EXAM.year}: ${COURSE.name}, học phí ${formatPrice(COURSE.price)} tới ngày thi. Mỗi tuần ${COURSE.examsPerWeek} đề được chữa và ${COURSE.extraClassesPerWeek} buổi học thêm online. Ba mẹ xem giúp con nha!`

/** Học sinh thường phải xin ba mẹ: soạn sẵn tin nhắn để gửi đi trong một chạm. */
export function AskParents({ tone = 'mist' }) {
  const [status, setStatus] = useState('')

  async function share() {
    const url = `${window.location.origin}/phu-huynh`
    track('parent_share_clicked')
    const result = await shareLink({ title: COURSE.name, text: PARENT_MESSAGE, url })
    if (result === 'copied') setStatus('Đã chép tin nhắn, dán vào Zalo gửi ba mẹ nhé.')
    if (result === 'failed') setStatus(`Máy không cho chép tự động. Em gửi ba mẹ đường dẫn này: ${url}`)
  }

  return (
    <section aria-labelledby="parents-title" className={`py-16 sm:py-24 ${tone === 'white' ? 'bg-white' : ''}`}>
      <div className="shell grid items-center gap-8 lg:grid-cols-2 lg:gap-20">
        <div data-reveal>
          <h2 className="display-2" id="parents-title">Để em hỏi ba mẹ?<br />Tin nhắn đây.</h2>
          <p className="lead mt-4 max-w-md">Bấm một cái là gửi qua Zalo, kèm trang ICE viết riêng cho phụ huynh.</p>
          <Button className="mt-7" onClick={share} size="lg" variant="navy"><Icon name="share" /> Gửi cho ba mẹ</Button>
          <p aria-live="polite" className="font-semibold text-ice-right empty:hidden mt-4">{status}</p>
        </div>
        <div className="grid gap-4" data-reveal="0.1">
          <p className="ml-auto max-w-md rounded-3xl rounded-br-md bg-ice-blue px-5 py-4 leading-relaxed text-white sm:px-6 sm:py-5 sm:text-lg">{PARENT_MESSAGE}</p>
          <p className="max-w-md rounded-3xl rounded-bl-md bg-white px-5 py-4 leading-relaxed shadow-panel sm:px-6 sm:py-5 sm:text-lg">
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
