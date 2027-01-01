import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { getTopic } from '../../content/vocabulary/topics'
import { useNow } from '../../hooks/useNow'
import { useStudy } from '../../hooks/useStudy'
import { DAILY_REVIEWS, DEFAULT_PACE, forecast, getClimb, getPeak, getQuests, MOUNTAINS, PACES, STAGES, SUMMIT, TOO_MANY_DUE } from '../../study/climb'
import { EXAM_DAY, formatDay } from '../../study/dates'
import { setPace } from '../../study/store'
import { Icon } from '../Icon'
import { KeepProgress, ReminderButton, WeekStreak } from '../study/StudyBits'
import { Button } from '../ui'
import { inText, metres, QuestRow, Stars } from './ClimbBits'
import { ClimbScene, PeakArt } from './ClimbScene'

export const stageTitle = (stage) => (stage.topic === 'tu-dung-chung' ? stage.words.slice(0, 2).join(', ') : getTopic(stage.topic).title)

/** Việc nên làm ngay: từ sắp quên dồn nhiều thì ôn trước, không thì học màn kế tiếp. */
function getNext(climb) {
  if (climb.due >= TOO_MANY_DUE) return { to: '/on-tap', label: `Ôn ${Math.min(climb.due, 20)} từ sắp quên`, note: `${climb.due} từ đang chờ. Ôn bớt rồi leo tiếp sẽ chắc chân hơn.` }
  if (climb.next) return { to: `/tu-vung/man/${climb.next.id}`, label: climb.learned ? `Leo tiếp: màn ${climb.next.no}` : 'Học màn đầu tiên', note: `${climb.next.words.length} từ, khoảng 5 phút.` }
  return { to: '/on-tap', label: 'Vào ôn tập', note: 'Em đã đi hết mọi màn. Giờ chỉ cần giữ cho khỏi quên.' }
}

