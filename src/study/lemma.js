// Đưa một từ trong bài về các dạng gốc có thể có: studied → study, brought → bring, healthier → healthy.
const VERBS = `be am is are was were been being|become became|begin began begun|bend bent|bite bit bitten|blow blew blown|break broke broken|bring brought|build built|burn burnt|buy bought|catch caught|choose chose chosen|come came|cost|cut|deal dealt|dig dug|do does did done|draw drew drawn|dream dreamt|drink drank drunk|drive drove driven|eat ate eaten|fall fell fallen|feed fed|feel felt|fight fought|find found|fly flew flown|forbid forbade forbidden|forget forgot forgotten|forgive forgave forgiven|freeze froze frozen|get got gotten|give gave given|go goes went gone|grow grew grown|hang hung|have has had|hear heard|hide hid hidden|hit|hold held|hurt|keep kept|know knew known|lay laid|lead led|learn learnt|leave left|lend lent|let|lie lay lain|light lit|lose lost|make made|mean meant|meet met|overcome overcame|pay paid|put|quit|read|ride rode ridden|ring rang rung|rise rose risen|run ran|say said|see saw seen|seek sought|sell sold|send sent|set|shake shook shaken|shine shone|shoot shot|show shown|shut|sing sang sung|sink sank sunk|sit sat|sleep slept|speak spoke spoken|spend spent|spread|stand stood|steal stole stolen|stick stuck|strike struck|swear swore sworn|swim swam swum|take took taken|teach taught|tear tore torn|tell told|think thought|throw threw thrown|understand understood|wake woke woken|wear wore worn|win won|write wrote written|withdraw withdrew withdrawn|undergo undergoes underwent undergone|undertake undertook undertaken|foresee foresaw foreseen|broadcast|upset`
const NOUNS = 'child children|person people|man men|woman women|life lives|leaf leaves|wolf wolves|knife knives|wife wives|half halves|self selves|shelf shelves|thief thieves|foot feet|tooth teeth|mouse mice|phenomenon phenomena|criterion criteria|medium media|analysis analyses|crisis crises|basis bases'
const ADJECTIVES = 'good well better best|bad badly worse worst|far further farther furthest farthest|little less least|much many more most'

const irregular = new Map()
for (const [list, kind] of [[VERBS, 'verb'], [NOUNS, 'plural'], [ADJECTIVES, 'comparative']]) {
  for (const group of list.split('|')) {
    const [base, ...forms] = group.split(' ')
    for (const form of forms) irregular.set(form, [...(irregular.get(form) ?? []), { base, kind }])
  }
}

const undouble = (stem) => (/([bdfglmnprt])\1$/.test(stem) ? [stem.slice(0, -1)] : [])
const stems = (stem) => [stem, `${stem}e`, ...undouble(stem)]

/** Các dạng gốc có thể có, dạng viết trong bài đứng đầu. `kind`: same, plural, verb, comparative. */
export function lemmas(raw) {
  const word = raw.toLowerCase().replace(/[’']s$|[’']$/, '')
  const found = [{ base: word, kind: 'same' }, ...(irregular.get(word) ?? [])]
  const add = (bases, kind) => bases.forEach((base) => { if (base.length > 1) found.push({ base, kind }) })

  if (/[^aeiou]ies$/.test(word)) add([`${word.slice(0, -3)}y`, word.slice(0, -1)], 'plural')
  else if (/(?:s|x|z|ch|sh|o)es$/.test(word)) add([word.slice(0, -2), word.slice(0, -1)], 'plural')
  else if (/[^su]s$/.test(word) && !/is$/.test(word)) add([word.slice(0, -1)], 'plural')

  if (/[^aeiou]ied$/.test(word)) add([`${word.slice(0, -3)}y`], 'verb')
  else if (/ed$/.test(word) && word.length > 4) add(stems(word.slice(0, -2)), 'verb')
  if (/ying$/.test(word) && word.length < 7) add([`${word.slice(0, -4)}ie`, word.slice(0, -3)], 'verb')
  else if (/ing$/.test(word) && word.length > 5) add(stems(word.slice(0, -3)), 'verb')

  if (/ie(?:r|st)$/.test(word)) add([word.replace(/ie(?:r|st)$/, 'y')], 'comparative')
  else if (/e(?:r|st)$/.test(word) && word.length > 4) add(stems(word.replace(/e(?:r|st)$/, '')), 'comparative')
  return found
}

/** Hai từ có thể là hai dạng của cùng một từ không: bring và brought, clear và cleared. */
export function shareLemma(list) {
  const [first, ...rest] = list.map((word) => new Set(lemmas(word).map((item) => item.base)))
  return [...first].some((base) => rest.every((bases) => bases.has(base)))
}
