import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Mascot } from '../components/Brand'
import { Icon } from '../components/Icon'
import { ReviewSession } from '../components/study/ReviewSession'
import { KeepProgress, ReminderButton, WeekStreak } from '../components/study/StudyBits'
import { Bubble, Button, PageHeader, PageLoading, StateNote } from '../components/ui'
import { loadTopic } from '../content/vocabulary'
import { useNow } from '../hooks/useNow'
import { useStudy } from '../hooks/useStudy'
import { track } from '../services/analytics'
import { fillBook } from '../study/book'
import { buildSession, SESSION_WORDS } from '../study/cards'
import { describeDay } from '../study/dates'
import { SKILLS } from '../study/skills'
import { getDue, getStats, liveEntries } from '../study/srs'
import { removeMistake } from '../study/store'
import { canListen } from '../utils/speech'
import { toPlainText } from '../utils/plainText'

const SECONDS_PER_CARD = 13
// Từ lấy làm đáp án nhiễu khi sổ của bạn còn ít từ.
const FILLER_TOPICS = ['cam-xuc-tinh-cach', 'cum-dong-tu']

const joinParts = (parts) => parts.filter(Boolean).join(' và ')

function Summary({ log, practice, words, mistakes, days, onMore }) {
  const wordStats = getStats(words)
  const mistakeStats = getStats(mistakes)
  const due = wordStats.due + mistakeStats.due
  const nextDue = Math.min(wordStats.nextDue, mistakeStats.nextDue)
  const perfect = log.total > 0 && log.right === log.total
  return (
    <div className="mx-auto max-w-3xl pt-8">
      <section className="panel animate-rise px-6 py-9 text-center sm:py-11">
        <Mascot className="mx-auto h-36 w-auto" eager pose="anmung" sizes="15rem" />
        <h1 className="mt-5 text-3xl font-extrabold">{perfect ? 'Đúng hết luôn!' : log.total ? `Đúng ${log.right}/${log.total} ngay lần đầu` : 'Xong lượt này!'}</h1>
        <p className="mx-auto mt-2 max-w-md leading-relaxed">
          {practice ? 'Lượt ôn thêm không đổi lịch nhắc của em.' : perfect ? 'Lần tới mấy từ này sẽ gặp lại muộn hơn.' : 'Chỗ chưa nhớ sẽ quay lại vào ngày mai, chỗ đã nhớ thì gặp lại muộn hơn.'}
        </p>
        {log.missed.length > 0 && (
          <ul className="mx-auto mt-5 flex max-w-xl flex-wrap justify-center gap-2">
            {log.missed.map((word) => <li className="rounded-xl bg-ice-wrong-soft px-3 py-1.5 font-semibold text-ice-wrong" key={word}>{word}</li>)}
          </ul>
        )}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {due > 0
            ? <Button onClick={onMore}>Ôn tiếp {due} thẻ</Button>
            : <Button to="/tu-vung">Leo tiếp màn mới</Button>}
          <Button to="/luyen-de" variant="white">Làm một đề</Button>
        </div>
        {due === 0 && Number.isFinite(nextDue) && <p className="mt-5 text-ice-muted">Lần ôn tới: {describeDay(nextDue)}.</p>}
      </section>
      <div className="mt-5 grid gap-5"><WeekStreak days={days} /><KeepProgress /></div>
    </div>
  )
}

