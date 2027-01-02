import { useCallback, useEffect, useRef, useState } from 'react'
import { SKILLS } from '../../study/skills'
import { getHint, isTypedRight, splitExample, toStep } from '../../study/cards'
import { recordReview } from '../../study/store'
import { canListen, speak } from '../../utils/speech'
import { formatInlineText, textToHtml } from '../../utils/textFormatting'
import { Icon } from '../Icon'
import { Bubble, Button } from '../ui'

const LETTERS = ['A', 'B', 'C', 'D']
const RETRY_GAP = 3

const PROMPTS = {
  meaning: 'Từ này nghĩa là gì?',
  listen: 'Nghe rồi chọn nghĩa đúng',
  reverse: 'Chọn từ tiếng Anh',
  cloze: 'Chọn từ hợp với chỗ trống',
  type: 'Tự gõ từ tiếng Anh',
}

export function SpeakButton({ word, className = '', size = 'size-12' }) {
  return (
    <button
      aria-label={`Nghe phát âm từ ${word}`}
      className={`grid shrink-0 place-items-center rounded-full bg-white text-ice-navy shadow-md transition-transform hover:scale-105 ${size} ${className}`}
      onClick={() => speak(word)}
      type="button"
    >
      <Icon name="sound" size="1.5rem" />
    </button>
  )
}

/** Câu ví dụ có tô đậm từ đang học. */
export function Example({ card, className = '' }) {
  if (!card.exampleSentence) return null
  const parts = splitExample(card.exampleSentence, card.word)
  return (
    <p className={`leading-relaxed ${className}`}>
      <span lang="en">{parts ? <>{parts[0]}<mark className="rounded bg-ice-gold-200 px-0.5 font-semibold text-ice-navy">{parts[1]}</mark>{parts[2]}</> : card.exampleSentence}</span>
      {card.exampleSentenceTranslate && <span className="mt-0.5 block text-ice-muted">{card.exampleSentenceTranslate}</span>}
    </p>
  )
}

function LearnCard({ card }) {
  return (
    <div className="sheet relative px-5 py-8 sm:px-9">
      <p className="text-ice-muted">Từ mới, xem qua một lượt nhé</p>
      <div className="mt-2 flex items-start justify-between gap-4">
        <p className="min-w-0 break-words text-[clamp(1.9rem,1.5rem+2vw,3rem)] font-extrabold leading-tight tracking-tight" lang="en">{card.word}</p>
        <SpeakButton word={card.word} />
      </div>
      {(card.phonetic || card.pos) && <p className="mt-1 text-lg text-ice-gold-700">{card.phonetic} {card.pos && <span className="text-ice-muted">({card.pos})</span>}</p>}
      <p className="mt-5 text-2xl font-bold">{card.meaning}</p>
      <Example card={card} className="mt-4 text-lg" />
    </div>
  )
}

function Prompt({ step }) {
  const { card, type } = step
  if (type === 'listen') {
    return (
      <div className="mt-4 flex items-center gap-4">
        <SpeakButton size="size-16" word={card.word} />
        <p className="text-ice-muted">Bấm loa để nghe lại</p>
      </div>
    )
  }
  if (type === 'cloze') {
    const [before, , after] = splitExample(card.exampleSentence, card.word)
    return (
      <div className="mt-3 font-paper text-[1.3rem] leading-relaxed text-[#17171c]">
        <p lang="en">{before}<span className="mx-1 inline-block w-24 border-b-2 border-ice-navy align-baseline"><span className="sr-only">chỗ trống</span></span>{after}</p>
        {card.exampleSentenceTranslate && <p className="mt-1 font-sans text-base text-ice-muted">{card.exampleSentenceTranslate}</p>}
      </div>
    )
  }
  const english = type === 'meaning'
  return (
    <>
      <p className={`mt-1 break-words font-extrabold leading-tight tracking-tight ${english ? 'text-[clamp(1.9rem,1.5rem+2vw,3rem)]' : 'text-[clamp(1.6rem,1.3rem+1.5vw,2.3rem)]'}`} lang={english ? 'en' : undefined}>
        {english ? card.word : card.meaning}
      </p>
      {english && card.phonetic && <p className="mt-1 text-lg text-ice-gold-700">{card.phonetic}</p>}
    </>
  )
}

