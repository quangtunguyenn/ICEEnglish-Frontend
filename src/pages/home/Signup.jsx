import { Mascot } from '../../components/Brand'
import { ConsultationForm } from '../../components/ConsultationForm'
import { Icon } from '../../components/Icon'
import { CONTACT, EXAM } from '../../config/site'
import { useNow } from '../../hooks/useNow'

export function Signup({ target }) {
  const now = useNow()
  const days = now === null ? null : Math.floor(Math.max(0, EXAM.startsAt - now) / 86400000)

  return (
    <section aria-labelledby="signup-title" className="on-navy relative scroll-mt-4 overflow-hidden bg-ice-navy pb-16 pt-14 text-white sm:pb-28 sm:pt-28" id="tu-van">
      <div aria-hidden="true" className="absolute inset-0 bg-[url(/brand/bubbles.svg)] bg-[length:22rem] opacity-[0.06] [mask-image:linear-gradient(65deg,#000,transparent_60%)]" />
      <div className="shell relative grid items-start gap-8 lg:grid-cols-[1fr_0.92fr] lg:gap-20">
        <div className="lg:sticky lg:top-24">
          <h2 className="display-2 text-white" id="signup-title">
            {days ? <>Còn {days} ngày.<br /></> : null}
            <span className="text-ice-gold">Còn lấn cấn thì hỏi ICE.</span>
          </h2>
          <p className="lead mt-5 max-w-lg text-white/85">
            Kể điểm hiện tại và mục tiêu, ICE nói thẳng em nên học gì trước. Hỏi xong chưa muốn học cũng không sao.
          </p>
          <ul className="mt-6 grid gap-1 sm:mt-8">
            {CONTACT.phones.map((phone) => (
              <li key={phone.tel}>
                <a className="inline-flex min-h-12 items-center gap-3 text-2xl font-extrabold hover:text-ice-gold" href={`tel:${phone.tel}`}>
                  <Icon className="text-ice-gold" name="phone" /> {phone.label}
                </a>
              </li>
            ))}
          </ul>
          <Mascot className="mt-10 hidden h-72 w-auto lg:block" pose="chitay" sizes="28rem" />
        </div>
        <div className="panel p-5 text-ice-text sm:p-8">
          <ConsultationForm target={target} />
        </div>
      </div>
    </section>
  )
}
