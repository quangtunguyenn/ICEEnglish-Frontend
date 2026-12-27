import { WavingMascot } from '../components/Brand'
import { Icon } from '../components/Icon'
import { Bubble, Button, FoldEdge } from '../components/ui'
import { CONTACT, COURSE } from '../config/site'
import { useMotion } from '../hooks/useMotion'

const VALUES = [
  {
    letter: 'I',
    name: 'Innovative',
    title: 'Liên tục cải tiến',
    text: 'Cải tiến công nghệ và hệ thống bài giảng không ngừng, để việc học mỗi ngày một rõ ràng, thuận tiện hơn.',
  },
  {
    letter: 'C',
    name: 'Creative',
    title: 'Sáng tạo trong cách học',
    text: 'Tìm cách dạy mới và khuyến khích tư duy khai phóng, để bạn hiểu và chủ động khám phá chứ không chỉ học thuộc.',
  },
  {
    letter: 'E',
    name: 'Effective',
    title: 'Hiệu quả thực chất',
    text: 'Đo bằng giá trị mang đến cho học sinh: kiến thức vững hơn, kỹ năng tốt hơn, và bạn nhìn thấy mình tiến bộ.',
  },
]

function animateAbout({ gsap, scope }) {
  gsap.from('[data-value-letter]', {
    scale: 0,
    rotate: -90,
    stagger: 0.18,
    ease: 'back.out(1.6)',
    duration: 0.8,
    scrollTrigger: { trigger: scope.querySelector('[data-values]'), start: 'top 70%', once: true },
  })
}

export function AboutPage() {
  const pageRef = useMotion(animateAbout)
  return (
    <div className="overflow-x-clip" ref={pageRef}>
      <section className="on-navy relative overflow-hidden bg-ice-navy text-white">
        <div aria-hidden="true" className="absolute inset-0 bg-[url(/brand/bubbles.svg)] bg-[length:22rem] opacity-[0.07] [mask-image:linear-gradient(115deg,transparent_38%,#000)]" />
        <div className="shell relative grid items-center gap-8 pb-[clamp(6rem,11vw,10rem)] pt-8 sm:pt-14 lg:grid-cols-[1.25fr_0.75fr] lg:gap-14">
          <div>
            <h1 className="display-1 text-white">Để bạn bước vào phòng thi <span className="text-ice-gold">mà không run.</span></h1>
            <p className="lead mt-6 max-w-xl text-white/85">
              ICE English là tổ chức giáo dục được lập ra để giúp thí sinh THPT có hành trang vững vàng về kiến thức và
              tâm lý trước kỳ thi thật, bắt đầu từ học sinh Bình Dương.
            </p>
          </div>
          <WavingMascot className="mx-auto w-[min(78%,24rem)] lg:w-full" />
        </div>
        <FoldEdge className="text-white" />
      </section>

      <section aria-labelledby="values-title" className="bg-white py-14 sm:py-24" data-values>
        <div className="shell">
          <h2 className="display-2" data-reveal id="values-title">ICE là ba chữ này</h2>
          <ol className="mt-9 grid gap-10 sm:mt-14 lg:grid-cols-3 lg:gap-14">
            {VALUES.map((value) => (
              <li className="grid grid-cols-[auto_1fr] items-start gap-x-5 lg:block" key={value.letter}>
                <span className="block" data-value-letter><Bubble on="gold" size="clamp(4rem,9vw,7rem)"><strong>{value.letter}</strong></Bubble></span>
                <div className="lg:mt-6">
                  <p className="font-semibold text-ice-blue" lang="en">{value.name}</p>
                  <h3 className="text-2xl font-extrabold">{value.title}</h3>
                  <p className="mt-2 leading-relaxed">{value.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="promise-title" className="py-16 sm:py-28">
        <div className="shell grid gap-10 lg:grid-cols-2 lg:gap-20">
          <div data-reveal>
            <h2 className="display-2" id="promise-title">Mỗi bạn một điểm xuất phát</h2>
            <p className="lead mt-5">
              ICE lấy học sinh làm trung tâm. Bạn 4 điểm và bạn 8 điểm cần hai cách học khác nhau, nên việc đầu tiên khi
              bạn tìm tới là hỏi điểm hiện tại và mục tiêu, chưa phải bán khóa học.
            </p>
            <p className="lead mt-4">
              ICE cam kết mang đến trải nghiệm học tập trọn vẹn: kiến thức, công cụ luyện tập, và luôn cho bạn nhìn lại
              được tiến bộ của mình.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button to={COURSE.path}>Xem {COURSE.name}</Button>
              <Button to="/vinh-danh" variant="white">Kết quả học viên</Button>
            </div>
          </div>
          <address className="panel self-start p-6 not-italic sm:p-9" data-reveal="0.1">
            <h2 className="text-2xl font-extrabold">Gặp ICE ở đâu?</h2>
            <ul className="mt-5 grid gap-1">
              {CONTACT.phones.map((phone) => (
                <li key={phone.tel}><a className="inline-flex min-h-12 items-center gap-3 text-xl font-extrabold text-ice-navy hover:text-ice-blue" href={`tel:${phone.tel}`}><Icon className="text-ice-gold-700" name="phone" /> {phone.label}</a></li>
              ))}
              <li><a className="inline-flex min-h-12 items-center gap-3 font-semibold text-ice-navy hover:text-ice-blue" href={`mailto:${CONTACT.email}`}><Icon className="text-ice-gold-700" name="mail" /> {CONTACT.email}</a></li>
              {CONTACT.address && <li className="flex min-h-12 items-center gap-3"><Icon className="text-ice-gold-700" name="pin" /> {CONTACT.address}</li>}
            </ul>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button href={CONTACT.facebook} rel="noreferrer" size="sm" target="_blank" variant="white">Facebook</Button>
              <Button href={CONTACT.tiktok} rel="noreferrer" size="sm" target="_blank" variant="white">TikTok</Button>
              {CONTACT.zalo && <Button href={CONTACT.zalo} rel="noreferrer" size="sm" target="_blank" variant="white">Zalo</Button>}
              <Button size="sm" to="/#tu-van" variant="navy">Để ICE gọi lại</Button>
            </div>
          </address>
        </div>
      </section>
    </div>
  )
}