export function Choices({ options, picked, onPick, paper }) {
  return (
    <div className="mt-6 grid gap-2">
      {options.map((option, index) => {
        const tone = !picked ? undefined : option.right ? 'right' : picked === option.id ? 'wrong' : undefined
        return (
          <button
            aria-pressed={picked === option.id}
            className={`flex min-h-14 items-center gap-4 rounded-2xl px-3 py-2 text-left font-medium text-ice-navy disabled:cursor-default ${
              { right: 'bg-ice-right-soft', wrong: 'bg-ice-wrong-soft' }[tone] ?? (picked ? 'opacity-60' : 'bg-white/70 shadow-[inset_0_0_0_0.09rem_var(--color-ice-line)] hover:bg-ice-gold-100')
            }`}
            disabled={Boolean(picked)}
            key={option.id}
            onClick={() => onPick(option.id)}
            type="button"
          >
            <Bubble on={tone} size="2.3rem">{LETTERS[index]}</Bubble>
            {paper
              ? <span className="min-w-0 break-words font-paper text-[1.12rem] leading-snug text-[#17171c]" dangerouslySetInnerHTML={{ __html: formatInlineText(option.text) }} />
              : <span className="min-w-0 break-words" lang={option.lang}>{option.text}</span>}
          </button>
        )
      })}
    </div>
  )
}

function TypeAnswer({ card, answered, onAnswer }) {
  const [value, setValue] = useState('')
  return (
    <form
      className="mt-6"
      onSubmit={(event) => {
        event.preventDefault()
        if (value.trim() && !answered) onAnswer(isTypedRight(value, card.word))
      }}
    >
      <p aria-hidden="true" className="mb-2 font-mono text-lg tracking-[0.18em] text-ice-muted">{getHint(card.word)}</p>
      <div className="flex flex-wrap gap-3">
        <input
          aria-label="Từ tiếng Anh"
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          className="field min-w-48 flex-1 text-lg"
          disabled={answered}
          lang="en"
          onChange={(event) => setValue(event.target.value)}
          spellCheck="false"
          value={value}
        />
        {!answered && <Button disabled={!value.trim()} type="submit" variant="navy">Kiểm tra</Button>}
      </div>
      {!answered && <button className="link mt-3 min-h-11" onClick={() => onAnswer(false)} type="button">Mình chưa nhớ từ này</button>}
    </form>
  )
}

function MistakeCard({ step, picked, onPick }) {
  const { item, passage } = step
  const options = item.o.map((text, index) => ({ id: LETTERS[index], text, right: LETTERS[index] === item.a })).filter((option) => option.text)
  return (
    <div className="sheet px-5 py-7 sm:px-9">
      <p className="text-ice-muted">Câu em từng sai{item.from && <> trong {item.from}</>}{SKILLS[item.sk] && <>, dạng {SKILLS[item.sk].label.toLocaleLowerCase('vi-VN')}</>}</p>
      {passage && (
        <details className="group mt-3 rounded-xl bg-ice-navy/5 px-4" open={passage.length < 900}>
          <summary className="flex min-h-12 list-none items-center justify-between gap-3 font-bold [&::-webkit-details-marker]:hidden">
            Bài đọc <Icon className="transition-transform group-open:rotate-180" name="chevronDown" />
          </summary>
          <div aria-label="Bài đọc" className="exam-text max-h-80 overflow-y-auto pb-4 font-paper text-[1.05rem] leading-relaxed text-[#17171c]" dangerouslySetInnerHTML={{ __html: textToHtml(passage) }} lang="en" role="region" tabIndex={0} />
        </details>
      )}
      <div className="exam-text mt-4 font-paper text-[1.18rem] font-bold leading-relaxed text-[#17171c]" dangerouslySetInnerHTML={{ __html: textToHtml(item.q) }} />
      <Choices onPick={onPick} options={options} paper picked={picked} />
    </div>
  )
}

