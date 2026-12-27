import { useState } from 'react'
import { getApiErrorMessage } from '../services/api'
import { loadStarterContent, STARTER_TOTAL } from '../services/starterContent'
import { Mascot } from './Brand'
import { Button } from './ui'

/** Nhắc quản trị viên khi website chưa có đề, và nạp bộ bài khởi đầu bằng một nút bấm. */
export function StarterContentCard({ onStart, onLoaded, onOpenExams }) {
  const [state, setState] = useState({ status: 'idle', done: 0, error: '' })
  const { status, done, error } = state

  async function load() {
    onStart()
    setState({ status: 'loading', done: 0, error: '' })
    try {
      await loadStarterContent((count) => setState({ status: 'loading', done: count, error: '' }))
      setState({ status: 'done', done: STARTER_TOTAL, error: '' })
    } catch (requestError) {
      setState((current) => ({
        ...current,
        status: 'error',
        error: getApiErrorMessage(requestError, 'Mạng chập chờn nên chưa nạp hết. Bạn bấm nạp tiếp, bài đã có sẽ không bị trùng.'),
      }))
    }
    onLoaded()
  }

  const finished = status === 'done'
  return (
    <section aria-labelledby="starter-title" className="mb-6 flex flex-col gap-6 rounded-2xl border border-ice-gold bg-ice-gold-50 p-5 sm:flex-row sm:items-center sm:p-6">
      <Mascot className="h-28 w-auto self-start sm:self-center" pose={finished ? 'anmung' : 'chitay'} sizes="8rem" />
      <div className="min-w-0 flex-1">
        <h2 className="text-xl font-extrabold text-ice-navy" id="starter-title">
          {finished ? 'Website đã có bài cho khách làm thử' : 'Khách vào website mà chưa có đủ đề để làm'}
        </h2>
        <p className="mt-2 max-w-2xl leading-relaxed text-ice-ink">
          {finished
            ? 'Nhờ giáo viên đọc lại từng đề trong mục Đề thi. Đề nào chưa ưng thì bấm Gỡ đề, học sinh sẽ không còn thấy.'
            : 'Nạp bộ khởi đầu ICE soạn sẵn: 1 đề luyện, 1 đề thi thử, 1 bài học có bài tập, 3 bộ từ vựng, 2 bài đọc. Nạp xong là khách làm được ngay.'}
        </p>
        {status === 'loading' && (
          <div
            aria-label="Tiến độ nạp"
            aria-valuemax={STARTER_TOTAL}
            aria-valuemin={0}
            aria-valuenow={done}
            className="mt-4 h-2 max-w-md overflow-hidden rounded-full bg-white"
            role="progressbar"
          >
            <div className="h-full rounded-full bg-ice-navy transition-[width]" style={{ width: `${(done / STARTER_TOTAL) * 100}%` }} />
          </div>
        )}
        {error && <p className="mt-3 font-semibold text-red-700" role="alert">{error}</p>}
        <div className="mt-4">
          {finished
            ? <Button onClick={onOpenExams} variant="navy">Mở mục Đề thi</Button>
            : (
              <Button disabled={status === 'loading'} onClick={load}>
                {status === 'loading' ? `Đang nạp ${done}/${STARTER_TOTAL}…` : status === 'error' ? 'Nạp tiếp' : 'Nạp bộ khởi đầu'}
              </Button>
            )}
        </div>
      </div>
    </section>
  )
}
