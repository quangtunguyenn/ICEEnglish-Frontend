import { useEffect } from 'react'
import { Mascot } from './Brand'
import { Button } from './ui'

/** Hộp thoại xác nhận trong phòng thi. `stay`: nút nổi bật là "Làm tiếp" vì học sinh có thể bấm nhầm. */
export function ConfirmDialog({ title, children, pose = 'suynghi', cancelLabel, confirmLabel, onCancel, onConfirm, stay = false }) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onCancel()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onCancel])

  return (
    <div
      aria-describedby="confirm-description"
      aria-labelledby="confirm-title"
      aria-modal="true"
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-ice-ink/75 p-4"
      role="dialog"
    >
      <section className="animate-pop my-auto w-full max-w-md rounded-3xl bg-white p-6 text-center sm:p-8">
        <Mascot className="mx-auto h-28 w-auto" eager pose={pose} sizes="12rem" />
        <h2 className="mt-4 text-2xl font-extrabold" id="confirm-title">{title}</h2>
        <p className="mt-2 leading-relaxed" id="confirm-description">{children}</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Button autoFocus className={stay ? '' : 'max-sm:order-2'} onClick={onCancel} variant={stay ? 'gold' : 'white'}>{cancelLabel}</Button>
          <Button onClick={onConfirm} variant={stay ? 'white' : 'gold'}>{confirmLabel}</Button>
        </div>
      </section>
    </div>
  )
}

export function SubmitConfirmationDialog({ unansweredCount, onCancel, onConfirm }) {
  const unanswered = Math.max(0, Number(unansweredCount) || 0)
  return (
    <ConfirmDialog
      cancelLabel="Làm tiếp"
      confirmLabel="Nộp bài"
      onCancel={onCancel}
      onConfirm={onConfirm}
      pose={unanswered ? 'suynghi' : 'anmung'}
      stay={unanswered > 0}
      title={unanswered ? 'Khoan, còn câu trống!' : 'Bạn đã sẵn sàng?'}
    >
      {unanswered > 0
        ? <>Bạn còn <strong className="text-ice-wrong">{unanswered} câu chưa làm</strong>. Bạn có chắc chắn muốn nộp bài không?</>
        : 'Bạn đã hoàn thành tất cả câu hỏi. Bạn có chắc chắn muốn nộp bài không?'}
    </ConfirmDialog>
  )
}
