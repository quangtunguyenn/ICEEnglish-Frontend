import { useCallback, useEffect, useState } from 'react'
import { getApiErrorMessage } from '../../services/api'
import { getRounds } from '../../services/campaignAdmin'
import { SkeletonRows } from '../ui'
import { ConfirmDialog, ErrorLine } from './campaign/bits'
import { vietnamToday } from './campaign/logic'
import { ReportTab } from './campaign/ReportTab'
import { RoundsTab } from './campaign/RoundsTab'
import { SeatsTab } from './campaign/SeatsTab'
import { StatsTab } from './campaign/StatsTab'

const TABS = [['rounds', 'Các tập'], ['stats', 'Bài làm và xếp hạng'], ['seats', 'Giữ chỗ'], ['report', 'Số liệu']]

/** Mục Chiến dịch. `onDirtyChange(true)` báo cho khung quản trị biết đang có phần chưa lưu, để hỏi trước khi sang mục khác. */
export function CampaignAdminSection({ onDirtyChange }) {
  const [tab, setTab] = useState('rounds')
  const [rounds, setRounds] = useState(null)
  const [today, setToday] = useState(() => vietnamToday())
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [unsaved, setUnsaved] = useState({})
  const [pending, setPending] = useState(null)
  const dirty = Object.values(unsaved).some(Boolean)

  const markDirty = useCallback((key, value) => {
    setUnsaved((current) => (Boolean(current[key]) === value ? current : { ...current, [key]: value }))
  }, [])
  const markRoundDirty = useCallback((value) => markDirty('round', value), [markDirty])

  useEffect(() => {
    let active = true
    getRounds()
      .then((list) => { if (active) { setRounds(list); setToday(vietnamToday()); setError('') } })
      .catch((failure) => { if (active) setError(getApiErrorMessage(failure, 'Chưa tải được các tập của chiến dịch.')) })
    return () => { active = false }
  }, [attempt])

  useEffect(() => { onDirtyChange?.(dirty) }, [dirty, onDirtyChange])
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange])

  useEffect(() => {
    if (!dirty) return undefined
    const warn = (event) => { event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  /** Chạy ngay khi không có gì dở dang, còn lại thì hỏi trước. */
  function guard(action) {
    if (dirty) setPending(() => action)
    else action()
  }

  return (
    <section>
      <header className="mb-6">
        <h1 className="display-3">Chiến dịch “Giả sử mai thi”</h1>
        <p className="mt-1 text-ice-muted">Soạn đề cho từng tập, đặt giờ khóa sổ, xem trường nào đông nhất và câu nào cần chữa.</p>
      </header>
      <div aria-label="Phần của chiến dịch" className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-ice-sky p-1 md:grid-cols-4" role="group">
        {TABS.map(([id, label]) => (
          <button
            aria-pressed={tab === id}
            className={`min-h-11 rounded-lg px-3 font-bold ${tab === id ? 'bg-white text-ice-navy shadow-sm' : 'text-ice-muted'}`}
            key={id}
            onClick={() => { if (id !== tab) guard(() => { setUnsaved({}); setTab(id) }) }}
            type="button"
          >
            {label}
          </button>
        ))}
      </div>
      {error && <div className="mb-4"><ErrorLine onRetry={() => { setError(''); setAttempt((value) => value + 1) }}>{error}</ErrorLine></div>}
      {!rounds && !error && <SkeletonRows rows={4} />}
      {rounds && tab === 'rounds' && <RoundsTab guard={guard} onChange={setRounds} onDirtyChange={markRoundDirty} onReload={() => setAttempt((value) => value + 1)} rounds={rounds} today={today} />}
      {rounds && tab === 'seats' && <SeatsTab rounds={rounds} />}
      {rounds && tab === 'stats' && <StatsTab rounds={rounds} today={today} />}
      {rounds && tab === 'report' && <ReportTab onDirtyChange={markDirty} today={today} />}
      {pending && (
        <ConfirmDialog cancelLabel="Ở lại" confirmLabel="Bỏ thay đổi" onCancel={() => setPending(null)} onConfirm={() => { setPending(null); pending() }} title="Bỏ các thay đổi chưa lưu?">
          <p>Phần bạn vừa sửa chưa được lưu. Rời đi là mất.</p>
        </ConfirmDialog>
      )}
    </section>
  )
}
