import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { READINGS, UNITS } from '../../content/reading'
import { useStudy } from '../../hooks/useStudy'
import { dayToKey, toDay } from '../../study/dates'
import { drillPath, formatKm, getJourney, getPair, getPicks, getTrapProfile, readingPath, REAL_PAIRS, STATIONS, TRAPS } from '../../study/reading'
import { QuestRow } from '../climb/ClimbBits'
import { Icon } from '../Icon'
import { KeepProgress, WeekStreak } from '../study/StudyBits'
import { Button } from '../ui'
import { Postcards, RailLine, ReadingRow, ReasonList, StoryCard } from './ReadingBits'
import { TrainScene } from './TrainScene'
import { TrapCard } from './TrapCard'

function Hero({ journey, picks, cards }) {
  const [boost, setBoost] = useState(0)
  const started = journey.count > 0
  const { reading } = picks[0]
  return (
    <section className="relative flex flex-col overflow-hidden rounded-3xl bg-linear-to-b from-[#bcd3ff] via-[#e4edff] via-60% to-[#ffefc9] shadow-panel lg:min-h-[34rem]">
      <div aria-hidden="true" className="absolute right-[34%] top-10 size-14 rounded-full bg-ice-gold/90 max-lg:right-7 max-lg:top-4 max-lg:size-9 max-[24rem]:right-3! max-[24rem]:size-7!" />
      <div className="contents lg:grid lg:grid-cols-[1fr_27.5rem] lg:gap-x-10 lg:p-8">
        <div className="relative z-10 order-1 px-5 pt-5 short:min-h-[4.9rem] short:pt-3.5 tiny:min-h-[4.4rem]! sm:px-9 sm:pt-8 lg:p-0 lg:pt-2">
          {/* Trên điện thoại hai kiểu đầu trang cao bằng nhau, để thẻ soi bẫy không nhảy khi máy nhớ ra em đã đọc tới đâu. */}
          <h1 className={started ? 'text-lg font-bold tiny:inline max-sm:text-sm' : 'display-2 max-sm:text-[1.6rem]!'}>Chuyến tàu đọc hiểu</h1>
          {started ? (
            <>
              <p className="display-1 tabular-nums text-ice-navy max-sm:text-4xl! max-sm:leading-none! tiny:ml-2 tiny:inline tiny:text-2xl!">{formatKm(journey.km)}</p>
              <p className="lead mt-1 max-w-md font-medium text-ice-navy short:hidden max-sm:text-base!">
                {journey.next ? <><span className="max-sm:hidden">Vừa qua ga {journey.station.name}. </span>Còn {formatKm(journey.left)} nữa tới {journey.next.name}.</> : 'Tàu đã tới ga cuối, Hải Phòng. Em đã đọc một mạch dọc đất nước!'}
              </p>
            </>
          ) : (
            <p className="lead mt-1.5 max-w-md font-medium text-ice-navy tiny:hidden max-sm:text-base!">Đọc một từ, tàu chạy 200 mét<span className="short:hidden">, từ Dĩ An ra tới tận Hải Phòng</span>.</p>
          )}
          <div className="mt-5 flex flex-wrap gap-3 max-lg:hidden">
            <Button size="lg" to={readingPath(reading.id)}>{started ? 'Đọc tiếp' : 'Lên tàu'} <Icon name="arrowRight" /></Button>
            <Button className="sm:min-h-15" href="#kho-bai" variant="white">Xem cả {READINGS.length} bài</Button>
          </div>
        </div>
        <div className="relative z-10 order-3 bg-ice-navy p-3 pt-1 lg:bg-transparent lg:p-0">
          <TrapCard firstReading={reading.id} onRight={() => setBoost((value) => value + 1)} start={cards} />
        </div>
      </div>
      <TrainScene boost={boost} className="order-2 h-32 short:h-24 sm:-mt-6 tiny:h-20! sm:h-52 lg:absolute lg:inset-x-0 lg:bottom-0 lg:mt-0 lg:h-64" />
    </section>
  )
}

