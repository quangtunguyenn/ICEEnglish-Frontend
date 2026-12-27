import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { speak } from '../../utils/speech'
import { createQuiz, shuffleOrder } from '../../utils/wordDeck'
import { Mascot } from '../Brand'
import { Icon } from '../Icon'
import { Bubble, Button } from '../ui'
import { VocabularyFlashcard } from '../VocabularyFlashcard'

const LETTERS = ['A', 'B', 'C', 'D']

function QuizCard({ word, choices, picked, onPick }) {
  return (
    <div className="sheet px-5 py-7 sm:px-9 sm:py-9">
      <p className="text-ice-muted">Từ này nghĩa là gì?</p>
      <p className="mt-1 break-words text-[clamp(1.9rem,1.5rem+2vw,3rem)] font-extrabold leading-tight tracking-tight" lang="en">{word.word}</p>
      {word.phonetic && <p className="mt-1 text-lg text-ice-gold-700">{word.phonetic}</p>}
      <div className="mt-6 grid gap-2">
        {choices.map((choice, index) => {
          const correct = choice.id === word.id
          const tone = !picked ? undefined : correct ? 'right' : picked === choice.id ? 'wrong' : undefined
          return (
            <button
              aria-pressed={picked === choice.id}
              className={`flex min-h-14 items-center gap-4 rounded-2xl px-3 py-2 text-left font-medium text-ice-navy disabled:cursor-default ${
                { right: 'bg-ice-right-soft', wrong: 'bg-ice-wrong-soft' }[tone] ?? (picked ? 'opacity-60' : 'hover:bg-ice-gold-100')
              }`}
              disabled={Boolean(picked)}
              key={choice.id}
              onClick={() => onPick(choice.id)}
              type="button"
            >
              <Bubble on={tone} size="2.3rem">{LETTERS[index]}</Bubble>
              <span className="min-w-0 break-words">{choice.meaning}</span>
            </button>
          )
        })}
      </div>
      <p aria-live="polite" className="mt-4 min-h-7 font-bold">
        {picked && (picked === word.id
          ? <span className="text-ice-right">Chính xác!</span>
          : <span className="text-ice-wrong">Chưa đúng. {word.word} nghĩa là {word.meaning}.</span>)}
      </p>
    </div>
  )
}

function DeckSummary({ mode, total, wrongWords, onQuiz, onRestart, onReviewWrong, nextAction }) {
  const correct = total - wrongWords.length
  const perfect = mode === 'quiz' && !wrongWords.length
  return (
    <div className="panel animate-rise px-6 py-9 text-center sm:py-11">
      <Mascot className="mx-auto h-36 w-auto" pose={mode === 'flip' || perfect ? 'anmung' : 'suynghi'} sizes="15rem" />
      <h2 className="mt-5 text-2xl font-extrabold">
        {mode === 'flip' ? `Xong ${total} từ!` : perfect ? `Nhớ trọn ${total} từ!` : `Đúng ${correct}/${total} từ`}
      </h2>
      <p className="mx-auto mt-2 max-w-md leading-relaxed">
        {mode === 'flip'
          ? 'Giờ làm trắc nghiệm để biết mình nhớ được bao nhiêu.'
          : perfect ? 'Lưu bộ này lại, ICE nhắc bạn ôn đúng lúc sắp quên.' : 'Xem lại mấy từ này một lượt nữa là nhớ.'}
      </p>
      {mode === 'quiz' && wrongWords.length > 0 && (
        <ul className="mx-auto mt-5 flex max-w-xl flex-wrap justify-center gap-2">
          {wrongWords.map((word) => <li className="rounded-xl bg-ice-wrong-soft px-3 py-1.5 font-semibold text-ice-wrong" key={word.id} lang="en">{word.word}</li>)}
        </ul>
      )}
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {mode === 'flip'
          ? <Button onClick={onQuiz}>Làm trắc nghiệm</Button>
          : wrongWords.length > 0 && <Button onClick={onReviewWrong}>Ôn lại {wrongWords.length} từ chưa nhớ</Button>}
        <Button onClick={onRestart} variant="white"><Icon name="refresh" /> Học lại từ đầu</Button>
        {nextAction}
      </div>
    </div>
  )
}

