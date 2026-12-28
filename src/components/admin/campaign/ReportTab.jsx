import { useEffect, useState } from 'react'
import { getApiErrorMessage } from '../../../services/api'
import { getReport, saveReportNote } from '../../../services/campaignAdmin'
import { SkeletonRows } from '../../ui'
import { Badge, Btn, Card, EmptyLine, ErrorLine, inputClass } from './bits'
import { ChannelLinks, SettingsCard } from './SettingsCards'
import { formatDate, formatPercent, isRoundFinished, readReport, REPORT_COLUMNS, REPORT_STEPS } from './logic'

const STATUS = {
  ok: { label: 'đạt', tone: 'good' },
  fail: { label: 'hụt', tone: 'bad' },
  few: { label: 'chưa đủ mẫu', tone: 'wait' },
  missing: { label: 'chưa nhập lượt xem', tone: 'wait' },
}

function StepNote({ step }) {
  if (!step) return null
  const status = STATUS[step.status]
  return (
    <span className="mt-1 flex flex-wrap items-center gap-1 text-xs text-slate-600">
      {step.rate != null && ['ok', 'fail'].includes(step.status) && formatPercent(step.rate)}
      {status ? <Badge tone={status.tone}>{status.label}</Badge> : step.status === 'later' && 'chưa xét'}
    </span>
  )
}

const cell = 'max-xl:flex max-xl:items-start max-xl:justify-between max-xl:gap-4 max-xl:py-2 xl:px-2 xl:py-3 xl:align-top'
const cellLabel = 'text-sm font-semibold text-slate-600 xl:hidden'

