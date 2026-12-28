import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Mascot } from '../../components/Brand'
import { ReserveForm, SeatSteps } from '../../components/campaign/ReserveForm'
import { ConsultationForm } from '../../components/ConsultationForm'
import { Icon } from '../../components/Icon'
import { CONTACT, getDaysToExam } from '../../config/site'
import { useNow } from '../../hooks/useNow'

const TABS = [['thu', 'Học thử miễn phí'], ['hoi', 'Nhờ ICE tư vấn']]

/** Hai lối đi cuối trang: thử ngay, hoặc hỏi trước. Đường dẫn #tu-van mở sẵn phần hỏi. */
export function Join({ campaign, target }) {
  const now = useNow()
  const { hash, key } = useLocation()
  const [picked, setPicked] = useState(null)
  const days = now === null ? null : getDaysToExam(now)
  // Lần vẽ đầu luôn là học thử để khớp HTML dựng sẵn, vì máy chủ không biết phần sau dấu #.
  const active = picked?.key === key ? picked.tab : now !== null && hash === '#tu-van' ? 'hoi' : 'thu'

  return (
    <section aria-labelledby="join-title" className="on-navy relative overflow-hidden bg-ice-navy pb-16 pt-14 text-white sm:pb-28 sm:pt-28" id="giu-cho">
      <div aria-hidden="true" className="absolute inset-0 bg-bubbles bg-[length:22rem] opacity-[0.06] [mask-image:linear-gradient(65deg,#000,transparent_60%)]" />
      <div className="shell relative grid items-start gap-8 lg:grid-cols-[1fr_0.92fr] lg:gap-20">
        <div>
          <h2 className="display-2 text-white" id="join-title">{days ? <>Còn {days} ngày.<br /></> : null}<span className="text-ice-gold">Thử một buổi rồi hẵng quyết.</span></h2>
          <p className="lead mb-7 mt-5 max-w-lg text-white/85">Đề thì ở đâu cũng có. Người chữa đúng câu em sai mới khó tìm.</p>
          <SeatSteps sessionAt={campaign.nextSessionAt} />
          <p className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-1 text-white/85">
            Hoặc gọi thẳng:
            {CONTACT.phones.map((phone) => (
              <a className="inline-flex min-h-11 items-center gap-2 text-xl font-extrabold text-white hover:text-ice-gold" href={`tel:${phone.tel}`} key={phone.tel}><Icon className="text-ice-gold" name="phone" /> {phone.label}</a>
            ))}
          </p>
          <Mascot className="mt-8 hidden h-64 w-auto lg:block" pose="chitay" sizes="24rem" />
        </div>
        <div className="panel p-5 text-ice-text sm:p-8" id="tu-van">
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-ice-sky p-1.5" role="group">
            {TABS.map(([tab, label]) => (
              <button aria-pressed={active === tab} className={`min-h-12 rounded-xl px-1 font-bold leading-tight max-sm:text-[0.9rem] transition-colors ${active === tab ? 'bg-white text-ice-navy shadow-panel' : 'text-ice-muted hover:text-ice-navy'}`} key={tab} onClick={() => setPicked({ key, tab })} type="button">{label}</button>
            ))}
          </div>
          <div hidden={active !== 'thu'}>
            <h3 className="mt-6 text-2xl font-extrabold">Giữ chỗ học thử</h3>
            <ReserveForm compact={false} />
          </div>
          <div className="mt-6" hidden={active !== 'hoi'}><ConsultationForm target={target} /></div>
        </div>
      </div>
    </section>
  )
}
