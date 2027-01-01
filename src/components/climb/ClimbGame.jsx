import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { splitExample } from '../../study/cards'
import { toTiles } from '../../study/climbSession'
import { playSound } from '../../utils/sound'
import { speak } from '../../utils/speech'
import { shuffleItems } from '../../utils/wordDeck'
import { Icon } from '../Icon'
import { Choices, Example, SpeakButton } from '../study/ReviewSession'
import { Button } from '../ui'
import { SoundToggle } from './ClimbBits'

const RETRY_GAP = 3
const PROMPTS = {
  guess: 'Từ tô vàng nghĩa là gì? Đoán thử, sai không sao.',
  match: 'Ghép từ với nghĩa',
  reverse: 'Chọn từ tiếng Anh',
  cloze: 'Chọn từ hợp với chỗ trống',
  meaning: 'Từ này nghĩa là gì?',
  listen: 'Nghe rồi chọn nghĩa đúng',
  spell: 'Ghép chữ thành từ',
}
const PRAISE = ['Chính xác!', 'Đúng rồi!', 'Chuẩn luôn!', 'Giỏi lắm!']

/** Ẩn thanh tab và nút trợ lý trong lúc chơi, trên điện thoại chúng che mất nút bấm. */
export function useFocusMode() {
  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-quiz', 'lam')
    return () => root.removeAttribute('data-quiz')
  }, [])
}

export const toOptions = (step) => {
  const field = step.type === 'reverse' || step.type === 'cloze' ? 'word' : 'meaning'
  return step.choices.map((choice) => ({ id: choice.id, text: choice[field], right: choice.id === step.card.id, lang: field === 'word' ? 'en' : undefined }))
}

/** Bấm phím 1 đến 4 để chọn, Enter để đi tiếp. */
export function useChoiceKeys({ options, onPick, onNext }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.target.closest?.('input, textarea, dialog')) return
      if (event.key === 'Enter' && onNext && !event.target.closest?.('button, a, summary')) {
        event.preventDefault()
        onNext()
      } else if (onPick && /^[1-4]$/.test(event.key) && options[Number(event.key) - 1]) onPick(options[Number(event.key) - 1].id)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })
}

export function Question({ step }) {
  const { card, type } = step
  if (type === 'listen') {
    return <div className="mt-4 flex items-center gap-4"><SpeakButton size="size-16" word={card.word} /><p className="text-ice-muted">Bấm loa để nghe lại</p></div>
  }
  if (type === 'guess') {
    const parts = splitExample(card.exampleSentence, card.word)
    return (
      <p className="mt-3 text-[1.35rem] font-medium leading-relaxed sm:text-2xl sm:leading-relaxed" lang="en">
        {parts ? <>{parts[0]}<mark className="rounded-md bg-ice-gold px-1 font-bold text-ice-navy">{parts[1]}</mark>{parts[2]}</> : card.word}
      </p>
    )
  }
  if (type === 'cloze') {
    const [before, , after] = splitExample(card.exampleSentence, card.word)
    return (
      <div className="mt-3 font-paper text-[1.35rem] leading-relaxed text-[#17171c]">
        <p lang="en">{before}<span className="mx-1 inline-block w-24 border-b-2 border-ice-navy align-baseline"><span className="sr-only">chỗ trống</span></span>{after}</p>
        {/* Kèm bản dịch: không có nó thì nhiều câu điền từ nào cũng xuôi. */}
        <p className="mt-1 font-sans text-base leading-relaxed text-ice-muted">{card.exampleSentenceTranslate}</p>
      </div>
    )
  }
  const english = type === 'meaning'
  return (
    <>
      <p className={`mt-1 break-words font-extrabold leading-tight tracking-tight ${english ? 'text-[clamp(1.9rem,1.5rem+2vw,3rem)]' : 'text-[clamp(1.6rem,1.3rem+1.5vw,2.3rem)]'}`} lang={english ? 'en' : undefined}>{english ? card.word : card.meaning}</p>
      {english && card.phonetic && <p className="mt-1 text-lg text-ice-gold-700">{card.phonetic}</p>}
    </>
  )
}

