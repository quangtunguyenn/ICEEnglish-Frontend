import { useEffect, useRef, useState } from 'react'
import { getApiErrorMessage } from '../services/api'

export function useActivePartTracking(partId, sendActivePart) {
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const queue = useRef(Promise.resolve())
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    if (!partId) return
    queue.current = queue.current.then(async () => {
      if (!mounted.current) return
      try {
        await sendActivePart(partId)
        if (mounted.current) setError('')
      } catch (requestError) {
        if (mounted.current) setError(getApiErrorMessage(requestError, 'Không thể ghi nhận phần đang làm. Vui lòng thử lại.'))
      }
    })
  }, [partId, retry, sendActivePart])

  return {
    trackingError: error,
    retryTracking: () => setRetry((value) => value + 1),
  }
}
