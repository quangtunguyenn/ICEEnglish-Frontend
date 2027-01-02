import { useEffect, useRef, useState } from 'react'
import { WordPopup } from '../components/reading/Passage'
import { lookUpWord } from '../services/ai'
import { loadBank } from '../study/bank'
import { lemmas } from '../study/lemma'
import { toPlain } from '../study/reading'

const toCard = ([topic, word, pos, phonetic, meaning]) => ({ id: `${topic}:${word}`, topic, word, pos, phonetic, meaning })

/** Cụm từ của kho có chứa từ vừa chạm: chạm vào gave trong gave up thì hiện cả give up. */
function findPhrase(list, bases) {
  return list.find(({ word }) => word.includes(' ') && word.toLowerCase().split(' ').some((part) => part.length > 2 && bases.includes(part)))
}

/** Nghĩa đúng trong bài đứng trước, rồi tới kho từ, cuối cùng mới hỏi AI. */
async function lookUp(reading, raw, place, sentence, signal) {
  const bases = lemmas(raw).map(({ base }) => base)
  const avoid = reading.avoid ?? []
  // Giữa câu mà vẫn viết hoa thì là tên riêng hoặc tên một thứ tiếng, giữ nguyên: French, Dutch.
  const show = (form) => (form === raw.toLowerCase() && /^\p{Lu}/u.test(raw) && !sentence.startsWith(raw) ? raw : form)
  const sense = [raw.toLowerCase(), ...bases].find((form) => reading.senses?.[form])
  const near = (reading.vocab ?? []).filter(([, , , , , p, s]) => p === place[0] && s === place[1]).map(toCard)
  const phrase = findPhrase(near, bases)
  if (phrase) return phrase
  const bank = await loadBank().catch(() => null)
  const hit = bank?.find(raw)
  if (sense) return { word: show(sense), pos: '', phonetic: hit?.word.word === sense ? hit.word.phonetic : '', meaning: reading.senses[sense] }
  const known = (bank?.scan(sentence) ?? []).map(({ word }) => word).filter(({ word }) => !avoid.includes(word))
  const wider = findPhrase(known, bases)
  if (wider) return wider
  if (hit?.sure && !avoid.includes(hit.word.word)) return hit.word
  const { BASIC } = await import('../content/reading/basic')
  const plain = [raw.toLowerCase(), ...bases].find((form) => BASIC.has(form))
  if (plain) return { word: show(plain), pos: '', phonetic: '', meaning: BASIC.get(plain), basic: true }
  if (/^\p{Lu}/u.test(raw)) return { word: raw, pos: '', phonetic: '', meaning: 'Tên riêng', name: true }
  const entry = await lookUpWord(raw, sentence, { signal })
  if (entry) return { word: entry.word, pos: entry.pos ?? '', phonetic: entry.ipa ?? '', meaning: entry.meaning, ai: true }
  return hit?.word ?? null
}

/**
 * Chạm một từ bất kỳ để xem nghĩa. Trả về `onTap` gắn vào khối chữ và `card` để vẽ thẻ nghĩa.
 * Mỗi câu phải nằm trong phần tử có `data-line="đoạn,câu"`.
 */
export function useWordCard(reading, { isSaved, onToggle }) {
  const [picked, setPicked] = useState(null)
  const request = useRef(null)
  useEffect(() => () => request.current?.abort(), [])

  async function onTap(event) {
    const word = event.target.closest?.('[data-word]')?.dataset.word
    const line = event.target.closest?.('[data-line]')?.dataset.line
    if (!word || !line) return
    const [p, s] = line.split(',').map(Number)
    const [english, vietnamese] = reading.paragraphs[p].lines[s]
    request.current?.abort()
    const current = new AbortController()
    request.current = current
    setPicked({ raw: word })
    const found = await lookUp(reading, word, [p, s], toPlain(english), current.signal).catch(() => null)
    if (current.signal.aborted) return
    setPicked({ raw: word, found: found && { ...found, exampleSentence: toPlain(english), exampleSentenceTranslate: vietnamese ?? '' }, missing: !found })
  }

  const close = () => { request.current?.abort(); setPicked(null) }
  const card = picked && <WordPopup found={picked.found} isSaved={isSaved} key={picked.raw} missing={picked.missing} onClose={close} onToggle={onToggle} raw={picked.raw} />
  return { onTap, card, close }
}
