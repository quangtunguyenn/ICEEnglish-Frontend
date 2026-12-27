import { useCallback, useEffect, useRef, useState } from 'react'
import { getEnrollment } from '../../services/account'
import { getApiErrorMessage } from '../../services/api'
import { getPollStep, mergeOrder, POLL_EVERY } from './orderState'

/**
 * Theo dõi một đơn ghi danh. `problem` là `{ missing: true }` hoặc `{ message }`, chỉ có khi chưa có gì để hiện;
 * `stopped` là đã thôi tự hỏi, gọi `recheck` để hỏi lại.
 */
export function useOrder(id, initial = null) {
  const latest = useRef(initial)
  const [order, setOrder] = useState(initial)
  const [problem, setProblem] = useState(null)
  const [stopped, setStopped] = useState(false)
  const [round, setRound] = useState(0)

  const receive = useCallback((next) => {
    latest.current = mergeOrder(latest.current, next)
    setOrder(latest.current)
  }, [])

  useEffect(() => {
    const startedAt = Date.now()
    let active = true
    let loading = false
    let timer = 0

    const getStep = () => getPollStep({ order: latest.current, visible: !document.hidden, startedAt, now: Date.now() })
    function plan() {
      clearTimeout(timer)
      const step = getStep()
      if (step === 'poll') timer = setTimeout(check, POLL_EVERY)
      if (step === 'stop') setStopped(true)
    }
    async function check() {
      if (loading) return
      loading = true
      try {
        const next = await getEnrollment(id)
        if (active) receive(next)
      } catch (error) {
        if (!active) return
        if ([400, 404].includes(error.response?.status)) {
          latest.current = null
          setProblem({ missing: true })
        } else if (!latest.current) {
          setProblem({ message: getApiErrorMessage(error, 'Chưa mở được đơn ghi danh.') })
        }
      } finally {
        loading = false
        if (active) plan()
      }
    }
    // Vừa từ ứng dụng ngân hàng quay lại thì hỏi ngay, không chờ hết 15 giây.
    function handleVisibility() {
      clearTimeout(timer)
      if (!document.hidden && getStep() === 'poll') check()
      else plan()
    }

    check()
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      active = false
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [id, round, receive])

  function recheck() {
    setProblem(null)
    setStopped(false)
    setRound((value) => value + 1)
  }

  return { order, problem, stopped, receive, recheck }
}
