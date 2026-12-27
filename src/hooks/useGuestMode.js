import { useSyncExternalStore } from 'react'
import { isGuestUser } from '../services/api'
import { subscribeSession } from '../services/session'

/** Dùng nội dung mở miễn phí: khách chưa đăng nhập và tài khoản miễn phí. */
export function useGuestMode() {
  return useSyncExternalStore(subscribeSession, isGuestUser, isGuestUser)
}
