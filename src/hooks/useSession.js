import { useSyncExternalStore } from 'react'
import { getSession, subscribeSession } from '../services/session'

const getServerSession = () => null

export function useSession() {
  return useSyncExternalStore(subscribeSession, getSession, getServerSession)
}
