import { useCallback, useEffect, useRef, useState } from 'react'

const TICK = 250
/** Đồng hồ chạy bốn nhịp mỗi giây; hai nhịp cách nhau hơn mức này là máy đã ngủ. */
export const SLEEP_GAP_MS = 30000
/** Không chạm, không gõ, không cuộn quá mức này là em đã rời bàn. Đủ dài để đọc hết một bài đọc. */
export const IDLE_MS = 5 * 60000

const ACTIVITY = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll']

/**
 * Số mili giây được tính là đang làm bài giữa hai nhịp đồng hồ. Máy ngủ hoặc bỏ đi thì không tính, để trang mở qua
 * đêm không thành "441 phút làm phần 1".
 */
export function countWorkingMs({ from, to, lastActive }) {
  if (from === null || to <= from || to - from > SLEEP_GAP_MS) return 0
  return Math.max(0, Math.min(to, lastActive + IDLE_MS) - from)
}

/** Thời gian từng phần theo dạng máy chủ nhận lúc nộp bài. */
export function toPartLogs(partTimes) {
  return Object.entries(partTimes).map(([partId, seconds]) => ({ partId, timeSpentSeconds: Math.floor(seconds) }))
}

export function useExamTimer(activePartId) {
  const [partTimes, setPartTimes] = useState({})
  const timesRef = useRef({})
  const activePartRef = useRef(activePartId)
  const lastTickRef = useRef(null)
  const lastActiveRef = useRef(0)
  // Phần lẻ chưa đủ một giây của phần đang làm.
  const restRef = useRef(0)

  const flushActivePart = useCallback(() => {
    const partId = activePartRef.current
    const now = performance.now()
    const from = lastTickRef.current
    if (from === null) return
    lastTickRef.current = now
    if (!partId) return

    restRef.current += countWorkingMs({ from, to: now, lastActive: lastActiveRef.current })
    const seconds = Math.floor(restRef.current / 1000)
    if (seconds <= 0) return
    restRef.current -= seconds * 1000
    timesRef.current[partId] = (timesRef.current[partId] || 0) + seconds
    setPartTimes({ ...timesRef.current })
  }, [])

  const restorePartTimes = useCallback((savedTimes) => {
    timesRef.current = { ...savedTimes }
    setPartTimes({ ...savedTimes })
  }, [])

  useEffect(() => {
    flushActivePart()
    activePartRef.current = activePartId
    restRef.current = 0
    lastActiveRef.current = performance.now()
    lastTickRef.current = activePartId && !document.hidden ? performance.now() : null
  }, [activePartId, flushActivePart])

  useEffect(() => {
    const updateTime = () => {
      if (!document.hidden) flushActivePart()
    }
    const handleActivity = () => { lastActiveRef.current = performance.now() }
    const handleVisibilityChange = () => {
      if (document.hidden) {
        flushActivePart()
        lastTickRef.current = null
      } else if (activePartRef.current) {
        lastActiveRef.current = performance.now()
        lastTickRef.current = performance.now()
      }
    }

    const timerId = window.setInterval(updateTime, TICK)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    for (const name of ACTIVITY) window.addEventListener(name, handleActivity, { capture: true, passive: true })

    return () => {
      window.clearInterval(timerId)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      for (const name of ACTIVITY) window.removeEventListener(name, handleActivity, { capture: true })
      flushActivePart()
    }
  }, [flushActivePart])

  const getPartTimes = useCallback(() => {
    flushActivePart()
    return { ...timesRef.current }
  }, [flushActivePart])

  return {
    partTimes,
    restorePartTimes,
    getPartTimes,
  }
}