function Today({ progress, next, dueCount }) {
  const day = progress.days?.[dayToKey(toDay())] ?? {}
  const done = [day.b > 0, day.s > 0, day.r > 0]
  const count = done.filter(Boolean).length
  // Biết em yếu chỗ nào thì giao đúng chỗ đó. Hôm nay làm rồi thì trả lại trò tính giờ.
  const weak = done[1] ? null : getTrapProfile(progress.read).top
  return (
    <section aria-labelledby="today-title" className="panel p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 px-3 sm:px-4">
        <h2 className="text-xl font-bold" id="today-title">Hôm nay</h2>
        <p className={`font-semibold ${count === 3 ? 'text-ice-right' : 'text-ice-muted'}`}>{count === 3 ? 'Trọn vẹn cả ba việc!' : `Xong ${count}/3`}</p>
      </div>
      <div className="mt-2">
        <QuestRow action="Đọc" done={done[0]} icon="book" text={done[0] ? 'Tàu đã chạy thêm một đoạn' : next.ask} title="Đọc một bài" to={readingPath(next.id)} />
        {weak
          ? <QuestRow action="Gỡ" icon="flag" text={`Bẫy em hay dính nhất, ${weak.left} lần. Luyện riêng 6 câu.`} title={`Gỡ bẫy “${weak.name}”`} to={drillPath(weak.id)} />
          : <QuestRow action="Soi" done={done[1]} icon="flag" text={progress.read?.best ? `Kỷ lục của em: ${progress.read.best} câu` : 'Xem trong 90 giây em soi được mấy câu'} title="Soi bẫy 90 giây" to="/doc-hieu/soi-bay" />}
        <QuestRow action="Ôn" done={done[2]} icon="refresh" idle={!dueCount && !done[2]} text={dueCount ? `${dueCount} từ sắp quên đang chờ` : done[2] ? 'Từ cũ vẫn còn trong đầu' : 'Lưu từ trong bài đọc, mai ICE nhắc em ôn'} title="Ôn từ đã lưu" to="/on-tap" />
      </div>
    </section>
  )
}

// Kho bài theo unit chỉ gồm ba mức đầu. Mấy bài khó ngang đề thi đứng riêng, xếp thành từng bộ: bài 8 câu rồi bài 10 câu là trọn phần đọc hiểu của một đề.
const BANK = READINGS.filter(({ level }) => level !== 'D')

function RealSize({ read }) {
  const [chosen, setChosen] = useState(null)
  const counts = REAL_PAIRS.map((pair) => pair.filter(({ id }) => read?.done?.[id]).length)
  // Mở sẵn bộ đang làm dở, không có thì bộ đầu tiên chưa làm.
  const active = chosen ?? Math.max(counts.includes(1) ? counts.indexOf(1) : counts.indexOf(0), 0)
  return (
    <section aria-labelledby="real-title" className="mt-14 grid gap-x-9 gap-y-5 rounded-3xl bg-ice-navy px-5 py-7 text-white sm:p-9 lg:grid-cols-[1fr_2fr]">
      <div className="min-w-0">
        <h2 className="display-3 text-white" id="real-title">{REAL_PAIRS.length} bộ đọc hiểu khó ngang đề thật</h2>
        <p className="mt-1.5 leading-relaxed text-white/85">Mỗi bộ gồm một bài 8 câu và một bài 10 câu, trọn phần đọc hiểu của một đề: 18 câu trong 25 phút. Câu dài và chữ khó ngang đề thi 2026. Đọc quen mấy bài Khó rồi hãy thử.</p>
        <div aria-label="Chọn bộ" className="mt-5 grid grid-cols-5 gap-2" role="tablist">
          {REAL_PAIRS.map(([{ id }], index) => {
            const { full, right, total } = getPair(read, id)
            const on = index === active
            return (
              <button aria-controls={`bo-${index + 1}`} aria-selected={on} className={`min-h-14 rounded-2xl py-1.5 text-center leading-tight transition-colors ${on ? 'bg-ice-gold text-ice-navy' : 'bg-white/12 text-white hover:bg-white/22'}`} id={`tab-bo-${index + 1}`} key={id} onClick={() => setChosen(index)} role="tab" type="button">
                <span className="block font-bold">Bộ {index + 1}</span>
                <span className="block text-sm tabular-nums">{full ? `${right}/${total}` : counts[index] ? 'Đang dở' : `${total} câu`}</span>
              </button>
            )
          })}
        </div>
      </div>
      {REAL_PAIRS.map((pair, index) => (
        <div aria-labelledby={`tab-bo-${index + 1}`} className="min-w-0" hidden={index !== active} id={`bo-${index + 1}`} key={pair[0].id} role="tabpanel">
          <ul className="-mx-5 flex snap-x gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 *:w-[84%] *:max-w-sm *:shrink-0 *:snap-start sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 sm:*:w-auto sm:*:max-w-none">
            {pair.map((reading) => <li key={reading.id}><StoryCard reading={reading} reason={read?.done?.[reading.id] && `Đã đọc, ${read.done[reading.id].s} sao`} /></li>)}
          </ul>
        </div>
      ))}
    </section>
  )
}