/**
 * Bộ thẻ từ: lật thẻ rồi trắc nghiệm, có xáo thẻ, vuốt trái phải và phím tắt.
 * Đổi danh sách từ thì truyền `key` mới để bắt đầu lại. `onSave` và `isSaved` nối với sổ từ của người học.
 */
export function WordDeck({ words, quizOptions = words, onSave, isSaved, showList = true, nextAction }) {
  const [mode, setMode] = useState('flip')
  const [order, setOrder] = useState(() => words.map((_, index) => index))
  const [shuffled, setShuffled] = useState(false)
  const [index, setIndex] = useState(0)
  const [forward, setForward] = useState(true)
  const [flipped, setFlipped] = useState(false)
  const [results, setResults] = useState({})
  const [round, setRound] = useState(0)
  const touchRef = useRef(null)

  const deck = useMemo(() => order.map((position) => words[position]), [order, words])
  // `round` tăng mỗi lần học lại để các lựa chọn được xáo mới.
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  const quiz = useMemo(() => createQuiz(deck, quizOptions), [deck, quizOptions, round])
  const total = deck.length
  const finished = index >= total
  const word = deck[index]
  const picked = word ? results[word.id] ?? '' : ''
  const canQuiz = quiz.some((choices) => choices.length > 1)
  const answered = deck.filter((item) => results[item.id]).length
  const wrongWords = deck.filter((item) => results[item.id] !== item.id)
  const correctCount = deck.filter((item) => results[item.id] === item.id).length

  const go = useCallback((next) => {
    setForward(next >= index)
    setIndex(Math.max(0, Math.min(total, next)))
    setFlipped(false)
  }, [index, total])

  function restart(nextOrder = words.map((_, position) => position), nextMode = mode, nextShuffled = false) {
    setOrder(nextOrder)
    setMode(nextMode)
    setShuffled(nextShuffled)
    setForward(true)
    setIndex(0)
    setFlipped(false)
    setResults({})
    setRound((value) => value + 1)
  }

  function changeMode(nextMode) {
    if (nextMode === mode) return
    setMode(nextMode)
    setFlipped(false)
    if (finished) setIndex(0)
  }

  const pick = useCallback((choiceId) => {
    if (!word) return
    setResults((current) => (current[word.id] ? current : { ...current, [word.id]: choiceId }))
  }, [word])

  useEffect(() => {
    if (finished) return undefined
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.target.closest?.('input, textarea, select, dialog')) return
      if (event.key === 'ArrowRight') go(index + 1)
      else if (event.key === 'ArrowLeft') go(index - 1)
      else if (event.key === 'Home') go(0)
      else if (event.key === ' ' && mode === 'flip' && !event.target.closest?.('button, a, summary')) setFlipped((value) => !value)
      else if (mode === 'quiz' && /^[1-4a-d]$/i.test(event.key)) {
        const position = /\d/.test(event.key) ? Number(event.key) - 1 : LETTERS.indexOf(event.key.toUpperCase())
        if (quiz[index][position]) pick(quiz[index][position].id)
      } else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [finished, go, index, mode, pick, quiz])

  function handleTouchEnd(event) {
    const start = touchRef.current
    touchRef.current = null
    if (!start || finished) return
    const touch = event.changedTouches[0]
    const x = touch.clientX - start.x
    const y = touch.clientY - start.y
    if (Math.abs(x) > 60 && Math.abs(x) > Math.abs(y) * 1.6) go(index + (x < 0 ? 1 : -1))
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div aria-label="Cách học" className="grid grid-cols-2 gap-1 rounded-xl bg-ice-sky p-1" role="group">
          {[['flip', 'Thẻ lật'], ['quiz', 'Trắc nghiệm']].map(([value, label]) => (
            <button
              aria-pressed={mode === value}
              className={`min-h-11 rounded-lg px-4 font-bold disabled:opacity-45 ${mode === value ? 'bg-white text-ice-navy shadow-sm' : 'text-ice-muted'}`}
              disabled={value === 'quiz' && !canQuiz}
              key={value}
              onClick={() => changeMode(value)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        <button
          aria-pressed={shuffled}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-semibold text-ice-navy hover:bg-ice-sky disabled:opacity-45"
          disabled={total < 2}
          onClick={() => restart(shuffleOrder(order), mode, true)}
          type="button"
        >
          <Icon name="shuffle" /> <span className="max-sm:sr-only">{shuffled ? 'Xáo lại' : 'Xáo thẻ'}</span>
        </button>
      </div>

      <div className="mt-4 flex items-center gap-4">
        <div aria-label="Tiến độ" aria-valuemax={total} aria-valuemin={0} aria-valuenow={Math.min(index + 1, total)} className="h-2.5 flex-1 overflow-hidden rounded-full bg-ice-sky" role="progressbar">
          <div className="h-full rounded-full bg-ice-gold transition-[width] duration-300" style={{ width: `${(Math.min(index + 1, total) / total) * 100}%` }} />
        </div>
        <p className="font-semibold tabular-nums text-ice-navy">{Math.min(index + 1, total)}/{total}</p>
        {mode === 'quiz' && answered > 0 && <p className="font-semibold tabular-nums text-ice-right">Đúng {correctCount}</p>}
      </div>

      {finished ? (
        <div className="mt-6">
          <DeckSummary
            mode={mode}
            nextAction={nextAction}
            onQuiz={() => restart(order, 'quiz', shuffled)}
            onRestart={() => restart()}
            onReviewWrong={() => restart(wrongWords.map((item) => words.indexOf(item)), 'flip')}
            total={total}
            wrongWords={mode === 'quiz' ? wrongWords : []}
          />
        </div>
      ) : (
        <>
          <div
            className={`mt-6 ${forward ? 'card-from-right' : 'card-from-left'}`}
            key={`${index}-${round}-${mode}`}
            onTouchEnd={handleTouchEnd}
            onTouchStart={(event) => { touchRef.current = { x: event.touches[0].clientX, y: event.touches[0].clientY } }}
          >
            {mode === 'flip'
              ? <VocabularyFlashcard isFlipped={flipped} onFlip={() => setFlipped((value) => !value)} vocabulary={word} />
              : <QuizCard choices={quiz[index]} onPick={pick} picked={picked} word={word} />}
          </div>
          <div className="mt-6 flex items-center gap-3">
            <Button aria-label="Từ trước" className="max-sm:px-4" disabled={index === 0} onClick={() => go(index - 1)} variant="white">
              <Icon name="arrowLeft" /> <span className="max-sm:sr-only">Trước</span>
            </Button>
            {onSave && (
              <Button aria-pressed={isSaved(word)} className="mx-auto" onClick={() => onSave(word)} variant="white">
                <Icon className={isSaved(word) ? 'text-ice-right' : ''} name={isSaved(word) ? 'check' : 'heart'} /> {isSaved(word) ? 'Đã lưu' : 'Lưu từ'}
              </Button>
            )}
            <Button className={onSave ? '' : 'ml-auto'} onClick={() => go(index + 1)} variant={mode === 'flip' || picked ? 'gold' : 'white'}>
              {index === total - 1 ? 'Xong' : 'Tiếp'} <Icon name="arrowRight" />
            </Button>
          </div>
          <p className="mt-5 text-center text-sm text-ice-muted max-lg:hidden">
            Phím tắt: mũi tên trái phải để đổi từ, {mode === 'flip' ? 'phím cách để lật thẻ' : 'phím A, B, C, D để chọn'}.
          </p>
        </>
      )}

      {showList && <details className="group mt-10 border-t border-ice-line pt-2">
        <summary className="flex min-h-14 list-none items-center justify-between gap-3 text-lg font-bold text-ice-navy [&::-webkit-details-marker]:hidden">
          Xem cả {words.length} từ
          <Icon className="transition-transform group-open:rotate-180" name="chevronDown" />
        </summary>
        <ul className="grid gap-px overflow-hidden rounded-2xl bg-ice-line shadow-panel">
          {words.map((item) => (
            <li className="flex items-start gap-3 bg-white px-4 py-3.5 sm:px-6" key={item.id}>
              <button
                aria-label={`Nghe phát âm từ ${item.word}`}
                className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-ice-blue hover:bg-ice-sky"
                onClick={() => speak(item.word)}
                type="button"
              >
                <Icon name="sound" />
              </button>
              <div className="min-w-0 pt-1">
                <p><strong className="text-ice-navy" lang="en">{item.word}</strong> {item.phonetic && <span className="text-ice-muted">{item.phonetic}</span>}</p>
                <p>{item.meaning}</p>
                {item.exampleSentence && <p className="mt-1 text-ice-muted" lang="en">{item.exampleSentence}</p>}
              </div>
            </li>
          ))}
        </ul>
      </details>}
    </div>
  )
}