/** Ghép cặp: chạm một từ rồi chạm nghĩa của nó, thứ tự nào cũng được. */
function MatchBoard({ cards, onSolve, onMiss }) {
  const meanings = useMemo(() => shuffleItems(cards), [cards])
  const [chosen, setChosen] = useState(null)
  const [solved, setSolved] = useState([])
  const [wrong, setWrong] = useState(null)

  function pick(side, card) {
    if (solved.includes(card.id)) return
    setWrong(null)
    if (side === 'word') speak(card.word)
    if (!chosen || chosen.side === side) {
      setChosen({ side, id: card.id })
      playSound('tap')
      return
    }
    setChosen(null)
    if (chosen.id === card.id) {
      const next = [...solved, card.id]
      setSolved(next)
      playSound('right', next.length)
      if (next.length === cards.length) onSolve()
      return
    }
    const missed = side === 'word' ? card.id : chosen.id
    setWrong({ [side]: card.id, [chosen.side]: chosen.id })
    playSound('wrong')
    onMiss(missed)
  }

  const tile = (side, card, text, lang) => {
    const done = solved.includes(card.id)
    const on = chosen?.side === side && chosen.id === card.id
    const bad = wrong?.[side] === card.id
    return (
      <button
        aria-pressed={on}
        className={`flex min-h-16 w-full items-center justify-center rounded-2xl px-3 py-2 text-center font-semibold leading-snug text-ice-navy transition-colors disabled:cursor-default ${
          done ? 'bg-ice-right-soft opacity-55' : bad ? 'animate-shake bg-ice-wrong-soft' : on ? 'bg-ice-gold shadow-[0_0.2rem_0_var(--color-ice-gold-edge)]' : 'bg-white shadow-[inset_0_0_0_0.1rem_var(--color-ice-line),0_0.2rem_0_var(--color-ice-line)] hover:bg-ice-gold-50'}`}
        disabled={done}
        key={`${side}-${card.id}`}
        lang={lang}
        onClick={() => pick(side, card)}
        type="button"
      >
        <span className="min-w-0 break-words">{text}</span>
      </button>
    )
  }

  return (
    <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4">
      <div className="grid auto-rows-fr gap-2.5">{cards.map((card) => tile('word', card, card.word, 'en'))}</div>
      <div className="grid auto-rows-fr gap-2.5">{meanings.map((card) => tile('meaning', card, card.meaning))}</div>
    </div>
  )
}