function Library({ read, start }) {
  const [chosen, setChosen] = useState(null)
  const active = chosen ?? start
  const tabsRef = useRef(null)
  // Trên điện thoại dãy unit cuộn ngang: kéo unit đang mở vào tầm mắt, không đụng tới vị trí cuộn của trang.
  useEffect(() => {
    const list = tabsRef.current
    const tab = list?.querySelector(`#tab-${active}`)
    if (tab) list.scrollTo({ left: tab.offsetLeft - list.offsetLeft - 20, behavior: 'smooth' })
  }, [active])
  return (
    <section aria-labelledby="kho-bai" className="mt-14">
      <h2 className="display-3 scroll-mt-28" id="kho-bai">{BANK.length} bài theo 10 unit Tiếng Anh 12</h2>
      <p className="mt-1 max-w-2xl leading-relaxed text-ice-muted">Chủ đề bám đúng sách đang học. Mỗi unit một bài dễ để làm quen, một bài kiểu 8 câu và một bài kiểu 10 câu như đề thi. Mở hết, thích bài nào đọc bài đó.</p>
      <div aria-label="Chọn unit" className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:px-0" ref={tabsRef} role="tablist">
        {UNITS.map((unit) => {
          const finished = BANK.filter((reading) => reading.unit === unit.id && read?.done?.[reading.id]).length
          const on = unit.id === active
          return (
            <button aria-controls={`unit-${unit.id}`} aria-selected={on} className={`flex min-h-12 shrink-0 items-center gap-2 rounded-2xl px-4 font-semibold transition-colors ${on ? 'bg-ice-navy text-white' : 'bg-white text-ice-navy shadow-[inset_0_0_0_0.1rem_var(--color-ice-line)] hover:bg-ice-sky'}`} id={`tab-${unit.id}`} key={unit.id} onClick={() => setChosen(unit.id)} role="tab" type="button">
              <span className={`grid size-6 place-items-center rounded-full text-sm font-extrabold ${finished === 3 ? 'bg-ice-gold text-ice-navy' : on ? 'bg-white/20' : 'bg-ice-sky'}`}>{finished === 3 ? <Icon name="check" size="0.9rem" strokeWidth={3.4} /> : unit.id}</span>
              {unit.title}
            </button>
          )
        })}
      </div>
      {UNITS.map((unit) => (
        <div aria-labelledby={`tab-${unit.id}`} className="mt-4" hidden={unit.id !== active} id={`unit-${unit.id}`} key={unit.id} role="tabpanel">
          <p className="mb-3 font-semibold text-ice-muted">Unit {unit.id}: <span lang="en">{unit.english}</span></p>
          <ul className="grid gap-3 sm:grid-cols-3 sm:gap-5">
            {BANK.filter((reading) => reading.unit === unit.id).map((reading) => <li key={reading.id}><ReadingRow reading={reading} result={read?.done?.[reading.id]} /></li>)}
          </ul>
        </div>
      ))}
    </section>
  )
}

