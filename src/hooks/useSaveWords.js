import { useEffect, useRef, useState } from 'react'
import { removeWord, saveWords, wordKey } from '../study/store'
import { useStudy } from './useStudy'

const TOAST_TIME = 2600

/** Lưu và bỏ lưu từ, kèm thông báo ngắn. Ai cũng lưu được, không cần tài khoản. */
export function useSaveWords(source = '') {
  const { words } = useStudy()
  const [toast, setToast] = useState(null)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  function notify(label, variant = 'added') {
    setToast((current) => ({ word: label, variant, id: (current?.id ?? 0) + 1 }))
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(null), TOAST_TIME)
  }

  const isSaved = (word) => Boolean(words[wordKey(word.word)] && !words[wordKey(word.word)].del)

  return {
    toast,
    isSaved,
    toggle(word) {
      const saved = isSaved(word)
      if (saved) removeWord(wordKey(word.word))
      else saveWords([word], source)
      notify(word.word, saved ? 'removed' : 'added')
    },
    saveAll(list) {
      const added = saveWords(list, source)
      if (added) notify(`${added} từ`)
    },
  }
}
