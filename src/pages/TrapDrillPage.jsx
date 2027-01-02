import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { IceBurst } from '../components/climb/ClimbBits'
import { useChoiceKeys } from '../components/climb/ClimbGame'
import { CourseStrip } from '../components/CourseStrip'
import { Icon } from '../components/Icon'
import { Line } from '../components/reading/Passage'
import { Explain, Stem } from '../components/reading/ReadingPlayer'
import { Choices } from '../components/study/ReviewSession'
import { BackLink, Button } from '../components/ui'
import { loadReading, READINGS } from '../content/reading'
import { useGuestMode } from '../hooks/useGuestMode'
import { useQuietChat } from '../hooks/useQuietChat'
import { useStudy } from '../hooks/useStudy'
import { drillPath, getContext, getTrapProfile, getTrapQuestions, TRAPS } from '../study/reading'
import { SKILLS } from '../study/skills'
import { recordDrill } from '../study/store'
import { playSound } from '../utils/sound'

const COUNT = 6
const shuffle = (list) => list.map((item) => [Math.random(), item]).sort(([a], [b]) => a - b).map(([, item]) => item)

/** Câu thật có đáp án gài đúng bẫy này, mỗi bài một câu, bài dễ trước. Các bộ khó ngang đề để dành cho lúc làm thử. */
async function loadDrill(trap) {
  const list = shuffle(READINGS.filter(({ level }) => level !== 'D'))
  const found = []
  for (let from = 0; from < list.length && found.length < COUNT; from += COUNT) {
    const readings = await Promise.all(list.slice(from, from + COUNT).map(({ id }) => loadReading(id)))
    for (const reading of readings) {
      const [question] = shuffle(getTrapQuestions(reading, trap))
      if (question) found.push({ reading, question })
    }
  }
  return found.slice(0, COUNT).sort((a, b) => a.reading.level.localeCompare(b.reading.level))
}

/** Vừa đủ phần bài để trả lời: câu được trích, đoạn được hỏi, hoặc ý từng đoạn khi hỏi về cả bài. */
function Context({ reading, question }) {
  const { quote, parts } = getContext(reading, question)
  if (!quote && !parts) {
    return (
      <div className="mt-3 rounded-xl bg-ice-mist px-4 py-3">
        <p className="font-bold text-ice-navy">Ý chính từng đoạn của bài</p>
        <ol className="mt-1.5 grid gap-1.5 leading-snug">{reading.paragraphs.map(({ gist }, index) => <li className="flex gap-2" key={gist[0]}><strong className="text-ice-blue">{index + 1}.</strong> {gist[0]}</li>)}</ol>
      </div>
    )
  }
  const blocks = quote ? [quote] : parts.map((p) => reading.paragraphs[p].lines.map((_, s) => [p, s]))
  return (
    <div className="mt-3 rounded-xl bg-ice-mist px-4 py-3 font-paper text-[1.1rem] leading-relaxed text-[#17171c] [&_p+p]:mt-3" lang="en">
      {blocks.map((block) => <p key={String(block[0])}>{block.map(([p, s]) => <Line key={`${p},${s}`} text={reading.paragraphs[p].lines[s][0]} />)}</p>)}
    </div>
  )
}

