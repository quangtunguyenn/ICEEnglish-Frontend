import { Mascot } from '../Brand'
import { Icon } from '../Icon'
import { Button } from '../ui'

/** Màn chờ hoặc báo lỗi khi vào phòng thi. Phòng thi không có menu nên luôn kèm lối ra. */
export function ExamRoomState({ message = 'Đang mở đề...', error, title = 'Chưa mở được bài', backTo, backState, backLabel, onRetry, retryLabel = 'Thử lại' }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-ice-mist p-5 text-center" role={error ? 'alert' : 'status'}>
      <div className="max-w-md">
        <Mascot className={`mx-auto h-40 w-auto ${error ? '' : 'motion-safe:animate-[mascot-bob_2.4s_ease-in-out_infinite]'}`} eager pose={error ? 'soc' : 'suynghi'} sizes="14rem" />
        <p className="mt-5 text-xl font-bold text-ice-navy">{error ? title : message}</p>
        {error && <p className="mt-2 leading-relaxed">{error}</p>}
        {error && (
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {onRetry && <Button onClick={onRetry}><Icon name="refresh" /> {retryLabel}</Button>}
            <Button state={backState} to={backTo} variant={onRetry ? 'white' : 'gold'}>{backLabel}</Button>
          </div>
        )}
      </div>
    </div>
  )
}
