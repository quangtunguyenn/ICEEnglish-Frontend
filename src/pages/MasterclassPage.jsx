import { Mascot } from '../components/Brand'
import { Icon } from '../components/Icon'
import { animateScoreRails } from '../components/ScoreRail'
import { Bubble, Button, FoldEdge } from '../components/ui'
import { CLASS_WEEK, COURSE, EXAM } from '../config/site'
import { COURSE_FAQ } from '../config/faq'
import { useSite } from '../services/site'
import { useMotion } from '../hooks/useMotion'
import { Faq } from './home/Faq'
import { AskParents, COURSE_STAGES, CoursePriceCard, CourseRoadmap, JoinButton } from './home/Offer'
import { Results } from './home/Results'
import { Signup } from './home/Signup'
import { StartDate } from './home/StartDate'
import { LessonVideo } from './home/Weekend'

// Trích đoạn minh họa cho ba buổi extra class; mẹo trong đó là mẹo làm bài thật.
const SESSIONS = [
  { type: 'Củng cố', ask: 'Câu 17 sao chọn led mà không phải leading?', reply: 'Buổi học được dẫn dắt, nên là bị động: which is led.' },
  { type: 'Giải đáp', ask: 'Làm sao nhận ra câu mở đoạn?', reply: 'Bỏ các câu có However, This, They. Câu còn lại thường là câu mở.' },
  { type: 'Mở rộng', ask: 'Câu suy luận em toàn sai.', reply: 'Đáp án đúng luôn có dẫn chứng trong bài. Chỉ được dòng nào thì mới chọn.' },
]

const COMPARISON = [
  ['Đề luyện và đề thi thử', 'Các đề mở miễn phí', 'Mở toàn bộ kho đề'],
  ['Chấm điểm ngay khi nộp', true, true],
  ['Gói ôn sau đề, sổ câu sai, 1.240 từ', true, true],
  ['Đề ACA do ICE biên soạn', false, `${COURSE.examsPerWeek} đề mỗi tuần`],
  ['Giảng viên chữa đề online', '1 buổi học thử', 'Mỗi tuần'],
  ['Extra class online', false, `${COURSE.extraClassesPerWeek} buổi mỗi tuần`],
  ['Hệ thống bài giảng, bài tập về nhà', false, true],
  ['Đề nước rút trước ngày thi', false, `Khoảng ${COURSE.sprintExams} đề`],
]

function animateCourse({ gsap, scope }) {
  const road = scope.querySelector('[data-road]')
  if (window.matchMedia('(min-width: 1024px)').matches) {
    const stops = [...road.querySelectorAll('[data-road-stop]')]
    const distance = () => stops.at(-1).offsetLeft - stops[0].offsetLeft
    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: road, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
    })
    timeline
      .from('[data-road-line]', { scaleX: 0, duration: 1 }, 0)
      .from('[data-road-mascot]', { x: () => -distance(), duration: 1 }, 0)
    stops.slice(1).forEach((stop, index) => {
      timeline.from(stop, { opacity: 0.25, duration: 0.08 }, (index + 1) / (stops.length - 1) - 0.08)
    })
  } else {
    gsap.from('[data-roadmap-line]', {
      scaleY: 0,
      ease: 'none',
      scrollTrigger: { trigger: '[data-roadmap]', start: 'top 75%', end: 'bottom 60%', scrub: 0.4 },
    })
  }
  animateScoreRails(gsap, scope)
}

function CourseHero() {
  return (
    <section className="on-navy relative overflow-hidden bg-ice-navy text-white">
      <div aria-hidden="true" className="absolute inset-0 bg-[url(/brand/bubbles.svg)] bg-[length:22rem] opacity-[0.07] [mask-image:linear-gradient(115deg,transparent_38%,#000)]" />
      <div className="shell relative grid items-center gap-12 pb-[clamp(6rem,11vw,10rem)] pt-8 sm:pt-14 lg:grid-cols-[1.12fr_0.88fr] lg:gap-16">
        <div>
          <h1 className="text-white">
            <span className="block text-lg font-semibold leading-snug text-ice-gold sm:text-xl">{COURSE.name}, luyện thi tiếng Anh THPT {EXAM.year}</span>
            <span className="display-1 mt-3 block sm:mt-5">
              Tuần nào cũng thi,
              <span className="block text-ice-gold">tuần nào cũng được chữa.</span>
            </span>
          </h1>
          <p className="lead mt-6 max-w-lg text-white/85">
            Mỗi tuần {COURSE.examsPerWeek} đề được giảng viên ICE chữa và {COURSE.extraClassesPerWeek} buổi extra class. Học online hoàn toàn, tới sát ngày thi {EXAM.dateLabel}.
          </p>
          <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center sm:gap-4">
            <JoinButton />
            <Button className="sm:min-h-15 sm:px-7" to="/giu-cho" variant="line">Học thử một buổi miễn phí</Button>
          </div>
        </div>
        <CoursePriceCard>
          <JoinButton />
          <Button to="#tu-van" variant="white">Hỏi trước đã</Button>
        </CoursePriceCard>
      </div>
      <FoldEdge className="text-white" />
    </section>
  )
}