/** Ghép chữ: chạm từng ô hoặc gõ bàn phím. Sai thì chữ rung và làm lại, không lộ đáp án ngay. */
function SpellBoard({ card, answer, onAnswer }) {
  const target = card.word.toLowerCase()
  const [tiles] = useState(() => toTiles(card.word))
  const [used, setUsed] = useState([])
  const [tries, setTries] = useState(0)
  const [shake, setShake] = useState(0)
  const typed = used.map((id) => tiles.find((tile) => tile.id === id).letter).join('')

  const add = useCallback((id) => {
    if (answer || used.includes(id)) return
    const next = [...used, id]
    const word = next.map((item) => tiles.find((tile) => tile.id === item).letter).join('')
    if (word.length < target.length) {
      playSound('tap')
      setUsed(next)
      return
    }
    if (word === target) {
      setUsed(next)
      onAnswer(tries === 0)
    } else if (tries >= 1) {
      onAnswer(false)
    } else {
      playSound('wrong')
      setTries(tries + 1)
      setShake((value) => value + 1)
      // Giữ lại phần đầu đã đúng để lần hai có chỗ bám.
      let keep = 0
      while (word[keep] === target[keep]) keep += 1
      setUsed(next.slice(0, keep))
    }
  }, [answer, onAnswer, target, tiles, tries, used])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (answer || event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key === 'Backspace') {
        event.preventDefault()
        setUsed((current) => current.slice(0, -1))
      } else if (/^[a-z]$/i.test(event.key)) {
        const tile = tiles.find((item) => item.letter === event.key.toLowerCase() && !used.includes(item.id))
        if (tile) add(tile.id)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [add, answer, tiles, used])

  const shown = answer ? target : typed
  return (
    <div className="mt-5">
      <p aria-label={`Đã ghép: ${typed || 'chưa có chữ nào'}`} className={`flex flex-wrap gap-1.5 ${shake ? 'animate-shake' : ''}`} key={shake} lang="en">
        {[...target].map((_, index) => (
          <span className={`grid h-12 w-9 place-items-center rounded-lg border-b-4 text-2xl font-extrabold sm:h-14 sm:w-11 ${answer ? (answer.right ? 'border-ice-right bg-ice-right-soft text-ice-right' : 'border-ice-wrong bg-ice-wrong-soft text-ice-wrong') : shown[index] ? 'border-ice-gold bg-ice-gold-100 text-ice-navy' : 'border-ice-line bg-white/70'}`} key={index}>{shown[index] ?? ''}</span>
        ))}
      </p>
      {!answer && (
        <>
          <div className="mt-6 flex flex-wrap gap-2">
            {tiles.map(({ id, letter }) => (
              <button aria-label={`Chữ ${letter}`} className="grid size-12 place-items-center rounded-xl bg-white text-xl font-bold text-ice-navy shadow-[inset_0_0_0_0.1rem_var(--color-ice-line),0_0.2rem_0_var(--color-ice-line)] hover:bg-ice-gold-50 disabled:opacity-25 disabled:shadow-none" disabled={used.includes(id)} key={id} onClick={() => add(id)} type="button">{letter}</button>
            ))}
            <button aria-label="Xóa chữ vừa chọn" className="grid size-12 place-items-center rounded-xl text-ice-muted hover:bg-ice-sky disabled:opacity-30" disabled={!used.length} onClick={() => setUsed(used.slice(0, -1))} type="button"><Icon name="arrowLeft" size="1.4rem" /></button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-5">
            <button className="link min-h-11" onClick={() => speak(card.word)} type="button">Nghe gợi ý</button>
            <button className="link min-h-11" onClick={() => onAnswer(false)} type="button">Em chưa nhớ</button>
            {tries > 0 && <span aria-live="polite" className="font-semibold text-ice-wrong">Chưa đúng, thử lại lần nữa.</span>}
          </div>
        </>
      )}
    </div>
  )
}

function Feedback({ step, right, streak }) {
  const { card } = step
  const guess = step.type === 'guess'
  const title = right ? (streak >= 3 ? `${streak} câu đúng liền!` : PRAISE[card.word.length % PRAISE.length]) : guess ? 'Giờ thì em biết rồi' : 'Chưa đúng, xem lại nhé'
  return (
    <div className={`animate-rise mt-4 rounded-2xl px-5 py-4 ${right ? 'bg-ice-right-soft' : guess ? 'bg-ice-gold-100' : 'bg-ice-wrong-soft'}`}>
      <p className={`text-lg font-extrabold ${right ? 'text-ice-right' : guess ? 'text-ice-gold-800' : 'text-ice-wrong'}`}>{title}</p>
      <div className="mt-2 flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <p><strong className="text-2xl font-extrabold text-ice-navy" lang="en">{card.word}</strong> <span className="text-ice-muted">{card.phonetic} ({card.pos})</span></p>
          <p className="text-lg font-semibold text-ice-navy">{card.meaning}</p>
          {guess ? <p className="mt-1.5 leading-relaxed">{card.exampleSentenceTranslate}</p> : <Example card={card} className="mt-1.5" />}
          {guess && card.extra && <p className="mt-1.5 text-sm leading-relaxed">Đi kèm: {card.extra}</p>}
        </div>
        <SpeakButton word={card.word} />
      </div>
    </div>
  )
}