function Feedback({ step, right }) {
  const { card, item } = step
  return (
    <div className={`animate-rise mt-4 rounded-2xl px-5 py-4 ${right ? 'bg-ice-right-soft' : 'bg-ice-wrong-soft'}`}>
      <p className={`text-lg font-extrabold ${right ? 'text-ice-right' : 'text-ice-wrong'}`}>
        {right ? 'Chính xác!' : card ? 'Chưa đúng, xem lại nhé' : `Chưa đúng, đáp án là ${item.a}`}
      </p>
      {card && (
        <div className="mt-2 flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-lg"><strong className="text-ice-navy" lang="en">{card.word}</strong> {card.phonetic && <span className="text-ice-muted">{card.phonetic}</span>}<br />{card.meaning}</p>
            {step.type !== 'cloze' && <Example card={card} className="mt-2" />}
          </div>
          <SpeakButton word={card.word} />
        </div>
      )}
      {item?.x && <p className="mt-2 break-words leading-relaxed" dangerouslySetInnerHTML={{ __html: formatInlineText(item.x).replace(/\n/g, '<br>') }} />}
      {item && !right && SKILLS[item.sk] && <p className="mt-2 leading-relaxed"><strong className="text-ice-navy">Mẹo:</strong> {SKILLS[item.sk].tip}</p>}
    </div>
  )
}

/**
 * Một buổi ôn. `session` lấy từ buildSession(); `practice` là ôn thêm, không đổi lịch nhắc.
 * Câu sai quay lại sau vài thẻ, chỉ lần trả lời đầu tiên được ghi vào lịch.
 */
