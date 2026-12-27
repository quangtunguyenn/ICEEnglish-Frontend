import { useState } from 'react'
import { ReserveForm, SeatSteps } from '../../components/campaign/ReserveForm'
import { Icon } from '../../components/Icon'
import { Mascot } from '../../components/Brand'
import { useSite } from '../../services/site'
import { getYouTubeId } from '../../utils/youtube'

/** Thi trọn đề rồi gặp thầy: bước nối giữa làm bài miễn phí và vào lớp. */
export function Weekend({ campaign }) {
  return (
    <section aria-labelledby="weekend-title" className="scroll-mt-4 py-14 sm:py-24" id="giu-cho">
      <div className="shell grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
        <div data-reveal>
          <h2 className="display-2" id="weekend-title">Thi thử cuối tuần, có thầy chữa</h2>
          <p className="lead mb-7 mt-4 max-w-xl">Đề thì ở đâu cũng có. Người chữa đúng câu em sai mới khó tìm. Thử một tuần, miễn phí.</p>
          <SeatSteps sessionAt={campaign.nextSessionAt} />
          <Mascot className="mt-8 hidden h-60 w-auto lg:block" pose="chitay" sizes="22rem" />
        </div>
        <div className="panel p-5 sm:p-8" data-reveal="0.1">
          <h3 className="text-2xl font-extrabold">Giữ chỗ của em</h3>
          <ReserveForm compact={false} />
        </div>
      </div>
    </section>
  )
}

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
      <span aria-hidden="true" className="absolute inset-0 bg-[url(/brand/bubbles.svg)] bg-[length:16rem] opacity-10" />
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