function Hero({ climb, now }) {
  const started = climb.altitude > 0
  const next = getNext(climb)
  const peak = getPeak(climb.altitude)
  const target = climb.current
  const flags = Object.fromEntries(climb.mountains.map((mountain) => [mountain.id, mountain.flag]))
  return (
    <section className="relative overflow-hidden rounded-3xl bg-[#bcd3ff] shadow-panel">
      <div className="relative z-10 px-5 pt-6 sm:px-9 sm:pt-8 lg:absolute lg:left-0 lg:top-0 lg:max-w-[38rem]">
        <h1 className={started ? 'text-lg font-bold' : 'display-2'}>Leo núi từ vựng</h1>
        {started ? (
          <>
            <p className="display-1 tabular-nums text-ice-navy">{metres(climb.altitude)}</p>
            <p className="lead mt-1 max-w-sm font-medium text-ice-navy">
              {target ? <>Còn {metres(target.top - climb.altitude)} nữa tới {inText(target.name)}{peak && `, đã qua ${inText(peak.name)}`}.</> : 'Em đã đứng trên nóc nhà Đông Dương.'}
            </p>
          </>
        ) : (
          <p className="lead mt-2 max-w-md font-medium text-ice-navy">Thuộc một từ, leo một mét. {SUMMIT.toLocaleString('vi-VN')} từ hay gặp trong đề thi THPT, vừa đúng độ cao của đỉnh Fansipan.</p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button size="lg" to={next.to}>{next.label} <Icon name="arrowRight" /></Button>
          {!started && <Button className="sm:min-h-15" to="/tu-vung/do-do-cao" variant="white">Em biết sẵn nhiều từ rồi</Button>}
        </div>
        <p className="mt-3 text-ice-text">{next.note}</p>
      </div>
      <ClimbScene altitude={climb.altitude} className="-mt-6 lg:mt-0 lg:pt-16" flags={flags} key={now === null ? 'dung-san' : 'that'} />
    </section>
  )
}

function Quests({ climb, progress }) {
  const { quests: [review, stage, race], done, full } = getQuests(progress, climb)
  return (
    <section aria-labelledby="quest-title" className="panel p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 px-3 sm:px-4">
        <h2 className="text-xl font-bold" id="quest-title">Hôm nay</h2>
        <p className={`font-semibold ${full ? 'text-ice-right' : 'text-ice-muted'}`}>{full ? 'Trọn vẹn cả ba việc!' : `Xong ${done}/3`}</p>
      </div>
      <div className="mt-2">
        <QuestRow
          action="Ôn" done={review.done} icon="refresh" idle={review.idle}
          text={review.idle ? 'Mai mới có, sau khi em học màn đầu tiên' : review.done ? 'Từ cũ vẫn còn trong đầu' : `${review.left} từ sắp quên, ôn ${Math.min(review.left, DAILY_REVIEWS)} từ là đủ cho hôm nay`}
          title="Ôn từ sắp quên" to="/on-tap"
        />
        <QuestRow
          action="Học" done={stage.done} icon="flag"
          text={stage.goal > 1 ? `Đã xong ${stage.count}/${stage.goal} màn` : 'Khoảng 12 từ, 5 phút'}
          title={stage.goal > 1 ? `Học ${stage.goal} màn mới` : 'Học một màn mới'} to={climb.next ? `/tu-vung/man/${climb.next.id}` : '/tu-vung'}
        />
        <QuestRow
          action="Đua" done={race.done} icon="clock"
          text={progress.climb?.best ? `Kỷ lục của em: ${progress.climb.best} từ` : 'Xem trong một phút em nhớ ra bao nhiêu từ'}
          title="Đua 60 giây" to="/tu-vung/dua"
        />
      </div>
    </section>
  )
}

function Pace({ climb, progress }) {
  const pace = progress.climb?.pace ?? DEFAULT_PACE
  const result = forecast(climb, pace)
  return (
    <section aria-labelledby="pace-title" className="panel mt-5 grid gap-x-10 gap-y-5 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
      <div>
        <h2 className="text-xl font-bold" id="pace-title">Tới ngày thi em lên được đâu?</h2>
        <p className="mt-2 max-w-2xl text-lg leading-relaxed">
          {climb.stagesLeft === 0 ? 'Em đã học hết các màn. Từ giờ mỗi ngày ôn vài phút để giữ.' : result.reaches
            ? <>Giữ nhịp này, em lên tới đỉnh Fansipan khoảng <strong className="text-ice-navy">{formatDay(result.day)}</strong>, trước ngày thi {result.before} ngày.</>
            : <>Giữ nhịp này, em lên tới khoảng <strong className="text-ice-navy">{metres(result.metres)}</strong>{result.peak && <>, cao hơn {inText(result.peak.name)}</>}.</>}
        </p>
        <p className="mt-1 text-ice-muted">Hai tuần cuối ICE không tính từ mới, chỉ để ôn. Ngày thi dự kiến {formatDay(EXAM_DAY)}.</p>
      </div>
      <fieldset>
        <legend className="mb-2 font-bold text-ice-navy">Số màn mỗi ngày</legend>
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-ice-sky p-1">
          {PACES.map((value) => (
            <button aria-pressed={pace === value} className={`min-h-14 whitespace-nowrap rounded-xl px-2 sm:px-5 ${pace === value ? 'bg-white text-ice-navy shadow-sm' : 'text-ice-muted hover:text-ice-navy'}`} key={value} onClick={() => setPace(value)} type="button">
              <span className="block text-lg font-extrabold leading-tight">{value} màn</span>
              <span className="block text-sm">{value * 12} từ</span>
            </button>
          ))}
        </div>
      </fieldset>
    </section>
  )
}

function MountainCard({ mountain, current }) {
  const share = mountain.metres / mountain.size
  return (
    <Link className={`panel group flex h-full items-end gap-4 p-4 transition-transform hover:-translate-y-1 sm:p-5 ${current ? 'ring-3 ring-ice-gold' : ''}`} to={`/tu-vung/nui/${mountain.id}`}>
      <PeakArt className="w-24 shrink-0 sm:w-28" mountain={mountain} share={share} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-ice-muted">Chặng {mountain.id}, {mountain.level.toLocaleLowerCase('vi-VN')}</span>
        <span className="block text-lg font-bold leading-snug text-ice-navy">{mountain.name}</span>
        <span className="block leading-snug">{mountain.text}</span>
        <span className="mt-2 flex flex-wrap items-center gap-x-3 text-sm font-semibold tabular-nums text-ice-navy">
          {mountain.skipped && !mountain.learned ? 'Đã vượt cấp' : `${mountain.learned}/${mountain.size} từ`}
          {mountain.stars > 0 && <span className="inline-flex items-center gap-1"><Stars count={1} size="0.95rem" className="[&>svg:nth-child(n+2)]:hidden [&>.sr-only]:hidden" />{mountain.stars}</span>}
          {current && <span className="rounded-lg bg-ice-gold px-2 py-0.5">Em đang ở đây</span>}
        </span>
      </span>
    </Link>
  )
}

const REASONS = [
  ['Chọn từ theo đề thật', 'ICE đếm từ trong 36 đề thi thử và đề của Bộ, rồi xếp theo số đề có từ đó, bậc CEFR và sách Tiếng Anh 12. Từ gặp nhiều nhất nằm ở núi thấp nhất.'],
  ['Mỗi màn hỏi lại nhiều kiểu', 'Đoán nghĩa trong câu, ghép cặp, điền chỗ trống như đề, nghe, rồi ghép chữ. Tự nhớ ra thì nhớ lâu hơn đọc đi đọc lại.'],
  ['Sao không mua được bằng học dồn', 'Một sao khi học xong màn. Sao thứ hai khi em còn nhớ qua hôm sau, sao thứ ba khi em còn nhớ sau hơn mười ngày.'],
]

function Reasons() {
  return (
    <section aria-labelledby="reason-title" className="mt-14">
      <h2 className="display-3" id="reason-title">Vì sao leo kiểu này thuộc được lâu?</h2>
      <ul className="mt-5 grid gap-x-8 gap-y-6 lg:grid-cols-3">
        {REASONS.map(([title, text]) => <li className="border-t-4 border-ice-gold pt-4" key={title}><h3 className="text-lg font-bold">{title}</h3><p className="mt-1 leading-relaxed">{text}</p></li>)}
      </ul>
      <details className="group mt-6 max-w-3xl">
        <summary className="inline-flex min-h-11 list-none items-center gap-2 font-semibold text-ice-navy [&::-webkit-details-marker]:hidden">Nguồn ICE dựa vào <Icon className="transition-transform group-open:rotate-180" name="chevronDown" /></summary>
        <ul className="mt-2 grid list-disc gap-2 pl-5 leading-relaxed">
          <li>Chương trình Tiếng Anh 2018 đặt mốc khoảng 2.500 từ khi học xong lớp 12. <a className="link" href="https://jst-ud.vn/jst-ud/article/view/10335" rel="noreferrer" target="_blank">Nghiên cứu đề thi tốt nghiệp 2015 đến 2025</a> cho thấy cần khoảng 3.000 đến 5.000 họ từ để hiểu 95% bài đọc.</li>
          <li>Ôn giãn cách: <a className="link" href="https://doi.org/10.1111/lang.12479" rel="noreferrer" target="_blank">Kim và Webb (2022)</a> gộp 48 thí nghiệm học ngoại ngữ, học rải nhiều ngày nhớ lâu hơn học dồn.</li>
          <li>Bậc của từ theo danh sách CEFR-J Vocabulary Profile, Yukio Tono, Đại học Ngoại ngữ Tokyo, và Octanove Vocabulary Profile C1/C2.</li>
        </ul>
      </details>
    </section>
  )
}

/** Trang chính của phần từ vựng: đang ở độ cao nào, hôm nay làm gì, chặng nào kế tiếp. */
export function ClimbHome() {
  const now = useNow()
  const { words, progress } = useStudy()
  const climb = useMemo(() => getClimb(words, progress.climb), [words, progress.climb])
  return (
    <>
      <Hero climb={climb} now={now} />
      <div className="mt-5 grid gap-5 *:min-w-0 lg:grid-cols-[1.5fr_1fr]">
        <Quests climb={climb} progress={progress} />
        <WeekStreak days={progress.days} />
      </div>
      <section aria-labelledby="mountains-title" className="mt-12">
        <h2 className="display-3" id="mountains-title">{MOUNTAINS.length} ngọn núi, {STAGES.length} màn</h2>
        <p className="mt-1 max-w-2xl leading-relaxed text-ice-muted">Núi càng cao, từ càng khó và càng ít gặp. Biết sẵn rồi thì thi vượt cấp, khỏi học lại.</p>
        <ul className="mt-5 grid gap-3 sm:gap-4 lg:grid-cols-2">
          {climb.mountains.map((mountain) => <li key={mountain.id}><MountainCard current={climb.altitude > 0 && climb.current?.id === mountain.id} mountain={mountain} /></li>)}
        </ul>
      </section>
      {now !== null && <Pace climb={climb} progress={progress} />}
      {climb.learned > 0 && (
        <div className="mt-5 grid gap-5">
          <div className="flex flex-wrap gap-3"><ReminderButton /><Button to="/tu-vung/do-do-cao" variant="white"><Icon name="target" /> Đo lại độ cao</Button></div>
          <KeepProgress title={`Giữ ${metres(climb.altitude)} em đã leo`} />
        </div>
      )}
      <Reasons />
    </>
  )
}