function MistakeList({ mistakes, onStart }) {
  const entries = liveEntries(mistakes.items)
  const [shown, setShown] = useState(5)
  if (!entries.length) return null
  const bySkill = Object.entries(entries.reduce((counts, [, item]) => ({ ...counts, [item.sk]: (counts[item.sk] ?? 0) + 1 }), {}))
    .filter(([skill]) => SKILLS[skill])
    .sort((a, b) => b[1] - a[1])
  const newest = [...entries].sort(([, a], [, b]) => b.upd - a.upd)

  return (
    <section aria-labelledby="mistakes-title" className="panel mt-5 p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold" id="mistakes-title">Sổ câu sai: {entries.length} câu</h2>
          <p className="mt-1 text-ice-muted">Làm lại tới khi đúng bốn lần cách ngày thì coi như đã sửa xong.</p>
        </div>
        <Button onClick={onStart} variant="navy">Làm lại câu sai</Button>
      </div>
      {bySkill.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2">
          {bySkill.map(([skill, count]) => (
            <li className="rounded-xl bg-ice-sky px-3 py-1.5 font-semibold text-ice-navy" key={skill}>{SKILLS[skill].label} <span className="tabular-nums text-ice-muted">{count}</span></li>
          ))}
        </ul>
      )}
      <ul className="mt-4">
        {newest.slice(0, shown).map(([id, item]) => (
          <li className="flex items-center gap-3 border-b border-ice-line py-3 last:border-0" key={id}>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-ice-navy">{toPlainText(item.q)}</span>
              <span className="text-sm text-ice-muted">Đáp án {item.a}{SKILLS[item.sk] && `, ${SKILLS[item.sk].label.toLocaleLowerCase('vi-VN')}`}</span>
            </span>
            <button aria-label="Bỏ câu này khỏi sổ" className="grid size-11 shrink-0 place-items-center rounded-full text-ice-muted hover:bg-ice-wrong-soft hover:text-ice-wrong" onClick={() => removeMistake(id)} type="button">
              <Icon name="close" />
            </button>
          </li>
        ))}
      </ul>
      {entries.length > shown && <button className="link mt-3 min-h-11" onClick={() => setShown(shown + 20)} type="button">Xem thêm {entries.length - shown} câu</button>}
    </section>
  )
}

