import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCover, getPostcard } from '../../content/reading/stops'
import { formatKm, getMinutes, LEVELS, readingPath, STATIONS } from '../../study/reading'
import { canListen, speak } from '../../utils/speech'
import { Stars } from '../climb/ClimbBits'
import { Icon } from '../Icon'

/** Ảnh bìa của bài đọc, có bản nhỏ cho điện thoại. */
export function Cover({ id, sizes = '20rem', eager = false, className = '' }) {
  const cover = getCover(id)
  return (
    <img
      alt={cover?.alt ?? ''}
      className={`object-cover ${className}`}
      decoding="async"
      fetchPriority={eager ? 'high' : undefined}
      height="600"
      loading={eager ? 'eager' : 'lazy'}
      sizes={sizes}
      src={`/bai-doc/${id}-480.webp`}
      srcSet={`/bai-doc/${id}-480.webp 480w, /bai-doc/${id}.webp 960w`}
      width="960"
    />
  )
}

const CREDIT_LINK = 'underline decoration-ice-line underline-offset-3 hover:text-ice-navy'

export function Credit({ photo, sample = false, className = '' }) {
  if (!photo) return null
  return (
    <p className={`text-sm text-ice-muted ${className}`}>
      {sample ? 'Ảnh minh họa' : 'Ảnh'}: <a className={CREDIT_LINK} href={photo.page} rel="noreferrer" target="_blank">{photo.by}</a>, {photo.url ? <a className={CREDIT_LINK} href={photo.url} rel="noreferrer" target="_blank">{photo.lic}</a> : photo.lic}, đã cắt cho vừa khung
    </p>
  )
}

const meta = (reading) => `${LEVELS[reading.level].label}, ${reading.questions} câu, khoảng ${getMinutes(reading)} phút`

/** Thẻ lớn: câu hỏi gây tò mò nằm ngay trên ảnh. */
export function StoryCard({ reading, reason, eager = false }) {
  return (
    <Link className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-panel transition-transform hover:-translate-y-1" to={readingPath(reading.id)}>
      <span className="relative block aspect-[16/11] overflow-hidden bg-ice-navy">
        <Cover className="size-full transition-transform duration-500 group-hover:scale-105" eager={eager} id={reading.id} sizes="(min-width: 64rem) 24rem, 82vw" />
        <span className="absolute inset-0 bg-linear-to-t from-ice-ink/95 via-ice-ink/45 to-ice-ink/0" />
        {reason && <span className="absolute left-4 top-4 rounded-lg bg-ice-gold px-2.5 py-1 text-sm font-bold text-ice-navy">{reason}</span>}
        <span className="absolute inset-x-0 bottom-0 p-4 text-xl font-bold leading-snug text-white sm:p-5">{reading.ask}</span>
      </span>
      <span className="flex flex-1 items-center gap-3 px-4 py-3.5 sm:px-5">
        <span className="min-w-0 flex-1">
          <span className="block font-bold leading-snug text-ice-navy" lang="en">{reading.title}</span>
          <span className="mt-0.5 block text-sm text-ice-muted">{meta(reading)}</span>
        </span>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ice-sky text-ice-navy transition-colors group-hover:bg-ice-gold"><Icon name="arrowRight" /></span>
      </span>
    </Link>
  )
}

/** Dòng nhỏ trong kho bài theo unit. */
export function ReadingRow({ reading, result }) {
  return (
    <Link className="panel group flex h-full items-stretch overflow-hidden transition-transform hover:-translate-y-1 sm:flex-col" to={readingPath(reading.id)}>
      <span className="relative block w-32 shrink-0 self-stretch overflow-hidden bg-ice-navy sm:aspect-[16/9] sm:w-full">
        <Cover className="absolute inset-0 size-full transition-transform duration-500 group-hover:scale-105" id={reading.id} sizes="(min-width: 40rem) 22rem, 8rem" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col p-4">
        <span className="flex items-center justify-between gap-2 text-sm font-semibold text-ice-muted">
          <span>{meta(reading)}</span>{result && <Stars count={result.s} size="0.95rem" />}
        </span>
        <span className="mt-1 block font-bold leading-snug text-ice-navy" lang="en">{reading.title}</span>
        <span className="mt-1 block text-[0.95rem] leading-snug">{reading.ask}</span>
      </span>
    </Link>
  )
}

