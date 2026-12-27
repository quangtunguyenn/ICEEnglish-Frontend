import { useRef, useState } from 'react'
import { getApiErrorMessage } from '../services/api'

/** Gửi một biểu mẫu: khóa nút khi đang gửi, chặn bấm hai lần, giữ câu báo lỗi hoặc báo xong. */
export function useSubmit(send, { fallback = 'Chưa gửi được. Bạn thử lại nhé.', done = '' } = {}) {
  const pending = useRef(false)
  const [state, setState] = useState({ sending: false, error: '', done: '' })

  async function submit(event) {
    event?.preventDefault?.()
    if (pending.current) return
    const form = event?.currentTarget instanceof HTMLFormElement ? event.currentTarget : null
    pending.current = true
    setState({ sending: true, error: '', done: '' })
    try {
      await send(form ? Object.fromEntries(new FormData(form)) : undefined, form)
      setState({ sending: false, error: '', done })
    } catch (error) {
      setState({ sending: false, error: getApiErrorMessage(error, fallback), done: '' })
    } finally {
      pending.current = false
    }
  }

  return { ...state, submit, clear: () => setState((current) => (current.error || current.done ? { sending: false, error: '', done: '' } : current)) }
}