function Row({ row, finished, onSaved, onDirtyChange }) {
  const [views, setViews] = useState(row.views == null ? '' : String(row.views))
  const [note, setNote] = useState(row.note ?? '')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const dirty = views !== (row.views == null ? '' : String(row.views)) || note.trim() !== (row.note ?? '')
  const { steps, failed } = readReport(row, finished)

  useEffect(() => { onDirtyChange(row.week, dirty) }, [dirty, onDirtyChange, row.week])

  async function save() {
    const count = views.trim() === '' ? null : Number(views)
    if (count !== null && !(Number.isInteger(count) && count >= 0 && count <= 2147483647)) { setError('Lượt xem là số từ 0 trở lên.'); return }
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await saveReportNote(row.week, { views: count, note: note.trim() || null })
      setNote(note.trim())
      setViews(count == null ? '' : String(count))
      setMessage('Đã lưu.')
      onSaved({ ...row, views: count, note: note.trim() || null })
    } catch (failure) {
      setError(getApiErrorMessage(failure, 'Chưa lưu được. Bạn thử lại nhé.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <tr className="border-slate-200 max-xl:block max-xl:rounded-xl max-xl:border max-xl:p-4 xl:border-t" role="row">
      <th className="text-left max-xl:block max-xl:pb-2 xl:px-2 xl:py-3 xl:align-top" role="rowheader" scope="row">
        <span className="block text-ice-navy">Tập {row.week}</span>
        <span className="block text-xs font-normal text-slate-600">Mở {formatDate(row.opensOn)}</span>
        {!finished && <Badge tone="info">Đang chạy</Badge>}
      </th>
      {REPORT_COLUMNS.map((column) => {
        const step = steps.find((item) => item.to === column.key)
        return (
          <td className={`${cell} ${failed?.to === column.key ? 'bg-red-50' : ''}`} key={column.key} role="cell">
            <span className={cellLabel}>{column.label}</span>
            {column.key === 'views'
              ? <input aria-label={`Lượt xem video tập ${row.week}`} className={`${inputClass} max-w-32 xl:w-28`} inputMode="numeric" min="0" onChange={(event) => { setMessage(''); setViews(event.target.value) }} type="number" value={views} />
              : <span className="max-xl:grid max-xl:justify-items-end"><strong className="tabular-nums">{row[column.key].toLocaleString('vi-VN')}</strong><StepNote step={step} /></span>}
          </td>
        )
      })}
      <td className="max-xl:block max-xl:pt-2 xl:min-w-44 xl:px-2 xl:py-3 xl:align-top" role="cell">
        <span className={`${cellLabel} mb-1 block`}>Tập này sửa gì</span>
        <textarea aria-label={`Tập ${row.week} sửa gì`} className={inputClass} maxLength={300} onChange={(event) => { setMessage(''); setNote(event.target.value) }} rows={2} value={note} />
        {dirty && <Btn className="mt-2" disabled={busy} onClick={save} variant="primary">{busy ? 'Đang lưu…' : 'Lưu'}</Btn>}
        <span aria-live="polite" className="block text-sm text-slate-600">{!dirty && message}</span>
        <ErrorLine>{error}</ErrorLine>
      </td>
    </tr>
  )
}

export function ReportTable({ rows, today, onSaved, onDirtyChange }) {
  const latest = rows.findIndex((_, index) => isRoundFinished(rows, index, today))
  const reading = latest >= 0 ? readReport(rows[latest]) : null
  return (
    <>
      <div className="mb-5 rounded-xl bg-ice-sky p-4 leading-relaxed text-ice-navy">
        <p className="font-bold">{reading ? `Đọc tập ${rows[latest].week}` : 'Chưa có tập nào chạy xong'}</p>
        <p>{reading ? reading.verdict : 'Có số để đọc sau khi tập đầu tiên chạy xong.'}</p>
      </div>
      <div className="xl:overflow-x-auto">
      <table className="w-full border-collapse text-sm max-xl:block" role="table">
        <caption className="sr-only">Số của từng tập, tập mới đứng trước</caption>
        <thead className="max-xl:hidden" role="rowgroup">
          <tr className="text-left text-slate-600" role="row">
            {['Tập', ...REPORT_COLUMNS.map((column) => column.label), 'Tập này sửa gì'].map((label) => <th className="px-2 pb-2 font-semibold" key={label} role="columnheader" scope="col">{label}</th>)}
          </tr>
        </thead>
        <tbody className="max-xl:grid max-xl:grid-cols-1 max-xl:gap-3" role="rowgroup">
          {rows.map((row, index) => <Row finished={isRoundFinished(rows, index, today)} key={row.week} onDirtyChange={onDirtyChange} onSaved={onSaved} row={row} />)}
        </tbody>
      </table>
      </div>
      <details className="mt-4 text-sm text-slate-700">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-ice-navy">Cách đọc bảng này</summary>
        <p className="leading-6">Đọc từ trái sang phải, dừng ở bước hụt đầu tiên và chỉ sửa bước đó. Số bên trái chưa đủ mẫu thì chưa kết luận gì.</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 leading-6">
          {REPORT_STEPS.map((step) => <li key={step.name}>{step.name}: cần {formatPercent(step.goal)}, đọc được khi có từ {step.sample.toLocaleString('vi-VN')} {REPORT_COLUMNS.find((column) => column.key === step.from).label.toLowerCase()}.</li>)}
          <li>Cột Dự đếm các bạn được đánh dấu “Đã dự” ở mục Giữ chỗ.</li>
          <li>Cột Học viên đếm đơn ghi danh trong thời gian tập chạy đã nhận tiền.</li>
        </ul>
      </details>
    </>
  )
}

export function ReportTab({ today, onDirtyChange }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    getReport()
      .then((list) => { if (active) { setRows(list); setError('') } })
      .catch((failure) => { if (active) setError(getApiErrorMessage(failure, 'Chưa tải được bảng số.')) })
    return () => { active = false }
  }, [attempt])

  return (
    <div className="grid grid-cols-1 gap-4">
      <Card title="Số liệu từng tập">
        <ErrorLine onRetry={() => { setError(''); setAttempt((value) => value + 1) }}>{error}</ErrorLine>
        {!rows && !error && <SkeletonRows rows={3} />}
        {rows && (rows.length
          ? <ReportTable onDirtyChange={onDirtyChange} onSaved={(saved) => setRows((current) => current.map((row) => (row.week === saved.week ? saved : row)))} rows={rows} today={today} />
          : <EmptyLine>Chưa có tập nào mở nên chưa có số.</EmptyLine>)}
      </Card>
      <ChannelLinks />
      <SettingsCard onDirtyChange={onDirtyChange} />
    </div>
  )
}