export function GameBar({ value, total, onExit, streak = 0, label, children }) {
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <button aria-label="Dừng lại" className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-ice-muted hover:bg-ice-sky hover:text-ice-navy" onClick={onExit} type="button"><Icon name="close" size="1.5rem" /></button>
      <div aria-label={label} aria-valuemax={total} aria-valuemin={0} aria-valuenow={value} className="h-3.5 flex-1 overflow-hidden rounded-full bg-ice-line/70" role="progressbar">
        <div className="h-full rounded-full bg-ice-gold transition-[width] duration-500" style={{ width: `${(value / total) * 100}%` }} />
      </div>
      <p className={`flex min-w-11 items-center justify-end gap-0.5 font-extrabold tabular-nums ${streak >= 3 ? 'text-ice-gold-700' : 'text-ice-muted/60'}`} key={streak >= 3 ? streak : 'it'}>
        <span className={streak >= 3 ? 'animate-pop inline-flex items-center' : 'inline-flex items-center'}><Icon name="flame" size="1.3rem" /><span className="sr-only">Chuỗi đúng </span>{streak}</span>
      </p>
      {children}
    </div>
  )
}

export function NextBar({ onNext, children }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ice-line bg-white/95 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 lg:static lg:mt-6 lg:border-0 lg:bg-transparent lg:p-0">
      <Button className="mx-auto w-full max-w-2xl lg:w-auto lg:min-w-56" onClick={onNext} size="lg">{children} <Icon name="arrowRight" /></Button>
    </div>
  )
}

/**
 * Chơi một màn. Câu đoán và ghép cặp không tính điểm; lần nhớ lại đầu tiên của mỗi từ mới là thứ đưa vào lịch ôn.
 * Câu sai quay lại sau vài câu cho tới khi đúng.
 */
