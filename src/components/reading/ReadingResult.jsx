import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useGuestMode } from '../../hooks/useGuestMode'
import { useStudy } from '../../hooks/useStudy'
import { getCover, getPostcard } from '../../content/reading/stops'
import { drillPath, formatKm, formatTime, getMinutes, getNewStations, getPair, getPicks, getWords, readingPath, toPlain, TRAPS } from '../../study/reading'
import { IceBurst, ShareButton, Stars } from '../climb/ClimbBits'
import { FavoriteToast } from '../FavoriteToast'
import { CourseStrip } from '../CourseStrip'
import { Icon } from '../Icon'
import { KeepProgress } from '../study/StudyBits'
import { SpeakButton } from '../study/ReviewSession'
import { Button } from '../ui'
import { Cover, Credit, PostcardDialog, StoryCard } from './ReadingBits'
import { TrainScene } from './TrainScene'

function NewCard({ station, onOpen }) {
  const card = getPostcard(station.id)
  if (!card) return null
  return (
    <button className="group flex items-center gap-4 rounded-2xl bg-white p-2.5 text-left shadow-panel transition-transform hover:-translate-y-0.5" onClick={onOpen} type="button">
      <img alt="" className="h-20 w-28 shrink-0 rotate-[-3deg] rounded-xl border-3 border-white object-cover shadow-md" height="280" src={`/ga/${station.id}-480.webp`} width="420" />
      <span><span className="block font-extrabold text-ice-navy">Tới ga {station.name}!</span><span className="link">Mở bưu thiếp {card.title}</span></span>
    </button>
  )
}

/** Bài khó ngang đề thi: mời làm nốt bài còn lại trong cặp, xong cả hai thì cộng lại như phần đọc hiểu của một đề. */
function PairCard({ pair, count }) {
  const { other, full, right, total, minutes, seconds, fresh } = pair
  const goal = full ? fresh : other
  return (
    <section aria-labelledby="pair-title" className="mt-5 flex flex-col overflow-hidden rounded-3xl bg-ice-navy text-white sm:flex-row">
      <div className="flex-1 p-5 sm:self-center sm:p-7">
        <h2 className="display-3 text-white" id="pair-title">{full ? `Cả phần đọc hiểu: đúng ${right}/${total} câu` : 'Một bài nữa là trọn phần đọc hiểu'}</h2>
        <p className="mt-2 max-w-xl leading-relaxed text-white/85">
          {full
            ? <>Cộng hai bài, lấy lần em làm tốt nhất{seconds > 0 && `: hết ${formatTime(seconds)}, tính cả lúc đọc lời giải`}. Trong đề thi, {total} câu này nên xong trong {minutes} phút.{!fresh && ' Em đã làm hết các bộ khó ngang đề thật.'}</>
            : `Em vừa xong bài ${count} câu. Thêm “${other.title}”, ${other.questions} câu, là đủ ${total} câu đọc hiểu như một đề thi.`}
        </p>
        {goal && <Button className="mt-4" to={readingPath(goal.id)}>{full ? 'Thử bộ khác' : `Làm tiếp ${other.questions} câu`} <Icon name="arrowRight" /></Button>}
      </div>
      {goal && <Cover className="h-40 w-full object-cover sm:h-auto sm:w-2/5" id={goal.id} sizes="(min-width: 40rem) 30rem, 92vw" />}
    </section>
  )
}

function starNote({ stars, right, total, proven }) {
  if (stars === 3) return right === total ? 'Ba sao: đúng hết và chỉ trúng câu chứng minh.' : 'Ba sao: đúng từ 80% và chỉ trúng câu chứng minh.'
  if (right / total >= 0.8 && !proven) return 'Lần sau chỉ trúng câu chứng minh là đủ ba sao.'
  return stars === 2 ? 'Đúng từ 80% và chỉ trúng câu chứng minh là được ba sao.' : 'Đúng từ 60% là được hai sao.'
}