export function ReviewSession({ session, practice = false, onFinish, onExit }) {
  const [steps, setSteps] = useState(session.steps)
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState(null)
  const [log, setLog] = useState({ right: 0, total: 0, missed: [] })
  const panelRef = useRef(null)
  const step = steps[index]
  const learning = step.type === 'learn'
  const { card } = step

  const giveAnswer = useCallback((right, picked) => {
    if (answer) return
    setAnswer({ right, picked })
    if (step.kind === 'word' && step.type !== 'listen' && right) speak(step.card.word)
    if (!step.repeat) {
      if (!practice) recordReview(step.kind === 'word' ? 'words' : 'mistakes', step.id, right)
      setLog((current) => ({
        right: current.right + (right ? 1 : 0),
        total: current.total + 1,
        missed: right ? current.missed : [...current.missed, step.kind === 'word' ? step.card.word : [step.item.no ? `Câu ${step.item.no}` : 'Một câu', step.item.from].filter(Boolean).join(', ')],
      }))
    }
    if (!right) {
      const again = step.kind === 'word' ? { ...toStep(step.card, 'meaning', session.pool), repeat: true } : { ...step, repeat: true }
      setSteps((current) => [...current.slice(0, index + 1 + RETRY_GAP), again, ...current.slice(index + 1 + RETRY_GAP)])
    }
  }, [answer, index, practice, session.pool, step])

  const next = useCallback(() => {
    if (learning) {
      // Xem xong thẻ mới thì vài thẻ sau hỏi lại ngay để nhớ được lần đầu.
      const check = toStep({ ...step.card, seen: true }, 'meaning', session.pool)
      setSteps((current) => [...current.slice(0, index + 1 + RETRY_GAP), check, ...current.slice(index + 1 + RETRY_GAP)])
    } else if (index + 1 >= steps.length) {
      onFinish(log)
      return
    }
    setAnswer(null)
    setIndex(index + 1)
  }, [index, learning, log, onFinish, session.pool, step, steps.length])

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true })
    const top = panelRef.current?.getBoundingClientRect().top ?? 0
    if (top < 0) window.scrollTo({ top: Math.max(0, window.scrollY + top - 96), behavior: 'instant' })
  }, [index])

  // Trên điện thoại, thanh tab và nút trợ lý ẩn trong buổi ôn, nếu không thì che mất nút “Tiếp” (xem TabBar, ChatWidget).
  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-quiz', 'lam')
    return () => root.removeAttribute('data-quiz')
  }, [])

  useEffect(() => {
    if (step.type === 'listen' && canListen()) speak(step.card.word)
  }, [step])

  const isChoice = !learning && step.type !== 'type'
  const options = step.kind === 'mistake' || !isChoice ? [] : step.choices.map((choice) => {
    const field = step.type === 'reverse' || step.type === 'cloze' ? 'word' : 'meaning'
    return { id: choice.id, text: choice[field], right: choice.id === card.id, lang: field === 'word' ? 'en' : undefined }
  })

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.target.closest?.('input, textarea, dialog')) return
      if (event.key === 'Enter' && (answer || learning) && !event.target.closest?.('button, a, summary')) {
        event.preventDefault()
        next()
      } else if (!answer && isChoice && /^[1-4a-d]$/i.test(event.key)) {
        const position = /\d/.test(event.key) ? Number(event.key) - 1 : LETTERS.indexOf(event.key.toUpperCase())
        if (step.kind === 'mistake') {
          if (step.item.o[position]) giveAnswer(LETTERS[position] === step.item.a, LETTERS[position])
        } else if (options[position]) giveAnswer(options[position].right, options[position].id)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <div className="mx-auto max-w-2xl pb-28 pt-5 max-lg:min-h-[calc(100dvh-4rem)] sm:pt-8 lg:pb-10">
      <div className="flex items-center gap-4">
        <button aria-label="Dừng buổi ôn" className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-ice-muted hover:bg-ice-sky hover:text-ice-navy" onClick={() => onExit(log)} type="button">
          <Icon name="close" size="1.5rem" />
        </button>
        <div aria-label="Tiến độ buổi ôn" aria-valuemax={steps.length} aria-valuemin={0} aria-valuenow={index} className="h-3 flex-1 overflow-hidden rounded-full bg-ice-sky" role="progressbar">
          <div className="h-full rounded-full bg-ice-gold transition-[width] duration-500" style={{ width: `${((index + (answer ? 1 : 0)) / steps.length) * 100}%` }} />
        </div>
        <p className="font-semibold tabular-nums text-ice-navy">{index + 1}/{steps.length}</p>
      </div>

      <div className="mt-5 outline-none" ref={panelRef} tabIndex={-1}>
        <div className="card-from-right" key={index}>
          {learning ? <LearnCard card={card} /> : step.kind === 'mistake' ? (
            <MistakeCard onPick={(id) => giveAnswer(id === step.item.a, id)} picked={answer?.picked} step={step} />
          ) : (
            <div className="sheet px-5 py-7 sm:px-9 sm:py-8">
              <p className="text-ice-muted">{PROMPTS[step.type]}</p>
              <Prompt step={step} />
              {step.type === 'type'
                ? <TypeAnswer answered={Boolean(answer)} card={card} onAnswer={giveAnswer} />
                : <Choices onPick={(id) => giveAnswer(id === card.id, id)} options={options} picked={answer?.picked} />}
            </div>
          )}
        </div>
        <div aria-live="polite">{answer && <Feedback right={answer.right} step={step} />}</div>
      </div>

      {(learning || answer) && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ice-line bg-white/95 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 lg:static lg:mt-6 lg:border-0 lg:bg-transparent lg:p-0">
          <Button className="mx-auto w-full max-w-2xl lg:w-auto lg:min-w-56" onClick={next} size="lg">
            {learning ? 'Nhớ rồi, tiếp' : index + 1 >= steps.length ? 'Xem kết quả' : 'Tiếp'} <Icon name="arrowRight" />
          </Button>
        </div>
      )}
    </div>
  )
}
