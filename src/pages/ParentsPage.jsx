import { Link } from 'react-router-dom'
import { ContactButtons } from '../components/account/ContactIce'
import { PARENT_FAQ } from '../components/account/parentFaq'
import { Mascot } from '../components/Brand'
import { Icon } from '../components/Icon'
import { Bubble, Button } from '../components/ui'
import { CLASS_WEEK, CONTACT, COURSE, EXAM, formatPrice } from '../config/site'
import { useSite } from '../services/site'
import { Faq } from './home/Faq'

const FOLLOW = [
  {
    icon: 'link',
    title: 'Đường dẫn báo cáo riêng',
    text: 'Con tạo trong mục Tài khoản rồi gửi anh chị. Mở ra là thấy ngày nào con có học, điểm từng đề trên website, dạng bài mạnh và yếu, số từ đã lưu.',
  },
  {
    icon: 'paper',
    title: `${COURSE.examsPerWeek} đề được sửa mỗi tuần`,
    text: 'Tuần nào con cũng có bài làm mới và bài sửa. Anh chị hỏi con tuần này được mấy điểm, sai ở đâu là nắm được ngay.',
  },
  {
    icon: 'phone',
    title: 'Gọi thẳng cho ICE',
    text: 'Anh chị thấy con học thất thường hoặc điểm đi xuống thì gọi hỏi ICE, đừng chờ tới sát ngày thi.',
  },
]

const KEPT = [
  'Họ tên, số điện thoại, email nếu có, để liên hệ và mở tài khoản.',
  'Bài làm, điểm và danh sách từ con đã lưu, để con ôn lại và để làm báo cáo.',
  'Báo cáo gửi anh chị không có email, số điện thoại hay câu con làm sai.',
  'Anh chị có thể yêu cầu xem, sửa hoặc xóa thông tin của con bất cứ lúc nào.',
]

function Hero({ zalo }) {
  return (
    <section className="shell grid items-center gap-8 pb-14 pt-8 sm:pb-20 sm:pt-14 lg:grid-cols-[1.3fr_0.7fr]">
      <div>
        <p className="text-lg font-semibold text-ice-gold-700">Dành cho phụ huynh</p>
        <h1 className="display-2 mt-2">Con học gì ở ICE và anh chị theo dõi bằng cách nào</h1>
        <p className="lead mt-4 max-w-2xl">
          {COURSE.name} là lớp online luyện thi tiếng Anh THPT {EXAM.year} cho học sinh lớp 12. Trang này nói rõ con làm gì mỗi tuần, học phí bao nhiêu và ICE giữ thông tin gì, để anh chị quyết định.
        </p>
        <ContactButtons className="mt-7" zalo={zalo} />
      </div>
      <Mascot className="mx-auto h-52 w-auto max-lg:hidden xl:h-64" eager pose="chao" sizes="24rem" />
    </section>
  )
}

function Week({ info }) {
  const steps = [...CLASS_WEEK.exams, { title: `${COURSE.extraClassesPerWeek} buổi ${CLASS_WEEK.extras.title.toLowerCase()}`, text: CLASS_WEEK.extras.text }]
  return (
    <section aria-labelledby="parent-week" className="bg-white py-14 sm:py-20">
      <div className="shell">
        <h2 className="display-2" id="parent-week">Mỗi tuần con làm gì</h2>
        <p className="lead mt-3 max-w-2xl">{COURSE.classesPerWeek} buổi, tất cả đều online. {COURSE.examSet} là bộ đề ICE tự biên soạn, trọn bộ chỉ có trong lớp.</p>
        <ol className="mt-8 grid gap-6 lg:grid-cols-3">
          {steps.map((step, index) => (
            <li className="flex gap-4" key={step.title}>
              <Bubble on="gold" size="2.6rem">{index + 1}</Bubble>
              <div><h3 className="text-xl font-bold leading-snug">{step.title}</h3><p className="mt-1 leading-relaxed">{step.text}</p></div>
            </li>
          ))}
        </ol>
        {info.schedule && <p className="mt-8 leading-relaxed"><strong className="text-ice-navy">Lịch học:</strong> {info.schedule}</p>}
        {info.openingDate && <p className="mt-2 leading-relaxed"><strong className="text-ice-navy">Khai giảng:</strong> {info.openingDate}</p>}
      </div>
    </section>
  )
}

