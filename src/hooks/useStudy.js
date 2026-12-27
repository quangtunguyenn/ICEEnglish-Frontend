import { useSyncExternalStore } from 'react'
import { getEmptyStudy, getStudy, subscribeStudy } from '../study/store'

/** `{ owner, words, mistakes: { items, passages }, progress: { history, days, goal } }` */
export function useStudy() {
  return useSyncExternalStore(subscribeStudy, getStudy, getEmptyStudy)
}
