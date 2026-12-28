import { useEffect, useRef, useState } from 'react'

export function useExamFullscreen() {
  const [hasStarted, setHasStarted] = useState(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement),
  )
  const [fullscreenUnavailable, setFullscreenUnavailable] = useState(
    () => typeof document !== 'undefined' && !document.fullscreenElement &&
      (typeof document.documentElement?.requestFullscreen !== 'function' || document.fullscreenEnabled === false),
  )
  const [securityWarning, setSecurityWarning] = useState(false)
  const [fullscreenError, setFullscreenError] = useState(false)
  const startedRef = useRef(hasStarted)
  const failuresRef = useRef(0)

  useEffect(() => {
    function handleVisibilityChange() {
      if (startedRef.current && (document.hidden ||
        (!fullscreenUnavailable && document.fullscreenElement === null))) {
        setSecurityWarning(true)
      }
    }

    function handleFullscreenChange() {
      if (document.fullscreenElement) {
        startedRef.current = true
        setHasStarted(true)
        setSecurityWarning(false)
        setFullscreenError(false)
      } else if (startedRef.current && !fullscreenUnavailable && !document.hidden) {
        setSecurityWarning(true)
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [fullscreenUnavailable])

  /** Trình duyệt trong ứng dụng Zalo, Facebook, TikTok hay từ chối. Từ chối hai lần thì cho làm bài bình thường. */
  function refuse(error) {
    failuresRef.current += 1
    if (error?.name === 'NotSupportedError' || failuresRef.current > 1) setFullscreenUnavailable(true)
    else setFullscreenError(true)
  }

  async function enterExam() {
    setFullscreenError(false)
    if (fullscreenUnavailable) {
      startedRef.current = true
      setHasStarted(true)
      setSecurityWarning(false)
      return
    }

    try {
      await document.documentElement.requestFullscreen()
      if (!document.fullscreenElement) {
        refuse()
        return
      }
      failuresRef.current = 0
      startedRef.current = true
      setHasStarted(true)
      setSecurityWarning(false)
    } catch (error) {
      refuse(error)
    }
  }

  return { enterExam, fullscreenError, fullscreenUnavailable, hasStarted, securityWarning }
}