/** Bưu thiếp mở to: ảnh, hai câu tiếng Anh, bản dịch ẩn sẵn. */
export function PostcardDialog({ id, onClose }) {
  const ref = useRef(null)
  const [translated, setTranslated] = useState(false)
  const card = getPostcard(id)
  const station = STATIONS.find((item) => item.id === id)
  useEffect(() => { ref.current?.showModal?.() }, [])
  return (
    <dialog aria-labelledby="postcard-title" className="m-auto w-[min(34rem,calc(100%-1.5rem))] overflow-hidden rounded-3xl bg-white p-0 shadow-2xl backdrop:bg-ice-ink/75" onClick={(event) => { if (event.target === ref.current) onClose() }} onClose={onClose} ref={ref}>
      <div className="animate-pop">
        <div className="relative">
          <img alt={card.photo.alt} className="aspect-[3/2] w-full object-cover" height="560" src={`/ga/${id}.webp`} width="840" />
          <p className="absolute left-4 top-4 rotate-[-5deg] rounded-xl border-3 border-ice-gold bg-ice-navy/85 px-3 py-1.5 text-center font-extrabold leading-tight text-ice-gold">Ga {station.name}<span className="block text-xs font-semibold">km {station.km.toLocaleString('vi-VN')}</span></p>
          <button aria-label="Đóng bưu thiếp" autoFocus className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-white/90 text-ice-navy hover:bg-white" onClick={onClose} type="button"><Icon name="close" size="1.4rem" /></button>
        </div>
        <div className="p-5 sm:p-7">
          <h2 className="text-xl font-extrabold" id="postcard-title">{card.title}</h2>
          <p className="mt-2 font-paper text-[1.15rem] leading-relaxed text-[#17171c]" lang="en">{card.english}</p>
          {translated && <p className="animate-fade mt-2 leading-relaxed">{card.vietnamese}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-x-5">
            {canListen() && <button className="link inline-flex min-h-11 items-center gap-2" onClick={() => speak(card.english)} type="button"><Icon name="sound" /> Nghe</button>}
            {!translated && <button className="link min-h-11" onClick={() => setTranslated(true)} type="button">Xem bản dịch</button>}
          </div>
          <Credit className="mt-2" photo={card.photo} sample={card.sample} />
        </div>
      </div>
    </dialog>
  )
}

/** Dải bưu thiếp các ga. Ga chưa tới thì chỉ thấy tên và quãng đường còn lại. */
export function Postcards({ journey }) {
  const [open, setOpen] = useState('')
  return (
    <>
      <ul aria-label="Bưu thiếp các ga" className="-mx-5 mt-5 flex snap-x gap-3 overflow-x-auto scroll-px-5 px-5 pb-3 sm:mx-0 sm:scroll-px-0 sm:px-0 lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible xl:grid-cols-7" tabIndex={0}>
        {STATIONS.slice(1).map((station) => {
          const reached = station.at <= journey.km
          const card = getPostcard(station.id)
          return (
            <li className="w-40 shrink-0 snap-start lg:w-auto" key={station.id}>
              {reached ? (
                <button className="group w-full rounded-2xl bg-white p-2 text-left shadow-panel transition-transform hover:-translate-y-1 hover:rotate-[-1deg]" onClick={() => setOpen(station.id)} type="button">
                  <img alt="" className="aspect-[3/2] w-full rounded-xl object-cover" height="280" loading="lazy" src={`/ga/${station.id}-480.webp`} width="420" />
                  <span className="block px-1.5 pb-1 pt-2"><span className="block font-bold leading-tight text-ice-navy">{station.name}</span><span className="block text-sm text-ice-muted">{card.title}</span></span>
                </button>
              ) : (
                <div className={`rounded-2xl border-2 border-dashed p-2 ${journey.next?.id === station.id ? 'border-ice-gold bg-ice-gold-50' : 'border-ice-line'}`}>
                  <span className="grid aspect-[3/2] place-items-center rounded-xl bg-ice-sky/70 text-ice-muted"><Icon name="lock" size="1.5rem" /></span>
                  <span className="block px-1.5 pb-1 pt-2"><span className="block font-bold leading-tight text-ice-navy">{station.name}</span><span className="block text-sm text-ice-muted">còn {formatKm(station.at - journey.km)}</span></span>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {open && <PostcardDialog id={open} onClose={() => setOpen('')} />}
    </>
  )
}

/** Đường ray thu nhỏ: đã qua ga nào, tàu đang ở đâu. */
export function RailLine({ journey, className = '' }) {
  return (
    <div aria-hidden="true" className={`relative h-9 ${className}`}>
      <span className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-ice-line" />
      <span className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-ice-gold transition-[width] duration-1000" style={{ width: `${journey.share * 100}%` }} />
      {STATIONS.filter((station) => Math.abs(station.at - journey.km) > 30).map((station) => <span className={`absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white ${station.at <= journey.km ? 'bg-ice-gold-600' : 'bg-[#a9bbe4]'}`} key={station.id} style={{ left: `${(station.at / STATIONS.at(-1).at) * 100}%` }} />)}
      <span className="absolute top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-xl bg-ice-navy text-white shadow-md transition-[left] duration-1000" style={{ left: `clamp(1.1rem, ${journey.share * 100}%, calc(100% - 1.1rem))` }}>
        <svg height="1.25rem" viewBox="0 0 24 24" width="1.25rem"><path d="M6 3.500h12a2 2 0 0 1 2 2V15a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5.500a2 2 0 0 1 2-2z" fill="#fbb726" /><path d="M6.500 6.500h11v5h-11z" fill="#09235c" /><circle cx="8" cy="15" fill="#09235c" r="1.300" /><circle cx="16" cy="15" fill="#09235c" r="1.300" /><path d="m7 18-2 3M17 18l2 3" stroke="#fbb726" strokeLinecap="round" strokeWidth="2" /></svg>
      </span>
    </div>
  )
}

export function ReasonList({ title, reasons, children }) {
  return (
    <section aria-labelledby="reason-title" className="mt-14">
      <h2 className="display-3" id="reason-title">{title}</h2>
      <ul className="mt-5 grid gap-x-8 gap-y-6 lg:grid-cols-3">
        {reasons.map(([name, text]) => <li className="border-t-4 border-ice-gold pt-4" key={name}><h3 className="text-lg font-bold">{name}</h3><p className="mt-1 leading-relaxed">{text}</p></li>)}
      </ul>
      <details className="group mt-6 max-w-3xl">
        <summary className="inline-flex min-h-11 list-none items-center gap-2 font-semibold text-ice-navy [&::-webkit-details-marker]:hidden">Nguồn ICE dựa vào <Icon className="transition-transform group-open:rotate-180" name="chevronDown" /></summary>
        {children}
      </details>
    </section>
  )
}

