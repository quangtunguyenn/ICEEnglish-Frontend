import { useEffect, useRef, useState } from 'react'

export function useExamFullscreen() {
  const [hasStarted, setHasStarted] = useState(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement),
  )
  const [fullscreenUnavailable, setFullscreenUnavailable] = useState(
    () => typeof document !== 'undefined' && !document.fullscreenElement &&
      typeof document.documentElement?.requestFullscreen !== 'function',
  )
  const [securityWarning, setSecurityWarning] = useState(false)
  const [fullscreenError, setFullscreenError] = useState(false)
  const startedRef = useRef(hasStarted)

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
        setFullscreenError(true)
        return
      }
      startedRef.current = true
      setHasStarted(true)
      setSecurityWarning(false)
    } catch (error) {
      if (error?.name === 'NotSupportedError') {
        setFullscreenUnavailable(true)
      } else {
        setFullscreenError(true)
      }
    }
  }

  return { enterExam, fullscreenError, fullscreenUnavailable, hasStarted, securityWarning }
}
