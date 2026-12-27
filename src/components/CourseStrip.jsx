import { COURSE, formatPrice } from '../config/site'
import { Mascot } from './Brand'
import { Button } from './ui'

/** Dải mời học cuối các trang công cụ, chỉ hiện với khách. */
export function CourseStrip({ title = 'Tự làm thì biết sai. Có người chữa thì hết sai.' }) {
  return (
    <aside aria-label={COURSE.name} className="on-navy relative mt-12 overflow-hidden rounded-3xl bg-ice-navy p-6 text-white sm:p-9">
      <div className="relative z-10 sm:max-w-[66%]">
        <h2 className="display-3 text-white">{title}</h2>
        <p className="mt-3 leading-relaxed text-white/85">
          {COURSE.name} {formatPrice(COURSE.price)} tới ngày thi: mỗi tuần {COURSE.examsPerWeek} đề được giảng viên chữa và {COURSE.extraClassesPerWeek} buổi extra class, tất cả online.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button to="/giu-cho">Học thử một buổi miễn phí</Button>
          <Button to={COURSE.path} variant="line">Xem khóa học</Button>
        </div>
      </div>
      <Mascot className="absolute -bottom-4 right-4 hidden h-52 w-auto sm:block" pose="chitay" sizes="20rem" />
    </aside>
  )
}