export function ReadingResult({ reading, result, saver, onRestart }) {
  const guest = useGuestMode()
  const { progress } = useStudy()
  const [boost, setBoost] = useState(0)
  const [card, setCard] = useState('')
  const { right, total, stars, traps, before, after, again, seconds, guess } = result
  const stations = getNewStations(before, after)
  const list = getWords(reading)
  const unsaved = list.filter((word) => !saver.isSaved(word))
  const fell = [...new Set(traps)].map((id) => ({ id, ...TRAPS[id], count: traps.filter((trap) => trap === id).length }))
  const worst = [...fell].sort((a, b) => b.count - a.count)[0]
  const picks = getPicks(progress.read).filter((pick) => pick.reading.id !== reading.id)
  const pair = getPair(progress.read, reading.id)
  const [p, s] = reading.grammar.proof
  const minutes = getMinutes(reading)
  const fast = seconds <= minutes * 60

  useEffect(() => {
    const timer = setTimeout(() => setBoost(1), 500)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="pb-16 pt-4 sm:pt-6">
      <FavoriteToast notification={saver.toast} />
      <section className="relative overflow-hidden rounded-3xl bg-linear-to-b from-[#bcd3ff] via-[#e4edff] via-60% to-[#ffefc9] text-center shadow-panel">
        {stars === 3 && <IceBurst />}
        <div className="relative z-10 px-5 pt-7 sm:pt-9">
          <Stars className="animate-pop" count={stars} size="3rem" />
          <h1 className="display-2 mt-2">{again ? 'Đọc lại xong rồi!' : after.km > before.km ? `Tàu chạy thêm ${formatKm(after.km - before.km)}` : 'Đọc xong rồi!'}</h1>
          <p className="lead mt-1 font-medium text-ice-navy">Đúng {right}/{total} câu, hết {formatTime(seconds)}.</p>
          <p className="mx-auto mt-1 max-w-lg leading-relaxed">{starNote(result)} {after.next ? `Còn ${formatKm(after.left)} nữa tới ga ${after.next.name}.` : 'Tàu đã tới ga cuối!'}</p>
        </div>
        <TrainScene boost={boost} className="-mt-6 h-48 sm:h-60" />
      </section>

      {stations.length > 0 && <div className="mt-5 grid gap-3 sm:grid-cols-2">{stations.map((station) => <NewCard key={station.id} onOpen={() => setCard(station.id)} station={station} />)}</div>}
      {card && <PostcardDialog id={card} onClose={() => setCard('')} />}
      {pair && <PairCard count={total} pair={pair} />}

      <div className="mt-6 grid gap-4 lg:grid-cols-2 lg:gap-5">
        <section className="panel p-5 sm:p-6">
          <h2 className="text-lg font-bold">{reading.hook.ask}</h2>
          {guess !== null && guess !== undefined && <p className="mt-1.5 leading-relaxed">Em đoán “{reading.hook.options[guess]}”. {guess === reading.hook.right ? <strong className="text-ice-right">Đoán trúng!</strong> : <strong className="text-ice-wrong">Không phải rồi.</strong>}</p>}
          <p className="mt-1.5 leading-relaxed">{reading.hook.answer}</p>
        </section>
        <section className="panel p-5 sm:p-6">
          <h2 className="text-lg font-bold">{fell.length ? 'Bẫy em vừa dính' : 'Không dính bẫy nào'}</h2>
          {fell.length
            ? <><ul className="mt-2 grid gap-2.5">{fell.map((trap) => <li className="leading-snug" key={trap.id}><strong className="text-ice-navy">{trap.name}{trap.count > 1 && ` (${trap.count} lần)`}.</strong> {trap.tip}</li>)}</ul><Link className="link mt-2 inline-flex min-h-11 items-center gap-1.5" to={drillPath(worst.id)}>Luyện riêng bẫy “{worst.name}” <Icon name="arrowRight" size="1.1rem" /></Link></>
            : <p className="mt-1.5 leading-relaxed">Câu nào em cũng chọn theo bằng chứng. {reading.level === 'D' ? 'Bài này khó ngang đề thi đấy.' : 'Thử bài khó hơn xem bẫy có bắt được em không.'}</p>}
        </section>
        <section className="panel p-5 sm:p-6">
          <h2 className="text-lg font-bold">{reading.level === 'A' ? 'Bài này để làm quen, chưa cần vội' : fast ? 'Kịp giờ phòng thi' : 'Lâu hơn giờ phòng thi một chút'}</h2>
          <p className="mt-1.5 leading-relaxed">{reading.level === 'A' ? 'Trong đề thi, bài 8 câu nên xong trong 10 phút, bài 10 câu trong 15 phút.' : `Trong đề thi, bài ${total} câu nên xong trong ${minutes} phút. Em hết ${formatTime(seconds)}${fast ? '.' : ', tính cả lúc đọc lời giải. Đọc nhiều là nhanh dần.'}`}</p>
        </section>
        <section className="panel p-5 sm:p-6">
          <h2 className="text-lg font-bold">Ngữ pháp: {reading.grammar.point}</h2>
          <p className="mt-1.5 font-paper text-[1.08rem] leading-snug text-[#17171c]" lang="en">{toPlain(reading.paragraphs[p].lines[s][0])}</p>
          <p className="mt-1.5 leading-relaxed">{reading.grammar.note}</p>
        </section>
      </div>

      {list.length > 0 && (
        <section aria-labelledby="words-title" className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="display-3" id="words-title">Từ nên giữ lại</h2>
            {unsaved.length > 0 ? <Button onClick={() => saver.saveAll(unsaved)}><Icon name="plus" /> Lưu cả {unsaved.length} từ</Button> : <Button to="/on-tap" variant="white">Ôn sổ từ <Icon name="arrowRight" /></Button>}
          </div>
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {list.map((word) => {
              const saved = saver.isSaved(word)
              return (
                <li className="panel flex items-center gap-3 px-3 py-2.5" key={word.id}>
                  <SpeakButton className="shadow-none! bg-ice-sky!" size="size-11" word={word.word} />
                  <span className="min-w-0 flex-1 leading-snug"><strong className="text-ice-navy" lang="en">{word.word}</strong> <span className="text-sm text-ice-muted">{word.phonetic}</span><span className="block">{word.meaning}</span></span>
                  <button aria-label={saved ? `Bỏ ${word.word} khỏi sổ từ` : `Lưu ${word.word} vào sổ từ`} aria-pressed={saved} className={`grid size-11 shrink-0 place-items-center rounded-full ${saved ? 'bg-ice-gold text-ice-navy' : 'text-ice-navy shadow-[inset_0_0_0_0.1rem_var(--color-ice-line)] hover:bg-ice-gold-100'}`} onClick={() => saver.toggle(word)} type="button"><Icon name={saved ? 'check' : 'plus'} strokeWidth={saved ? 3 : 2} /></button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="next-title" className="mt-12">
        <h2 className="display-3" id="next-title">Chuyện tiếp theo</h2>
        <ul className="-mx-5 mt-4 flex snap-x gap-4 overflow-x-auto scroll-px-5 px-5 pb-3 *:w-[82%] *:max-w-sm *:shrink-0 *:snap-start lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-5 lg:overflow-visible lg:px-0 lg:*:w-auto lg:*:max-w-none">
          {picks.map((pick) => <li key={pick.reading.id}><StoryCard reading={pick.reading} reason={pick.reason} /></li>)}
        </ul>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={onRestart} variant="white"><Icon name="refresh" /> Làm lại bài này</Button>
          <ShareButton path={readingPath(reading.id)} text={`${reading.hook.ask} Mình vừa đọc xong bài này, bạn đoán thử xem.`} title="Chuyến tàu đọc hiểu, ICE English">Đố bạn cùng lớp</ShareButton>
          <Button to="/doc-hieu" variant="white">Về sân ga</Button>
        </div>
      </section>

      <div className="mt-10"><KeepProgress title={`Giữ ${formatKm(after.km)} em đã đi`} /></div>
      {guest && <CourseStrip title={fell.length ? 'Bẫy nào cũng có cách gỡ. Thầy cô chỉ em từng cái.' : 'Đọc hiểu chiếm gần nửa đề. Học cách đọc, đừng đọc hú họa.'} />}

      <footer className="mt-10 border-t border-ice-line pt-5 text-ice-muted">
        <p className="leading-relaxed">ICE viết lại bài này từ nguồn: {reading.sources.map(([name, url], index) => <span key={url}>{index > 0 && '; '}<a className="underline decoration-ice-line underline-offset-3 hover:text-ice-navy" href={url} rel="noreferrer" target="_blank">{name}</a></span>)}.</p>
        <Credit className="mt-1" photo={getCover(reading.id)} />
      </footer>
    </div>
  )
}
