import { Icon } from './Icon'

export function speak(text) {
  if (!text || !('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'en-US'
  utterance.rate = 0.9
  window.speechSynthesis.speak(utterance)
}

/** Thẻ từ hai mặt: mặt xanh là tiếng Anh, mặt vàng là nghĩa tiếng Việt. */
export function VocabularyFlashcard({ vocabulary, isFlipped, onFlip }) {
  const faces = [
    {
      side: 'front', value: vocabulary.word, phonetic: vocabulary.phonetic, example: vocabulary.exampleSentence,
      hint: 'Bấm để xem nghĩa', className: 'bg-ice-navy text-white', lang: 'en',
    },
    {
      side: 'back', value: vocabulary.meaning, example: vocabulary.exampleSentenceTranslate,
      hint: 'Bấm để lật lại', className: 'bg-ice-gold text-ice-navy',
    },
  ]
  const shown = faces[isFlipped ? 1 : 0]

  return (
    <div className="relative [perspective:90rem]">
      <button
        aria-label={[shown.value, shown.phonetic, shown.example, isFlipped ? 'Bấm để hiện từ tiếng Anh' : 'Bấm để hiện nghĩa tiếng Việt'].filter(Boolean).join('. ')}
        aria-pressed={isFlipped}
        className="block w-full rounded-3xl focus-visible:outline-offset-4"
        onClick={onFlip}
        type="button"
      >
        <span
          className="grid min-h-[21rem] transition-transform duration-500 ease-[cubic-bezier(0.34,1.3,0.5,1)] [transform-style:preserve-3d] motion-reduce:transition-none sm:min-h-[24rem]"
          style={{ transform: `rotateY(${isFlipped ? 180 : 0}deg)` }}
        >
          {faces.map((face) => (
            <span
              aria-hidden={face !== shown}
              className={`col-start-1 row-start-1 flex flex-col items-center justify-center gap-3 rounded-3xl px-6 pb-14 pt-16 text-center shadow-sheet [backface-visibility:hidden] ${face.className}`}
              data-side={face.side}
              key={face.side}
              style={{ transform: face.side === 'back' ? 'rotateY(180deg)' : undefined }}
            >
              <span className={`max-w-full break-words font-extrabold leading-tight tracking-tight ${face.side === 'front' ? 'text-[clamp(2.3rem,1.6rem+3vw,4rem)]' : 'text-[clamp(1.7rem,1.3rem+1.8vw,2.7rem)]'}`} lang={face.lang}>{face.value}</span>
              {face.phonetic && <span className="text-lg text-ice-gold">{face.phonetic}</span>}
              {face.example && <span className={`mt-2 max-w-lg whitespace-pre-wrap leading-relaxed ${face.side === 'front' ? 'text-white/85' : ''}`} lang={face.lang}>{face.example}</span>}
              <span className={`absolute inset-x-0 bottom-5 text-sm ${face.side === 'front' ? 'text-white/70' : 'text-ice-navy/75'}`}>{face.hint}</span>
            </span>
          ))}
        </span>
      </button>
      <button
        aria-label={`Nghe phát âm từ ${vocabulary.word}`}
        className="absolute right-4 top-4 grid size-12 place-items-center rounded-full bg-white text-ice-navy shadow-md transition-transform hover:scale-105"
        onClick={() => speak(vocabulary.word)}
        title="Nghe phát âm"
        type="button"
      >
        <Icon name="sound" size="1.5rem" />
      </button>
    </div>
  )
}
