import { READINGS } from '../../content/reading/catalog'
import { getPicks } from '../../study/reading'
import { Icon } from '../Icon'
import { Button } from '../ui'
import { StoryCard } from './ReadingBits'

/** Ba chuyện lạ trên trang chủ: nhìn ảnh với câu đố là muốn bấm vào, khác hẳn một danh sách bài tập. */
export function StoryTeaser() {
  return (
    <section aria-labelledby="story-title" className="shell py-14 sm:py-20">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="max-w-2xl">
          <h2 className="display-2" id="story-title">Em tò mò chuyện nào?</h2>
          <p className="lead mt-3">{READINGS.length} chuyện thật, đi theo 10 chủ đề của sách Tiếng Anh 12. Đoán trước, đọc xong thì biết mình hay dính bẫy gì ở phần đọc hiểu.</p>
        </div>
        <Button to="/doc-hieu" variant="white">Xem cả {READINGS.length} chuyện <Icon name="arrowRight" /></Button>
      </div>
      <ul className="-mx-5 mt-7 flex snap-x gap-4 overflow-x-auto scroll-px-5 px-5 pb-3 *:w-[82%] *:max-w-sm *:shrink-0 *:snap-start lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-5 lg:overflow-visible lg:px-0 lg:*:w-auto lg:*:max-w-none">
        {getPicks(null).map(({ reading }) => <li key={reading.id}><StoryCard reading={reading} /></li>)}
      </ul>
    </section>
  )
}