function Overview({ words, mistakes, progress, onStart }) {
  const wordStats = getStats(words)
  const mistakeStats = getStats(mistakes.items)
  const cards = Math.min(wordStats.due, SESSION_WORDS) + Math.min(mistakeStats.due, 6)
  const empty = !wordStats.total && !mistakeStats.total
  const nextDue = Math.min(wordStats.nextDue, mistakeStats.nextDue)

  return (
    <div className="pb-16">
      <PageHeader description="ICE hẹn lịch cho từng từ và từng câu sai: sắp quên thì nhắc, nhớ rồi thì giãn ra. Em chỉ cần mở lên và ôn." title="Ôn tập hôm nay" />
      {empty ? (
        <StateNote
          action={<><Button to="/tu-vung">Leo núi từ vựng</Button><Button to="/luyen-de" variant="white">Làm một đề</Button></>}
          pose="chitay"
          title="Chưa có gì để ôn"
        >
          Học một màn từ vựng, hoặc làm một đề: câu sai và từ mới trong đề sẽ tự vào đây.
        </StateNote>
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-[1.9fr_1fr]">
            <section className="on-navy relative overflow-hidden rounded-3xl bg-ice-navy p-6 pb-32 text-white sm:p-9">
              <div className="relative z-10 sm:max-w-[62%]">
                {cards > 0 ? (
                  <>
                    <h2 className="display-3 text-white">
                      {joinParts([wordStats.due > 0 && `${wordStats.due} từ`, mistakeStats.due > 0 && `${mistakeStats.due} câu sai`])} đang chờ
                    </h2>
                    <p className="lead mt-2 text-white/85">
                      Lượt này {cards} thẻ, khoảng {Math.max(1, Math.round((cards * SECONDS_PER_CARD) / 60))} phút.
                    </p>
                    <Button className="mt-6" onClick={() => onStart({})} size="lg">Bắt đầu ôn</Button>
                  </>
                ) : (
                  <>
                    <h2 className="display-3 text-white">Hôm nay ôn xong rồi</h2>
                    <p className="lead mt-2 text-white/85">{Number.isFinite(nextDue) ? `Lần tới: ${describeDay(nextDue)}.` : ''} Còn sức thì học thêm vài từ mới.</p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <Button size="lg" to="/tu-vung">Học từ mới</Button>
                      {wordStats.total > 3 && <Button className="sm:min-h-15" onClick={() => onStart({ practice: true })} variant="line">Ôn thêm cho chắc</Button>}
                    </div>
                  </>
                )}
              </div>
              <Mascot className="absolute -bottom-3 right-1 h-32 w-auto sm:-bottom-5 sm:right-5 sm:h-56" eager pose={cards ? 'chitay' : 'anmung'} sizes="20rem" />
            </section>
            <WeekStreak days={progress.days} />
          </div>

          <dl className="mt-5 grid grid-cols-3 gap-3 sm:gap-5">
            {[['Từ đã lưu', wordStats.total], ['Đã nhớ chắc', wordStats.known], ['Câu sai cần sửa', mistakeStats.total]].map(([label, value]) => (
              <div className="panel p-4 sm:p-6" key={label}>
                <dt className="leading-snug text-ice-muted">{label}</dt>
                <dd className="mt-1 text-3xl font-extrabold tabular-nums text-ice-navy">{value}</dd>
              </div>
            ))}
          </dl>

          <MistakeList mistakes={mistakes} onStart={() => onStart({ only: 'mistakes' })} />

          <div className="mt-5 flex flex-wrap gap-3">
            <ReminderButton />
            <Button to="/tu-vung?muc=cua-toi" variant="white">Xem từ của tôi</Button>
          </div>
          <div className="mt-5"><KeepProgress /></div>
        </>
      )}
      <section className="mt-12 max-w-3xl">
        <h2 className="text-xl font-bold">Vì sao ôn kiểu này nhớ lâu?</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {[['Gặp lại đúng lúc', 'Sau 1, 3, 7, 16 rồi 35 ngày, ngay trước khi em quên.'], ['Mỗi lần một kiểu', 'Chọn nghĩa, điền câu, nghe, tự gõ: khó dần theo mức nhớ.'], ['Kịp trước ngày thi', 'Lịch tự dồn để mọi từ được ôn lần cuối sát kỳ thi.']].map(([title, text], index) => (
            <li className="flex gap-3 sm:block" key={title}>
              <Bubble on="gold" size="2.2rem">{index + 1}</Bubble>
              <div><p className="font-bold text-ice-navy sm:mt-3">{title}</p><p className="mt-1 leading-relaxed">{text}</p></div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

export function ReviewPage() {
  const now = useNow()
  const [params] = useSearchParams()
  const { words, mistakes, progress } = useStudy()
  const [filler, setFiller] = useState(null)
  const [run, setRun] = useState(null)
  const [log, setLog] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all(FILLER_TOPICS.map(loadTopic))
      .then((lists) => { if (active) setFiller(lists.flat()) })
      .catch(() => { if (active) setFiller([]) })
    return () => { active = false }
  }, [])

  const start = useMemo(() => async ({ only = '', practice = false } = {}) => {
    // Chỉ lấy chữ cho những từ sắp hỏi, cộng ít từ nữa làm đáp án nhiễu.
    const book = await fillBook(words, getDue(words, practice ? Infinity : undefined).slice(0, SESSION_WORDS * 2)).catch(() => null)
    if (!book) {
      setFailed(true)
      return
    }
    setFailed(false)
    const session = buildSession({ words: book, mistakes, filler: filler ?? [], listening: canListen(), only, ...(practice && { day: Infinity }) })
    if (!session.steps.length) return
    setLog(null)
    setRun({ id: Date.now(), session, practice })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [filler, mistakes, words])

  // Mở từ nút "Làm lại câu sai" ở trang kết quả thì vào thẳng, không qua màn hình tổng quan.
  const wantsMistakes = params.get('loai') === 'cau-sai'
  const [opened, setOpened] = useState(false)
  useEffect(() => {
    if (!wantsMistakes || opened || filler === null || !liveEntries(mistakes.items).length) return
    // oxlint-disable-next-line react-hooks/set-state-in-effect
    setOpened(true)
    start({ only: 'mistakes' })
  }, [filler, mistakes, opened, start, wantsMistakes])

  if (now === null || filler === null) return <PageLoading />

  function finish(result) {
    if (!run.practice && result.total > 0) track('review_done', { right: result.right, total: result.total })
    setLog(result)
    setRun(null)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return (
    <div className="shell">
      {failed && !run && <p className="mt-5 rounded-2xl bg-ice-gold-100 px-5 py-4 font-semibold text-ice-gold-800" role="alert">Mạng yếu nên chưa tải được từ để ôn. Em thử bấm lại nhé.</p>}
      {run ? (
        <ReviewSession key={run.id} onExit={(result) => (result.total ? finish(result) : setRun(null))} onFinish={finish} practice={run.practice} session={run.session} />
      ) : log ? (
        <div className="pb-16"><Summary days={progress.days} log={log} mistakes={mistakes.items} onMore={() => start()} words={words} /></div>
      ) : (
        <Overview mistakes={mistakes} onStart={start} progress={progress} words={words} />
      )}
    </div>
  )
}
