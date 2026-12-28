import { Link } from 'react-router-dom'
import { Character } from '../../components/campaign/Character'
import { QuizLoading, WeekQuiz } from '../../components/campaign/WeekQuiz'
import { Icon } from '../../components/Icon'
import { hasPassages, MIN_ANSWERED } from '../../campaign/score'
import { isWeekly } from '../../services/campaign'

const GROUP = ['huy', 'mai', 'tri', 'vy', 'binh']

/** Bài làm ngay trên trang chủ, có điểm trước rồi mới nói chuyện học. */
export function Quiz({ campaign }) {
  const { round, status } = campaign
  const weekly = isWeekly(round)
  // Bài có bài đọc thì trải hết bề ngang, để trên máy tính đọc bài và chọn đáp án cạnh nhau.
  const wide = hasPassages(round)
  const facts = round && `${round.questions.length} câu, ${round.minutes} phút, `
  return (
    <section aria-labelledby="quiz-title" className="py-12 sm:py-24" id="de-tuan">
      {/* Đường dẫn cũ dùng #thu-suc. */}
      <div className={`shell grid gap-x-10 gap-y-6 max-sm:w-[calc(100%-1.5rem)] ${wide ? '' : 'lg:grid-cols-2'}`} id="thu-suc">
        <div className={`max-sm:px-1.5 ${wide ? 'grid gap-x-16 lg:grid-cols-2 lg:items-end' : 'flex flex-col'}`}>
          <h2 className="display-2" id="quiz-title">Giả sử mai thi,<br />em được mấy điểm?</h2>
          <div>
          <p className="lead mt-3 min-h-7 max-w-md first-letter:uppercase sm:mt-4">{facts}{round?.questions.length < MIN_ANSWERED ? 'làm xong biết ngay đúng sai và vì sao.' : 'làm xong biết điểm và biết mình hổng chỗ nào.'}</p>
          {weekly && round.title && <p className="mt-4 hidden text-lg lg:block">Tập này: <strong className="text-ice-navy">{round.title}</strong>{round.source && `. ${round.source}`}.</p>}
          <Link className="link mt-3 inline-flex min-h-11 items-center gap-2 self-start max-lg:hidden" to="/gia-su">Mỗi tuần một bài mới. Xem luật chơi <Icon name="arrowRight" size="1rem" /></Link>
          </div>
          {!wide && <div aria-hidden="true" className="mt-auto hidden items-end pt-6 lg:flex">
            {GROUP.map((id, index) => <span className="character-hop -mr-3 shrink-0" key={id} style={{ animationDelay: `${index * 0.35}s` }}><Character className="h-36 w-auto xl:h-40" id={id} /></span>)}
          </div>}
        </div>
        <div className={`min-w-0 self-start ${wide ? 'mx-auto w-full max-w-6xl' : ''}`}>
          {status === 'ready' ? <WeekQuiz key={round.week} round={round} /> : <QuizLoading />}
          <Link className="link mt-3 flex min-h-11 items-center justify-center gap-2 lg:hidden" to="/gia-su">Mỗi tuần một bài mới. Xem luật chơi <Icon name="arrowRight" size="1rem" /></Link>
        </div>
      </div>
    </section>
  )
}
