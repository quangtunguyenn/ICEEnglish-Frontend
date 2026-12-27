import { useEffect, useRef, useState } from 'react'
import { useSite } from '../../services/site'
import { getApiErrorMessage } from '../../services/api'
import { loginWithGoogle } from '../../services/account'
import { isInAppBrowser } from '../../utils/inAppBrowser'

const SCRIPT_URL = 'https://accounts.google.com/gsi/client'
let loading = null

function loadGoogle() {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => resolve(window.google.accounts.id)
    script.onerror = () => { loading = null; script.remove(); reject(new Error('Không tải được nút Google.')) }
    document.head.append(script)
  })
  return loading
}

/**
 * Nút đăng nhập Google. Chưa bật trong mục Cài đặt, hoặc đang ở trong Facebook, Zalo, TikTok (Google chặn
 * đăng nhập ở đó) thì không hiện gì, biểu mẫu email vẫn dùng bình thường.
 */
export function GoogleButton({ text = 'continue_with' }) {
  const clientId = useSite().info.googleClientId
  const holder = useRef(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const usable = Boolean(clientId) && !isInAppBrowser()

  useEffect(() => {
    if (!usable) return undefined
    let active = true
    loadGoogle()
      .then((google) => {
        if (!active || !holder.current) return
        google.initialize({
          client_id: clientId,
          callback: async ({ credential }) => {
            setError('')
            try {
              await loginWithGoogle(credential)
            } catch (requestError) {
              setError(getApiErrorMessage(requestError, 'Chưa đăng nhập được bằng Google. Bạn thử lại hoặc dùng email nhé.'))
            }
          },
        })
        google.renderButton(holder.current, {
          theme: 'outline', size: 'large', shape: 'rectangular', text, locale: 'vi', width: Math.min(400, holder.current.offsetWidth || 320),
        })
        setReady(true)
      })
      .catch(() => { /* Bị chặn hoặc mất mạng: còn biểu mẫu email ngay bên dưới. */ })
    return () => { active = false }
  }, [clientId, text, usable])

  if (!usable) return null
  return (
    <div className="mt-7">
      <div className="flex min-h-11 justify-center" ref={holder} />
      {error && <p className="mt-3 rounded-xl bg-ice-wrong-soft px-4 py-3 font-medium text-ice-wrong" role="alert">{error}</p>}
      {ready && <p className="mt-5 flex items-center gap-4 text-ice-muted before:h-px before:flex-1 before:bg-ice-line after:h-px after:flex-1 after:bg-ice-line">hoặc dùng email</p>}
    </div>
  )
}
