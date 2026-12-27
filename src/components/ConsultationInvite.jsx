import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { COURSE, formatPrice } from '../config/site'
import { Mascot } from './Brand'
import { Icon } from './Icon'
import { Button } from './ui'

const InviteContext = createContext(() => {})

export function useConsultationInvite() {
  return useContext(InviteContext)
}

/** Hộp thoại khi khách bấm vào nội dung chỉ dành cho học viên. */
export function ConsultationInviteProvider({ children }) {
  const navigate = useNavigate()
  const dialogRef = useRef(null)
  const [subject, setSubject] = useState('')

  const open = useCallback((nextSubject) => {
    setSubject(typeof nextSubject === 'string' ? nextSubject : '')
    if (!dialogRef.current?.open) dialogRef.current?.showModal()
  }, [])

  function go(path) {
    dialogRef.current?.close()
    navigate(path)
  }

  return (
    <InviteContext.Provider value={open}>
      {children}
      <dialog
        aria-labelledby="invite-title"
        className="m-auto w-[min(27rem,calc(100%-2rem))] overflow-visible rounded-3xl bg-white p-0 text-center text-ice-text backdrop:bg-ice-ink/65 open:animate-pop"
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close() }}
        ref={dialogRef}
      >
        <div className="relative px-6 pb-6 pt-24 sm:px-8 sm:pb-8">
          <Mascot className="absolute -top-16 left-1/2 h-36 w-auto max-w-none -translate-x-1/2" pose="chitay" sizes="14rem" />
          <button
            aria-label="Đóng"
            className="absolute right-3 top-3 grid size-11 place-items-center rounded-xl text-ice-muted hover:bg-ice-sky"
            onClick={() => dialogRef.current?.close()}
            type="button"
          >
            <Icon name="close" />
          </button>
          <h2 className="text-2xl font-extrabold" id="invite-title">Phần này dành cho học viên ICE</h2>
          <p className="mt-3 leading-relaxed">
            {subject && <><strong className="text-ice-navy">{subject}</strong> nằm trong kho của lớp. </>}
            Học {COURSE.name} {formatPrice(COURSE.price)} là mở được toàn bộ đề, từ vựng và bài đọc.
          </p>
          <div className="mt-6 grid gap-3">
            <Button autoFocus onClick={() => go('/#tu-van')}>Nhận tư vấn</Button>
            <Button onClick={() => go(COURSE.path)} variant="white">Xem khóa học có gì</Button>
          </div>
          <p className="mt-4">
            Đã là học viên?{' '}
            <button className="link min-h-11" onClick={() => go('/dang-nhap')} type="button">Đăng nhập</button>
          </p>
        </div>
      </dialog>
    </InviteContext.Provider>
  )
}