export function ClimbGame({ steps: first, cards, onFinish, onExit }) {
  const [steps, setSteps] = useState(first)
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState(null)
  const [streak, setStreak] = useState(0)
  const [best, setBest] = useState(0)
  const recall = useRef(new Map())
  const panelRef = useRef(null)
  const step = steps[index]
  useFocusMode()

  const mark = (id, right) => { if (!recall.current.has(id)) recall.current.set(id, right) }

  function bump(right) {
    const next = right ? streak + 1 : 0
    setStreak(next)
    setBest(Math.max(best, next))
    playSound(right ? 'right' : 'wrong', next)
  }

  function give(right, picked) {
    if (answer) return
    setAnswer({ right, picked })
    if (step.type === 'guess') playSound(right ? 'right' : 'tap')
    else bump(right)
    if (step.type !== 'listen') speak(step.card.word)
    if (step.type === 'guess') return
    mark(step.card.id, right)
    // Hỏi lại tối đa hai lần rồi để mai gặp, khỏi mắc kẹt mãi ở một từ. Câu nghe hỏi lại thì cho thấy chữ.
    if (!right && (step.repeat ?? 0) < 2) {
      const again = { ...step, id: `${step.id}+`, type: step.type === 'listen' ? 'meaning' : step.type, repeat: (step.repeat ?? 0) + 1 }
      setSteps((current) => [...current.slice(0, index + 1 + RETRY_GAP), again, ...current.slice(index + 1 + RETRY_GAP)])
    }
  }

  function next() {
    if (index + 1 >= steps.length) {
      onFinish({ results: cards.map((card) => [card, recall.current.get(card.id) ?? false]), best })
      return
    }
    setAnswer(null)
    setIndex(index + 1)
  }

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true })
    const top = panelRef.current?.getBoundingClientRect().top ?? 0
    if (top < 0) window.scrollTo({ top: Math.max(0, window.scrollY + top - 96), behavior: 'instant' })
  }, [index])
  useEffect(() => { if (step.type === 'listen') speak(step.card.word) }, [step])

  const choosing = step.choices?.length > 0
  const options = choosing ? toOptions(step) : []
  const pick = (id) => give(id === step.card.id, id)
  useChoiceKeys({ options, onPick: choosing && !answer ? pick : null, onNext: answer ? next : null })

  return (
    <div className="mx-auto max-w-2xl pb-28 pt-4 max-lg:min-h-[calc(100dvh-4rem)] sm:pt-7 lg:pb-10">
      <GameBar label="Tiến độ của màn" onExit={onExit} streak={streak} total={steps.length} value={index + (answer ? 1 : 0)}><SoundToggle className="-mr-2" /></GameBar>
      <div className="mt-4 outline-none" ref={panelRef} tabIndex={-1}>
        <div className="card-from-right" key={`${index}:${step.id}`}>
          <div className="sheet px-5 py-6 sm:px-9 sm:py-8">
            <p className="font-medium text-ice-muted">{PROMPTS[step.type]}</p>
            {step.type === 'match' ? (
              <MatchBoard cards={step.cards} onMiss={() => setStreak(0)} onSolve={() => setAnswer({ right: true })} />
            ) : step.type === 'spell' ? (
              <>
                <p className="mt-1 text-[clamp(1.5rem,1.2rem+1.5vw,2.1rem)] font-extrabold leading-tight">{step.card.meaning}</p>
                <SpellBoard answer={answer} card={step.card} onAnswer={give} />
              </>
            ) : (
              <><Question step={step} /><Choices onPick={pick} options={options} picked={answer?.picked} /></>
            )}
          </div>
        </div>
        <div aria-live="polite">{answer && step.card && <Feedback right={answer.right} step={step} streak={streak} />}</div>
      </div>
      {answer && <NextBar onNext={next}>{index + 1 >= steps.length ? 'Xem kết quả' : 'Tiếp'}</NextBar>}
    </div>
  )
}

/** Bài kiểm tra: không báo đúng sai từng câu, có nút "Em chưa biết" để khỏi đoán mò. */
export function QuizRun({ steps, label, onDone, onExit }) {
  const [index, setIndex] = useState(0)
  const answers = useRef([])
  const step = steps[index]
  const options = toOptions(step)
  useFocusMode()

  function pick(id) {
    playSound('tap')
    answers.current.push({ card: step.card, right: id === step.card.id, skipped: id === null })
    if (index + 1 >= steps.length) onDone(answers.current)
    else setIndex(index + 1)
  }
  useChoiceKeys({ options, onPick: pick })

  return (
    <div className="mx-auto max-w-2xl pb-10 pt-4 max-lg:min-h-[calc(100dvh-4rem)] sm:pt-7">
      <div className="flex items-center gap-3">
        <button aria-label="Dừng lại" className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-ice-muted hover:bg-ice-sky hover:text-ice-navy" onClick={onExit} type="button"><Icon name="close" size="1.5rem" /></button>
        <p className="flex-1 font-bold text-ice-navy">{label}</p>
        <p className="font-semibold tabular-nums text-ice-navy">{index + 1}/{steps.length}</p>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-ice-line/70"><div className="h-full rounded-full bg-ice-gold transition-[width] duration-300" style={{ width: `${(index / steps.length) * 100}%` }} /></div>
      <div className="card-from-right mt-4" key={index}>
        <div className="sheet px-5 py-6 sm:px-9 sm:py-8">
          <p className="font-medium text-ice-muted">{PROMPTS[step.type]}</p>
          <Question step={step} />
          <Choices onPick={pick} options={options} />
          <button className="link mt-3 min-h-11" onClick={() => pick(null)} type="button">Em chưa biết từ này</button>
        </div>
      </div>
    </div>
  )
}

