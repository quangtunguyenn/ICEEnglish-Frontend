import { useSyncExternalStore } from 'react'
import { getSession, subscribeSession } from '../services/session'

/** Bản dựng sẵn không có bộ nhớ trình duyệt nên luôn là khách; máy đã đăng nhập thì bỏ bản dựng sẵn (xem prerender.mjs). */
export function useSession() {
  return useSyncExternalStore(subscribeSession, getSession, getSession)
}