function Follow() {
  return (
    <section aria-labelledby="parent-follow" className="shell py-14 sm:py-20">
      <h2 className="display-2" id="parent-follow">Anh chị theo dõi con ra sao</h2>
      <ul className="mt-8 grid gap-5 lg:grid-cols-3">
        {FOLLOW.map((item) => (
          <li className="panel p-6" key={item.title}>
            <Icon className="text-ice-gold-600" name={item.icon} size="1.8rem" />
            <h3 className="mt-3 text-xl font-bold leading-snug">{item.title}</h3>
            <p className="mt-2 leading-relaxed">{item.text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Honest() {
  return (
    <section aria-labelledby="parent-honest" className="on-navy bg-ice-navy py-14 text-white sm:py-20">
      <div className="shell max-w-4xl">
        <h2 className="display-2 text-white" id="parent-honest">Không ai hứa trước được điểm thi</h2>
        <p className="lead mt-4 text-white/85">
          ICE cũng không hứa. Điểm của con phụ thuộc vào mức hiện tại, thời gian còn lại và việc con có làm bài đều không.
        </p>
        <p className="lead mt-3 text-white/85">
          Phần ICE làm được là cho con làm đề đều mỗi tuần, sửa từng bài, giải đáp chỗ chưa hiểu và để anh chị thấy con đang tiến hay lùi. Kết quả của các bạn đã học nằm ở trang <Link className="font-semibold text-ice-gold underline underline-offset-4" to="/vinh-danh">Kết quả học viên</Link>.
        </p>
      </div>
    </section>
  )
}

function PriceAndTrial({ info }) {
  return (
    <section className="shell grid items-start gap-6 py-14 sm:py-20 lg:grid-cols-2">
      <div className="sheet p-6 sm:p-9">
        <h2 className="text-xl font-bold">Học phí</h2>
        <p className="mt-3 text-[clamp(2.4rem,1.7rem+3vw,3.6rem)] font-extrabold leading-none tracking-tight">{formatPrice(COURSE.price)}</p>
        <p className="mt-4 leading-relaxed text-ice-text">Đóng một lần, con học tới ngày thi {EXAM.dateLabel}. Ghi danh trên website chưa mất tiền, anh chị xem thông tin chuyển khoản rồi mới quyết định.</p>
        <Button className="mt-6" size="lg" to="/ghi-danh">Ghi danh cho con</Button>
      </div>
      <div className="panel p-6 sm:p-9">
        <h2 className="text-xl font-bold">Xem thử một buổi sửa đề, miễn phí</h2>
        {info.trial && <p className="mt-3 font-semibold text-ice-navy">{info.trial}</p>}
        <ol className="mt-4 grid gap-3 leading-relaxed">
          <li className="flex gap-3"><Bubble on="navy" size="1.8rem">1</Bubble> Gọi hoặc nhắn ICE, nói anh chị muốn xem thử một buổi sửa đề.</li>
          <li className="flex gap-3"><Bubble on="navy" size="1.8rem">2</Bubble> ICE báo giờ của buổi gần nhất và cách vào lớp online.</li>
          <li className="flex gap-3"><Bubble on="navy" size="1.8rem">3</Bubble> Anh chị ngồi xem cùng con, rồi hỏi con có hiểu và muốn học tiếp không.</li>
        </ol>
        <ContactButtons className="mt-6" zalo={info.zalo} />
      </div>
    </section>
  )
}

function People({ info, teacherPhoto }) {
  const { teacher } = info
  return (
    <section aria-labelledby="parent-people" className="bg-white py-14 sm:py-20">
      <div className="shell grid gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <h2 className="display-3" id="parent-people">Cần gì thì gọi ai</h2>
          <ul className="mt-5 grid gap-1">
            {CONTACT.phones.map((phone) => (
              <li key={phone.tel}><a className="inline-flex min-h-12 items-center gap-3 text-xl font-bold text-ice-navy hover:text-ice-blue" href={`tel:${phone.tel}`}><Icon className="text-ice-gold-600" name="phone" /> {phone.label}</a></li>
            ))}
            {info.zalo && <li><a className="inline-flex min-h-12 items-center gap-3 text-xl font-bold text-ice-navy hover:text-ice-blue" href={/^https:/.test(info.zalo) ? info.zalo : `https://zalo.me/${info.zalo}`} rel="noreferrer" target="_blank"><Icon className="text-ice-gold-600" name="chat" /> Zalo của ICE</a></li>}
          </ul>
          {info.address && <p className="mt-3 leading-relaxed"><strong className="text-ice-navy">Địa chỉ:</strong> {info.address}</p>}
          {teacher?.name && (
            <div className="mt-7 flex items-start gap-4 rounded-3xl bg-ice-mist p-5">
              {teacherPhoto && <img alt={`Ảnh ${teacher.name}`} className="size-20 shrink-0 rounded-2xl object-cover" height="80" loading="lazy" src={teacherPhoto} width="80" />}
              <div className="min-w-0"><h3 className="font-bold">Giảng viên: {teacher.name}</h3>{teacher.bio && <p className="mt-1 whitespace-pre-line leading-relaxed">{teacher.bio}</p>}</div>
            </div>
          )}
        </div>
        <div>
          <h2 className="display-3">ICE giữ thông tin gì của con</h2>
          <ul className="mt-5 grid list-disc gap-2.5 pl-5 leading-relaxed marker:text-ice-gold-600">{KEPT.map((item) => <li key={item}>{item}</li>)}</ul>
          <Link className="link mt-4 inline-flex min-h-11 items-center" to="/chinh-sach-bao-mat">Đọc chính sách bảo mật</Link>
        </div>
      </div>
    </section>
  )
}

/** Trang dựng sẵn HTML: thông tin từ mục Cài đặt chỉ thêm vào sau khi trang đã mở. */
export function ParentsPage() {
  const { info, teacherPhoto } = useSite()
  return (
    <>
      <Hero zalo={info.zalo} />
      <Week info={info} />
      <Follow />
      <Honest />
      <PriceAndTrial info={info} />
      <People info={info} teacherPhoto={teacherPhoto} />
      <Faq items={PARENT_FAQ} title="Anh chị hay hỏi" />
      <section className="shell py-14 text-center sm:py-20">
        <h2 className="display-2">Còn băn khoăn thì cứ hỏi trước</h2>
        <p className="lead mx-auto mt-3 max-w-xl">Hỏi xong chưa muốn học cũng không sao.</p>
        <ContactButtons className="mt-7 justify-center" zalo={info.zalo} />
        <Button className="mt-4" to="/ghi-danh">Ghi danh cho con</Button>
      </section>
    </>
  )
}
