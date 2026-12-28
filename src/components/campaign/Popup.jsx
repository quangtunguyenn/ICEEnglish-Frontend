import { useEffect, useRef } from 'react'
import { Icon } from '../Icon'

/** Hộp thoại dùng thẻ <dialog> của trình duyệt: tự giữ tiêu điểm, đóng bằng Escape hoặc bấm ra ngoài. */
export function Popup({ title, onClose, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      aria-labelledby="popup-title"
      className="m-auto max-h-[min(44rem,calc(100dvh-2rem))] w-[min(30rem,calc(100%-1.5rem))] overflow-y-auto overscroll-contain rounded-3xl bg-white p-5 text-left text-ice-text backdrop:bg-ice-ink/65 open:animate-pop sm:p-7"
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
      // Sự kiện close tới trễ: React gắn lại thì hộp đã mở lần nữa, đừng đóng nhầm.
      onClose={() => { if (!ref.current?.open) onClose() }}
      ref={ref}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="pt-1.5 text-2xl font-extrabold leading-tight" id="popup-title">{title}</h2>
        <button aria-label="Đóng" className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-xl text-ice-muted hover:bg-ice-sky" onClick={onClose} type="button">
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  )
}
