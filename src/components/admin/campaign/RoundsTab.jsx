import { useRef, useState } from 'react'
import { getApiErrorMessage } from '../../../services/api'
import { importRounds } from '../../../services/campaignAdmin'
import { Icon } from '../../Icon'
import { Btn, ConfirmDialog, EmptyLine } from './bits'
import { formatDate, getRoundState, orderRounds, parseRoundsFile } from './logic'
import { RoundEditor, StateBadge } from './RoundEditor'

function ImportButton({ rounds, onImported }) {
  const inputRef = useRef(null)
  const [picked, setPicked] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function read(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    try {
      setPicked({ name: file.name, rounds: parseRoundsFile(await file.text()) })
    } catch (failure) {
      setPicked({ name: file.name, rounds: null })
      setError(getApiErrorMessage(failure, 'Không đọc được tệp này.'))
    }
  }

  async function send() {
    if (!picked.rounds) { setPicked(null); return }
    setBusy(true)
    setError('')
    try {
      const result = await importRounds(picked.rounds)
      setPicked(null)
      onImported(`Đã nhập tệp: thêm ${result.added} tuần, cập nhật ${result.updated} tuần, bỏ qua ${result.skipped} tuần đã duyệt.`)
    } catch (failure) {
      setError(getApiErrorMessage(failure, 'Chưa nhập được tệp. Chưa có tuần nào thay đổi.'))
    } finally {
      setBusy(false)
    }
  }

  const weeks = picked?.rounds?.map((round) => round.week) ?? []
  const kept = weeks.filter((week) => rounds.some((round) => round.week === week && round.published))
  const replaced = weeks.filter((week) => rounds.some((round) => round.week === week && !round.published))
  return (
    <>
      <input accept="application/json,.json" aria-label="Chọn tệp lịch" className="hidden" onChange={read} ref={inputRef} type="file" />
      <Btn icon="paper" onClick={() => inputRef.current?.click()}>Nhập từ tệp</Btn>
      {picked && (
        <ConfirmDialog busy={busy} confirmLabel={picked.rounds ? 'Nhập' : 'Đã hiểu'} danger={false} error={error} onCancel={() => setPicked(null)} onConfirm={send} title="Nhập lịch từ tệp">
          <p className="break-words font-semibold">{picked.name}</p>
          {picked.rounds && <>
            <p>Tệp có {weeks.length} tuần: {weeks.join(', ')}. Tuần nhập vào là bản nháp, học sinh chưa thấy.</p>
            {replaced.length > 0 && <p>Bản nháp đang có của tuần {replaced.join(', ')} sẽ được thay bằng bản trong tệp.</p>}
            {kept.length > 0 && <p>Tuần {kept.join(', ')} đã duyệt nên giữ nguyên.</p>}
          </>}
        </ConfirmDialog>
      )}
    </>
  )
}

export function RoundsTab({ rounds, today, onChange, onReload, onDirtyChange, guard }) {
  const [editing, setEditing] = useState(null)
  const [notice, setNotice] = useState('')

  if (editing) {
    return (
      <RoundEditor
        onClose={() => guard(() => setEditing(null))}
        onDeleted={(week) => { onChange(rounds.filter((round) => round.week !== week)); setEditing(null); setNotice(`Đã xóa tuần ${week}.`) }}
        onDirtyChange={onDirtyChange}
        onSaved={(saved) => { onChange([...rounds.filter((round) => round.week !== saved.week), saved]); setEditing({ round: saved }) }}
        round={editing.round}
        rounds={rounds}
        today={today}
      />
    )
  }

  const open = (round) => { setNotice(''); setEditing({ round }) }
  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap gap-2">
        <Btn icon="plus" onClick={() => open(null)} variant="primary">Thêm tuần</Btn>
        <ImportButton onImported={(message) => { setNotice(message); onReload() }} rounds={rounds} />
      </div>
      <p aria-live="polite" className={notice ? 'rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900' : 'sr-only'}>{notice}</p>
      {rounds.length
        ? (
          <ul className="grid grid-cols-1 gap-2">
            {orderRounds(rounds, today).map((round) => (
              <li key={round.week}>
                <button className="flex w-full items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-slate-400" onClick={() => open(round)} type="button">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-ice-sky text-center font-extrabold leading-none text-ice-navy"><span><span className="block text-[0.65rem] font-semibold">Tuần</span>{round.week}</span></span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-bold text-slate-900">{round.title}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
                      <StateBadge state={getRoundState(round, rounds, today)} />
                      <span>Mở {formatDate(round.opensOn)}</span>
                      <span>{round.questions?.length ?? 0} câu</span>
                    </span>
                  </span>
                  <Icon className="text-slate-400" name="chevronRight" />
                </button>
              </li>
            ))}
          </ul>
        )
        : <EmptyLine>Chưa có tuần nào. Thêm tuần đầu tiên hoặc nhập từ tệp.</EmptyLine>}
    </div>
  )
}