function Traps({ read }) {
  const { rows, total, top } = getTrapProfile(read)
  return (
    <section aria-labelledby="traps-title" className="mt-14 grid gap-x-10 gap-y-5 lg:grid-cols-[1fr_1.7fr]">
      <div>
        <h2 className="display-3" id="traps-title">{Object.keys(TRAPS).length} kiểu bẫy trong câu đọc hiểu</h2>
        {top ? (
          <div className="mt-4 rounded-3xl bg-ice-gold-100 p-5">
            <p className="text-lg font-bold text-ice-navy">Em hay dính nhất: {top.name} ({top.left} lần)</p>
            <p className="mt-1 leading-relaxed">{top.tip}</p>
            <Button className="mt-4" to={drillPath(top.id)}>Luyện gỡ bẫy này <Icon name="arrowRight" /></Button>
          </div>
        ) : (
          <p className="mt-2 leading-relaxed">Chọn sai trong bài nào ICE cũng chỉ ra em dính kiểu gì. {total ? 'Đọc thêm vài bài là biết em hay dính kiểu nào nhất.' : 'Làm vài bài là em biết mình hay dính kiểu nào nhất.'} Chạm vào một kiểu để luyện riêng 6 câu có bẫy đó.</p>
        )}
      </div>
      <ul className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
        {rows.map((row) => (
          <li key={row.id}>
            <Link className="group flex h-full items-center gap-3 rounded-r-2xl border-l-4 border-ice-line py-1.5 pl-4 pr-3 transition-colors hover:border-ice-gold hover:bg-white" to={drillPath(row.id)}>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3 font-bold text-ice-navy">{row.name}{row.count > 0 && <span className={`text-sm font-semibold tabular-nums ${row.left ? 'text-ice-wrong' : 'text-ice-right'}`}>{row.left ? `dính ${row.left} lần` : 'đã gỡ'}</span>}</span>
                <span className="block leading-snug">{row.text}</span>
              </span>
              <Icon className="shrink-0 text-ice-blue transition-transform group-hover:translate-x-0.5" name="arrowRight" size="1.1rem" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

const REASONS = [
  ['Đoán trước rồi mới đọc', 'Đoán một câu trước khi đọc khiến em đọc để tìm câu trả lời chứ không lướt cho xong. Gộp nhiều thí nghiệm, người đoán trước nhớ tốt hơn rõ rệt, kể cả khi đoán sai.'],
  ['Mỗi câu sai có tên', 'Biết mình sai vì “nói quá” hay “chép chữ” thì lần sau mới tránh được. Lời giải có giải thích giúp nhớ hơn hẳn chỉ báo đúng sai.'],
  ['Đúng kiểu câu của đề', 'Đọc hiểu chiếm 18 trên 40 câu, gần nửa đề. Bài Vừa và bài Khó xếp kiểu câu y như đề 2026, chữ nhẹ hơn một chút để em luyện cách nghĩ trước. Quen rồi thì thử mấy bài khó ngang đề thật.'],
]

/** Trang chính của phần đọc hiểu. `children` là phần bài do thầy cô đăng thêm. */
export function ReadingHome({ children }) {
  const { words, progress } = useStudy()
  const { read } = progress
  const journey = useMemo(() => getJourney(read), [read])
  const picks = useMemo(() => getPicks(read), [read])
  const today = toDay()
  const dueCount = Object.values(words).filter((item) => !item.del && (item.due ?? 0) <= today).length
  const started = journey.count > 0
  return (
    <>
      <Hero cards={read?.cards ?? 0} journey={journey} picks={picks} />
      <section aria-labelledby="picks-title" className="mt-10">
        <h2 className="display-3" id="picks-title">{started ? 'Ga kế tiếp, em đọc chuyện nào?' : 'Em tò mò chuyện nào?'}</h2>
        <ul className="-mx-5 mt-4 flex snap-x gap-4 overflow-x-auto scroll-px-5 px-5 pb-3 *:w-[82%] *:max-w-sm *:shrink-0 *:snap-start lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-5 lg:overflow-visible lg:px-0 lg:*:w-auto lg:*:max-w-none">
          {picks.map(({ reading, reason }, index) => <li key={reading.id}><StoryCard eager={index === 0} reading={reading} reason={started ? reason : undefined} /></li>)}
        </ul>
      </section>
      <div className="mt-10 grid gap-5 *:min-w-0 lg:grid-cols-[1.5fr_1fr]">
        <Today dueCount={dueCount} next={picks[0].reading} progress={progress} />
        <WeekStreak days={progress.days} />
      </div>
      <Library read={read} start={started ? picks[0].reading.unit : 1} />
      <RealSize read={read} />
      <section aria-labelledby="cards-title" className="mt-14">
        <h2 className="display-3" id="cards-title">{STATIONS.length - 1} ga, {STATIONS.length - 1} tấm bưu thiếp</h2>
        <p className="mt-1 max-w-2xl leading-relaxed text-ice-muted">Tàu theo đúng cây số của đường sắt Bắc Nam, tới Hà Nội thì rẽ xuống Hải Phòng. Tới ga nào, em mở được tấm ảnh và vài dòng tiếng Anh về nơi đó.</p>
        <RailLine className="mt-5" journey={journey} />
        <Postcards journey={journey} />
      </section>
      <Traps read={read} />
      {children}
      {started && <div className="mt-10"><KeepProgress title={`Giữ ${formatKm(journey.km)} em đã đi`} /></div>}
      <ReasonList reasons={REASONS} title="Vì sao đọc kiểu này lên điểm?">
        <ul className="mt-2 grid list-disc gap-2 pl-5 leading-relaxed">
          <li>Đoán trước khi đọc: <a className="link" href="https://doi.org/10.3758/s13423-023-02353-8" rel="noreferrer" target="_blank">St. Hilaire và cộng sự (2024)</a>, tổng hợp trên Psychonomic Bulletin & Review.</li>
          <li>Lời giải có giải thích: <a className="link" href="https://doi.org/10.3102/0034654314564881" rel="noreferrer" target="_blank">Van der Kleij và cộng sự (2015)</a>, tổng hợp trên Review of Educational Research.</li>
          <li>Hình ảnh giúp hiểu bài: <a className="link" href="https://doi.org/10.1177/2332858420901696" rel="noreferrer" target="_blank">Guo và cộng sự (2020)</a>, gộp 39 nghiên cứu.</li>
          <li>Chủ đề theo sách Tiếng Anh 12 Global Success (bộ Kết nối tri thức) và Chương trình môn Tiếng Anh 2018. Mỗi bài đọc ghi rõ nguồn dữ kiện ở cuối bài.</li>
        </ul>
      </ReasonList>
    </>
  )
}
