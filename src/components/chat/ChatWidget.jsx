import { useState } from 'react'
import { track } from '../../services/analytics'
import { Icon } from '../Icon'

/** Nút nổi mở trợ lý AI. `raised`: trang có thanh tab dưới trên điện thoại thì nút nằm phía trên thanh đó. */
export function ChatWidget({ raised = false }) {
  const [Panel, setPanel] = useState(null)
  const [status, setStatus] = useState('closed')

  async function open() {
    if (status === 'loading') return
    setStatus('loading')
    try {
      // Tự tải thay vì dùng lazy(): rớt mạng lúc này chỉ hiện lời nhắn, không làm hỏng cả trang.
      const { ChatPanel } = await import('./ChatPanel')
      setPanel(() => ChatPanel)
      setStatus('open')
      track('chat_opened')
    } catch {
      setStatus('failed')
    }
  }

  return (
    // Đang gõ ở biểu mẫu hoặc đang làm bài của tuần trên điện thoại thì ẩn để không che nội dung.
    <div
      className={`fixed right-4 z-40 flex flex-col items-end gap-2 lg:right-6 max-lg:[body:has(main_:read-write:focus)_&]:hidden max-lg:[html[data-quiz]_&]:hidden ${
        raised
          ? 'bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-6'
          : 'bottom-[calc(1rem+env(safe-area-inset-bottom))] lg:bottom-6'
      }`}
    >
      <p className={status === 'failed' ? 'panel max-w-60 px-4 py-3 text-sm font-semibold' : 'sr-only'} role="status">
        {status === 'failed' ? 'Chưa mở được trợ lý. Bạn kiểm tra mạng rồi bấm lại nhé.' : ''}
      </p>
      <button
        aria-busy={status === 'loading'}
        aria-haspopup="dialog"
        aria-label="Hỏi trợ lý AI"
        className="flex h-14 min-w-14 items-center justify-center gap-2 rounded-full bg-ice-navy px-4 font-bold text-white shadow-[0_0_0_0.1875rem_#fff,0_0.75rem_1.5rem_-0.5rem_rgb(5_15_48/0.6)] transition-colors hover:bg-[#123584]"
        onClick={open}
        type="button"
      >
        <Icon className={`text-ice-gold ${status === 'loading' ? 'motion-safe:animate-pulse' : ''}`} name="chat" size="1.6rem" />
        <span className="max-sm:hidden">Hỏi trợ lý AI</span>
      </button>
      {status === 'open' && Panel && <Panel onClose={() => setStatus('closed')} />}
    </div>
  )
}