function OtherTraps({ trap }) {
  const { progress } = useStudy()
  return (
    <section aria-labelledby="other-traps" className="mt-8">
      <h2 className="display-3" id="other-traps">Luyện bẫy khác</h2>
      <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {getTrapProfile(progress.read).rows.filter(({ id }) => id !== trap).map((row) => (
          <li key={row.id}>
            <Link className="panel flex h-full min-h-14 items-center gap-3 px-4 py-3 transition-transform hover:-translate-y-0.5" to={drillPath(row.id)}>
              <span className="min-w-0 flex-1 leading-snug"><strong className="text-ice-navy">{row.name}</strong>{row.left > 0 && <span className="text-sm font-semibold text-ice-wrong"> dính {row.left} lần</span>}<span className="block text-[0.95rem]">{row.text}</span></span>
              <Icon className="shrink-0 text-ice-blue" name="arrowRight" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Drill({ trap, onAgain }) {
  const { name, text, tip } = TRAPS[trap]
  const [items, setItems] = useState(null)
  const [at, setAt] = useState(0)
  const [picks, setPicks] = useState([])
  const areaRef = useRef(null)
  const guest = useGuestMode()
  const endRef = useRef(null)
  useQuietChat(areaRef)
  useEffect(() => {
    let alive = true
    loadDrill(trap).then((list) => alive && setItems(list), () => alive && setItems([]))
    return () => { alive = false }
  }, [trap])

  const item = items?.[at]
  const picked = picks[at]
  const answered = picked !== undefined
  const caught = picks.filter((pick, index) => pick === items[index].question.right).length
  const options = item ? item.question.options.map(([label], index) => ({ id: String(index), text: label, right: index === item.question.right })) : []
  useEffect(() => { if (answered) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, [answered])

  function pick(id) {
    const choice = Number(id)
    playSound(choice === item.question.right ? 'right' : 'wrong', caught + 1)
    setPicks([...picks, choice])
  }
  function next() {
    if (at + 1 === items.length) {
      recordDrill(trap, { caught, traps: picks.map((choice, index) => items[index].question.options[choice][1]).filter(Boolean) })
      playSound('done')
    }
    setAt(at + 1)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  useChoiceKeys({ options, onPick: item && !answered ? pick : null, onNext: answered ? next : null })

  if (items?.length && !item) {
    const won = caught >= items.length - 1
    return (
      <>
        <section className="relative mt-4 overflow-hidden rounded-3xl bg-ice-navy p-7 text-center text-white sm:p-10">
          {won && <IceBurst />}
          <h1 className="text-lg font-semibold text-white">{won ? `Em gỡ được bẫy “${name}” rồi!` : `Bẫy “${name}” vẫn còn bắt được em`}</h1>
          <p className="display-1 tabular-nums text-ice-gold">{caught}/{items.length} câu</p>
          <p className="mx-auto max-w-md leading-relaxed text-white/85">{won ? 'Lần tới gặp trong đề, em sẽ nhận ra ngay.' : `Nhớ nhé: ${tip}`}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button onClick={onAgain}><Icon name="refresh" /> Luyện 6 câu khác</Button>
            <Button to="/doc-hieu" variant="white">Về sân ga</Button>
          </div>
        </section>
        <OtherTraps trap={trap} />
        {guest && <CourseStrip title="Bẫy nào cũng có cách gỡ. Thầy cô chỉ em từng cái." />}
      </>
    )
  }

  return (
    <div ref={areaRef}>
      <h1 className="display-3 mt-3">Gỡ bẫy “{name}”</h1>
      {at === 0 && (
        <>
          <p className="mt-1 leading-relaxed">{text} Câu nào dưới đây cũng có một đáp án gài đúng bẫy này.</p>
          <p className="mt-3 rounded-2xl bg-ice-gold-100 px-4 py-3 leading-relaxed"><strong className="text-ice-navy">Mẹo:</strong> {tip}</p>
        </>
      )}
      {!items && <p className="mt-6 font-semibold text-ice-muted" role="status">Đang chọn câu cho em…</p>}
      {items?.length === 0 && <div className="panel mt-5 p-6"><p className="leading-relaxed">Mạng chập chờn nên chưa lấy được câu hỏi.</p><Button className="mt-4" onClick={onAgain}>Thử lại</Button></div>}
      {item && (
        <section aria-labelledby="stem" className="card-from-right panel mt-4 p-5 sm:p-7" key={at}>
          <div aria-hidden="true" className="flex gap-1.5">{items.map(({ question }, index) => <span className={`h-2 flex-1 rounded-full ${picks[index] === undefined ? (index === at ? 'bg-ice-gold' : 'bg-ice-line') : picks[index] === question.right ? 'bg-ice-right' : 'bg-ice-wrong'}`} key={index} />)}</div>
          <p className="mt-3 font-semibold leading-snug text-ice-blue">Câu {at + 1}/{items.length}: {SKILLS[item.question.kind].label}</p>
          <p className="text-sm text-ice-muted">Trong bài <span lang="en">“{item.reading.title}”</span></p>
          <Context question={item.question} reading={item.reading} />
          <h2 className="mt-4 font-paper text-[1.25rem] font-bold leading-snug text-[#17171c]" id="stem" lang="en"><Stem text={item.question.stem} /></h2>
          <div className="[&>div]:mt-4"><Choices onPick={pick} options={options} paper picked={answered ? String(picked) : undefined} /></div>
          <div aria-live="polite" className="scroll-mt-24" ref={endRef}>
            {answered && (
              <>
                <Explain picked={picked} proof={null} question={item.question} reading={item.reading} />
                <Button className="mt-4 w-full" onClick={next} size="lg">{at + 1 < items.length ? 'Câu tiếp' : 'Xem kết quả'} <Icon name="arrowRight" /></Button>
              </>
            )}
          </div>
        </section>
      )}
    </div>
  )
}

/** Luyện riêng một kiểu bẫy bằng câu thật trong kho bài. Làm đúng thì bẫy đó được gỡ khỏi hồ sơ. */
export function TrapDrillPage() {
  const { trap } = useParams()
  const [round, setRound] = useState(0)
  if (!Object.hasOwn(TRAPS, trap)) return <Navigate replace to="/doc-hieu" />
  return (
    <div className="shell pb-16">
      <div className="mx-auto max-w-2xl pt-4 sm:pt-6">
        <BackLink to="/doc-hieu">Chuyến tàu đọc hiểu</BackLink>
        <Drill key={`${trap}${round}`} onAgain={() => { setRound(round + 1); window.scrollTo({ top: 0, behavior: 'instant' }) }} trap={trap} />
      </div>
    </div>
  )
}
