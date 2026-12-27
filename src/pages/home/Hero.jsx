import { Link } from 'react-router-dom'
import { Character } from '../../components/campaign/Character'
import { QuizLoading, WeekQuiz } from '../../components/campaign/WeekQuiz'
import { Icon } from '../../components/Icon'
import { FoldEdge } from '../../components/ui'
import { EXAM } from '../../config/site'
import { useNow } from '../../hooks/useNow'
import { isWeekly } from '../../services/campaign'

const GROUP = ['huy', 'mai', 'tri', 'vy', 'binh']

/** Người xem video tới đây chỉ để biết một điều, nên câu hỏi nằm ngay màn hình đầu và không xin gì trước. */
export function Hero({ campaign }) {
  const { round, status, schools } = campaign
  const now = useNow()
  const days = now === null ? null : Math.floor(Math.max(0, EXAM.startsAt - now) / 86400000)
  const facts = round && [`${round.questions.length} câu`, `${round.minutes} phút`].filter(Boolean).join(' · ')

  return (
    // Điện thoại: phủ kín màn hình đầu, để bảng trường tải xong chèn vào bên dưới mà trang không giật.
    <section className="on-navy relative bg-ice-navy text-white max-lg:min-h-[calc(100svh-4rem)]" id="de-tuan">
      <div aria-hidden="true" className="absolute inset-0 bg-bubbles bg-[length:22rem] opacity-[0.07] [mask-image:linear-gradient(115deg,transparent_38%,#000)]" />
      <div className="shell relative grid gap-x-14 gap-y-4 pb-[clamp(4.5rem,10vw,9rem)] pt-2 max-sm:w-[calc(100%-1.5rem)] sm:pt-10 lg:grid-cols-[0.92fr_1.08fr] lg:pt-12">
        <div className="flex flex-col max-sm:px-1.5">
          <h1 className="text-white">
            <span className="block text-[0.95rem] font-semibold tracking-normal text-ice-gold sm:text-xl">Luyện thi tiếng Anh THPT {EXAM.year}</span>
            <span className="mt-0.5 block text-[clamp(1.75rem,7.6vw,2.3rem)] font-extrabold leading-[1.12] tracking-tight sm:mt-3 sm:text-5xl lg:text-[clamp(3rem,4.6vw,4.3rem)]">
              Giả sử mai thi, <span className="text-ice-gold">em được mấy điểm?</span>
            </span>
          </h1>
          <p className="mt-2 min-h-6 text-[0.95rem] font-medium leading-snug text-white/85 first-letter:uppercase sm:mt-5 sm:text-lg">{facts}{facts && ' · '}không cần đăng nhập</p>
          {isWeekly(round) && round.title && <p className="mt-5 hidden text-lg lg:block">Tuần này: <strong className="text-ice-gold">{round.title}</strong>{round.source && `. ${round.source}`}.</p>}
          {days ? <p className="mt-3 hidden text-lg lg:block">Còn <strong className="text-ice-gold">{days} ngày</strong> tới kỳ thi (dự kiến {EXAM.dateLabel}).</p> : null}
          <div aria-hidden="true" className="mt-auto hidden items-end justify-start pt-10 lg:flex">
            {GROUP.map((id, index) => <span className="character-hop -mr-5 shrink-0" key={id} style={{ animationDelay: `${index * 0.35}s` }}><Character className="h-48 w-auto xl:h-56" id={id} /></span>)}
          </div>
        </div>
        <div className="min-w-0 self-start">
          {status === 'ready' ? <WeekQuiz key={round.week} round={round} schools={schools} /> : <QuizLoading />}
          <p className="mt-3 text-center"><Link className="inline-flex min-h-11 items-center gap-2 font-semibold text-white/85 hover:text-ice-gold" to="/gia-su">Mỗi tuần một bài mới. Xem luật chơi <Icon name="arrowRight" size="1rem" /></Link></p>
        </div>
      </div>
      <FoldEdge className={isWeekly(round) ? 'text-white' : 'text-ice-mist'} />
    </section>
  )
}