function ExamStack() {
  return (
    <div aria-hidden="true" className="relative mx-auto h-60 w-full max-w-sm">
      {['Đề 2', 'Đề 1'].map((label, index) => (
        <div className={`sheet absolute top-0 h-60 w-44 p-4 sm:w-48 ${index ? 'left-[6%] -rotate-6' : 'right-[6%] top-3 rotate-6'}`} key={label}>
          <p className="font-extrabold">{label}</p>
          <p className="text-xs">{EXAM.questions} câu, {EXAM.minutes} phút</p>
          <div className="mt-3 grid grid-cols-5 justify-items-center gap-1.5">
            {Array.from({ length: 20 }, (_, position) => (
              <Bubble key={position} on={(position * 7 + index * 3) % 4 === 1 ? 'navy' : undefined} size="1.35rem">{'ABCD'[position % 4]}</Bubble>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function Week() {
  return (
    <section aria-labelledby="week-title" className="bg-white py-14 sm:py-24">
      <div className="shell">
        <div className="max-w-2xl" data-reveal>
          <h2 className="display-2" id="week-title">Một tuần học ở ICE</h2>
          <p className="lead mt-4">{COURSE.classesPerWeek} buổi online: {COURSE.examsPerWeek} buổi làm đề và {COURSE.extraClassesPerWeek} buổi extra class. Trích đoạn trong hình là ví dụ.</p>
        </div>
        <div className="mt-10 grid gap-14 lg:grid-cols-[0.72fr_1.28fr] lg:gap-20">
          <div data-reveal>
            <ExamStack />
            <h3 className="display-3 mt-9">{COURSE.examsPerWeek} đề {COURSE.examSet}, đề nào cũng được chữa</h3>
            <ul className="mt-3 grid gap-3">
              {CLASS_WEEK.exams.map((item) => <li className="leading-relaxed" key={item.title}><strong className="text-ice-navy">{item.title}.</strong> {item.text}</li>)}
            </ul>
            <p className="mt-3 leading-relaxed">{COURSE.examSet} là bộ đề ICE tự biên soạn, trọn bộ chỉ có trong lớp.</p>
          </div>
          <div data-reveal="0.1">
            <ul className="grid gap-4 sm:grid-cols-3">
              {SESSIONS.map((session, index) => (
                <li className="flex flex-col overflow-hidden rounded-2xl bg-ice-mist shadow-panel sm:min-h-60" key={session.type}>
                  <p className="flex justify-between gap-2 bg-ice-navy px-4 py-2.5 font-bold text-white"><span>Buổi {index + 1}</span><span className="font-medium text-ice-gold">{session.type}</span></p>
                  <div className="grid flex-1 content-start gap-2.5 p-3.5 text-[0.95rem] leading-snug">
                    <p className="mr-5 rounded-2xl rounded-bl-sm bg-white px-3.5 py-2.5 shadow-panel">{session.ask}</p>
                    <p className="ml-5 rounded-2xl rounded-br-sm bg-ice-gold-200 px-3.5 py-2.5 font-medium text-ice-navy">{session.reply}</p>
                  </div>
                </li>
              ))}
            </ul>
            <h3 className="display-3 mt-9">{COURSE.extraClassesPerWeek} buổi extra class online</h3>
            <p className="mt-2 leading-relaxed">{CLASS_WEEK.extras.text} Nghe thì hiểu mà làm thì sai, ba buổi này gỡ đúng chỗ đó.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

/** Máy tính: màn hình đứng lại, linh vật đi dọc đường khi cuộn. Điện thoại: lộ trình dọc. */
function Road() {
  return (
    <section aria-labelledby="road-title" className="relative motion-safe:lg:h-[240vh]" data-road>
      <div className="overflow-hidden py-16 sm:py-24 motion-safe:lg:sticky motion-safe:lg:top-0 motion-safe:lg:flex motion-safe:lg:h-dvh motion-safe:lg:flex-col motion-safe:lg:justify-center motion-safe:lg:py-0">
        <div className="shell">
          <h2 className="display-2 max-w-2xl" id="road-title">Bốn chặng từ hôm nay tới ngày thi</h2>
          <div className="mt-9 lg:hidden"><CourseRoadmap /></div>
          <div className="relative mt-60 max-lg:hidden">
            <span aria-hidden="true" className="absolute left-0 right-[calc(20%-3.5rem)] top-6 h-2 rounded-full bg-ice-line" />
            <span aria-hidden="true" className="absolute left-0 right-[calc(20%-3.5rem)] top-6 h-2 origin-left rounded-full bg-ice-gold" data-road-line />
            <span className="absolute bottom-full left-[80%] mb-3 -translate-x-[4.6rem]" data-road-mascot>
              <Mascot className="h-48 w-auto max-w-none motion-safe:animate-[mascot-bob_1.4s_ease-in-out_infinite]" pose="chitay" sizes="20rem" />
            </span>
            <ol className="relative grid grid-cols-5">
              {COURSE_STAGES.map((stage, index) => (
                <li className="pr-7" data-road-stop key={stage.title}>
                  <Bubble on="gold" size="3.5rem">{index + 1}</Bubble>
                  <h3 className="mt-5 text-xl font-bold leading-snug">{stage.title}</h3>
                  <p className="mt-1.5 leading-relaxed">{stage.text}</p>
                </li>
              ))}
              <li data-road-stop>
                <Bubble on="navy" size="3.5rem"><Icon name="flag" size="1.6rem" /></Bubble>
                <p className="mt-5 text-xl font-bold leading-snug text-ice-navy">Ngày thi</p>
                <p className="mt-1.5"><span className="sticker px-2 font-extrabold">{EXAM.dateLabel}</span></p>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}

function ComparisonCell({ value, strong }) {
  if (value === true) return <><Bubble on={strong ? 'navy' : 'right'} size="1.9rem"><Icon name="check" size="1rem" strokeWidth={3.5} /></Bubble><span className="sr-only">Có</span></>
  if (value === false) return <><Icon className="mx-auto text-ice-muted" name="minus" /><span className="sr-only">Không có</span></>
  return value
}

function Comparison() {
  return (
    <section aria-labelledby="compare-title" className="bg-white pb-14 pt-2 sm:pb-24">
      <div className="shell">
        <h2 className="display-2 max-w-3xl" data-reveal id="compare-title">Dùng thử miễn phí và học viên khác nhau chỗ nào?</h2>
        <div className="mt-8 overflow-hidden rounded-3xl shadow-panel sm:mt-10" data-reveal>
          <table className="w-full table-fixed border-collapse text-left leading-snug max-sm:text-[0.95rem]">
            <caption className="sr-only">So sánh quyền lợi khi dùng thử và khi là học viên</caption>
            <thead>
              <tr className="text-ice-navy">
                <td className="w-[40%]" />
                <th className="px-2 py-4 text-center font-bold sm:py-5 sm:text-lg" scope="col">Dùng thử</th>
                <th className="bg-ice-gold px-2 py-4 text-center font-extrabold sm:py-5 sm:text-lg" scope="col">Học viên</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map(([label, guest, student]) => (
                <tr className="border-t border-ice-line" key={label}>
                  <th className="px-4 py-4 font-semibold text-ice-navy sm:px-8" scope="row">{label}</th>
                  <td className="px-2 py-4 text-center"><ComparisonCell value={guest} /></td>
                  <td className="bg-ice-gold-50 px-2 py-4 text-center font-bold text-ice-navy"><ComparisonCell strong value={student} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

/** Chỉ hiện khi quản trị viên đã điền giảng viên trong mục Cài đặt website. */
function Teacher() {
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

export function MasterclassPage() {
  const pageRef = useMotion(animateCourse)
  return (
    <div ref={pageRef}>
      <CourseHero />
      <Week />
      <Road />
      <Teacher />
      <LessonVideo />
      <Results />
      <Comparison />
      <StartDate />
      <AskParents tone="mist" />
      <Faq items={COURSE_FAQ} title="Học sinh và ba mẹ hay hỏi" />
      <Signup />
    </div>
  )
}
