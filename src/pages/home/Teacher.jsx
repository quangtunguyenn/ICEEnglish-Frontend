import { useSite } from '../../services/site'

/** Chỉ hiện khi quản trị viên đã điền giảng viên trong mục Cài đặt website. */
export function Teacher() {
  const { info: { teacher }, teacherPhoto } = useSite()
  if (!teacher?.name) return null
  return (
    <section aria-labelledby="teacher-title" className="shell grid items-center gap-8 py-16 sm:grid-cols-[auto_1fr] sm:gap-14 sm:py-24" data-reveal>
      {teacherPhoto && <img alt={teacher.name} className="size-56 rounded-3xl object-cover sm:size-72" height="576" loading="lazy" src={teacherPhoto} width="576" />}
      <div>
        <h2 className="display-2" id="teacher-title">Người chữa bài cho em: {teacher.name}</h2>
        {teacher.bio && <p className="lead mt-4 max-w-2xl whitespace-pre-line">{teacher.bio}</p>}
      </div>
    </section>
  )
}
