import { Mascot } from '../Brand'
import { Icon } from '../Icon'
import { Bubble, Button } from '../ui'

const TIPS = [
  { bubble: 'navy', icon: null, text: 'Bấm vào ô tròn để chọn đáp án, bấm ô khác để đổi.' },
  { bubble: 'gold', icon: 'flag', text: 'Câu chưa chắc thì bấm lá cờ, lát quay lại.' },
  { bubble: undefined, icon: null, text: 'Ô còn trắng ở phiếu trả lời là câu chưa làm.' },
]

/** Màn chờ trước khi làm bài, và cảnh báo khi rời toàn màn hình hoặc chuyển tab. */
export function ExamGate({ facts, fullscreenError, fullscreenUnavailable, securityWarning, onEnter, onExit, exitLabel = 'Để lúc khác' }) {
  const title = fullscreenError
    ? 'Không thể bật toàn màn hình'
    : securityWarning ? 'Quay lại làm bài nào' : 'Bắt đầu làm bài'
  const message = fullscreenError
    ? 'Bạn bấm thử lại một lần nữa. Vẫn không được thì bạn sẽ làm bài ở chế độ bình thường.'
    : fullscreenUnavailable
      ? securityWarning
        ? 'Bạn vừa rời khỏi trang làm bài. Sẵn sàng thì bấm để làm tiếp.'
        : 'Trình duyệt này không có chế độ toàn màn hình. Bạn vẫn làm bài bình thường, và sẽ được nhắc nếu rời khỏi trang.'
      : securityWarning
        ? 'Bạn vừa thoát toàn màn hình hoặc chuyển sang tab khác. Quay lại toàn màn hình để làm tiếp.'
        : 'Bài làm mở ở chế độ toàn màn hình. Thoát ra hoặc chuyển tab thì màn hình này sẽ hiện lên để nhắc bạn quay lại.'

  return (
    <div
      aria-labelledby="exam-gate-title"
      aria-modal="true"
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto overscroll-contain bg-ice-ink/85 p-4"
      role="dialog"
    >
      <div className="my-auto w-full min-w-0 max-w-md rounded-3xl bg-white p-6 text-center sm:p-8">
        <Mascot className="mx-auto h-32 w-auto" eager pose={securityWarning || fullscreenError ? 'tucgian' : 'chitay'} sizes="14rem" />
        <h2 className="mt-4 text-2xl font-extrabold" id="exam-gate-title">{title}</h2>
        {facts && !securityWarning && !fullscreenError && <p className="mt-1 font-bold text-ice-blue">{facts}</p>}
        <p className="mt-2 leading-relaxed">{message}</p>
        {!securityWarning && !fullscreenError && (
          <ul className="mt-5 grid gap-3 rounded-2xl bg-ice-mist p-4 text-left">
            {TIPS.map((tip) => (
              <li className="flex items-center gap-3 leading-snug" key={tip.text}>
                <Bubble on={tip.bubble} size="1.9rem">{tip.icon && <Icon name={tip.icon} size="1rem" />}</Bubble> {tip.text}
              </li>
            ))}
          </ul>
        )}
        <Button autoFocus className="mt-6 w-full" onClick={onEnter} size="lg">
          {securityWarning ? 'Làm tiếp' : fullscreenUnavailable ? 'Bắt đầu làm bài' : 'Bắt đầu toàn màn hình'}
        </Button>
        {onExit && <button className="link mt-3 min-h-11" onClick={onExit} type="button">{exitLabel}</button>}
      </div>
    </div>
  )
}
