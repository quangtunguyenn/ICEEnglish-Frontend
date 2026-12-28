import { useState } from 'react'
import { track } from '../../services/analytics'
import { WavingMascot } from '../Brand'

/** Linh vật ICE đứng ở góc, bấm vào là mở trợ lý AI. `raised`: trang có thanh tab dưới trên điện thoại thì nút nằm phía trên thanh đó. */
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
        className="group flex items-center gap-2.5"
        onClick={open}
        type="button"
      >
        <span className="rounded-2xl rounded-br-sm bg-white px-4 py-2.5 font-bold text-ice-navy shadow-[0_0.5rem_1.5rem_-0.5rem_rgb(5_15_48/0.45)] transition group-hover:bg-ice-gold max-lg:hidden [html[data-quiz]_&]:hidden max-[1700px]:pointer-events-none max-[1700px]:opacity-0 max-[1700px]:group-hover:opacity-100 max-[1700px]:group-focus-visible:opacity-100">Hỏi trợ lý AI</span>
        <span className={`grid size-16 place-items-center rounded-full border-3 border-ice-gold bg-white shadow-[0_0.75rem_1.5rem_-0.5rem_rgb(5_15_48/0.6)] transition-transform group-hover:scale-108 group-active:scale-95 lg:size-20 ${status === 'loading' ? 'animate-pulse' : ''}`}>
          <WavingMascot className="w-14 lg:w-[4.4rem]" mini />
        </span>
      </button>
      {status === 'open' && Panel && <Panel onClose={() => setStatus('closed')} />}
    </div>
  )
}
