import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { useSite } from '../../services/site'
import { getYouTubeId } from '../../utils/youtube'

/** Đoạn thầy chữa bài thật; chỉ hiện khi ICE đã dán đường dẫn, và chỉ tải trình phát khi em bấm xem. */
export function LessonVideo() {
  const { info } = useSite()
  const [playing, setPlaying] = useState(false)
  const url = info.campaign?.lessonVideo
  if (!url) return null
  const youtube = getYouTubeId(url)
  const boxClass = 'group relative grid aspect-video w-full place-items-center overflow-hidden rounded-3xl bg-ice-navy text-white'
  const cover = (
    <>
      <span aria-hidden="true" className="absolute inset-0 bg-bubbles bg-[length:16rem] opacity-10" />
      <span className="relative grid justify-items-center gap-3 text-lg font-bold">
        <span className="grid size-18 place-items-center rounded-full bg-ice-gold text-ice-navy transition-transform group-hover:scale-105"><Icon name="play" size="1.9rem" /></span>
        Xem thầy chữa một câu
      </span>
    </>
  )
  return (
    <section aria-labelledby="lesson-title" className="bg-white py-14 sm:py-24">
      <div className="shell grid items-center gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div data-reveal>
          <h2 className="display-2" id="lesson-title">Thầy chữa bài như thế này</h2>
          <p className="lead mt-4 max-w-md">Một đoạn ngắn cắt từ buổi chữa đề. Xem rồi hẵng quyết định có hợp với em không.</p>
        </div>
        {playing && youtube
          ? <iframe allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="aspect-video w-full rounded-3xl" src={`https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1&rel=0`} title="Thầy ICE chữa đề" />
          : youtube ? <button className={boxClass} onClick={() => setPlaying(true)} type="button">{cover}</button>
            : <a className={boxClass} href={url} rel="noreferrer" target="_blank">{cover}</a>}
      </div>
    </section>
  )
}
