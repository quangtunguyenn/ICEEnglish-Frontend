import { useEffect, useRef, useState } from 'react'
import { getApiErrorMessage } from '../../../services/api'
import { deleteSeat, getSeats, setSeatAttended } from '../../../services/campaignAdmin'
import { SkeletonRows } from '../../ui'
import { Badge, Btn, CheckField, ConfirmDialog, CopyBtn, EmptyLine, ErrorLine, Modal, SelectField, TextField } from './bits'
import { buildMessage, formatMoment, pruneSent, readSent, suggestTemplate, TEMPLATES, ticketLink, toggleSent, vietnamNow, writeSent, zaloLink } from './logic'

/** Chép bằng ô chữ có sẵn: xong ngay trong cú bấm, nên mở Zalo liền sau đó vẫn kịp chép. */
function copyFromField(field) {
  if (!field) return false
  field.focus()
  field.select()
  field.setSelectionRange(0, field.value.length)
  try { return document.execCommand('copy') } catch { return false }
}

export function MessageDialog({ seat, round, sent, onSent, onClose }) {
  const [number, setNumber] = useState(() => suggestTemplate(seat, sent, vietnamNow()))
  const [text, setText] = useState(() => buildMessage(number, seat, round))
  const [status, setStatus] = useState('')
  const boxRef = useRef(null)
  const unfilled = /\[[^\]]+\]/.test(text)

  function choose(next) {
    setNumber(next)
    setText(buildMessage(next, seat, round))
    setStatus('')
  }

  // Zalo mở bằng liên kết thường nên trình duyệt không chặn; việc chép phải xong ngay trong cú bấm.
  function send(event) {
    if (!copyFromField(boxRef.current?.querySelector('textarea'))) {
      event.preventDefault()
      setStatus('Máy này không cho chép tự động. Bạn bôi đen tin nhắn, chép tay rồi mở Zalo.')
      return
    }
    onSent(number, true)
    setStatus('Đã chép tin. Sang Zalo rồi dán vào khung chat.')
  }

  return (
    <Modal
      footer={<Btn href={zaloLink(seat.phone)} icon="send" onClick={send} variant="primary">Chép và mở Zalo</Btn>}
      onClose={onClose}
      title={`Nhắn ${seat.name}`}
    >
      <div className="grid grid-cols-1 gap-4">
        <div aria-label="Mẫu tin" className="grid grid-cols-1 gap-1.5" role="group">
          {TEMPLATES.map((template) => (
            <button
              aria-pressed={number === template.number}
              className={`flex min-h-12 items-center gap-3 rounded-xl border px-3 py-1.5 text-left text-sm ${number === template.number ? 'border-ice-navy bg-ice-sky' : 'border-slate-200 hover:bg-slate-50'}`}
              key={template.number}
              onClick={() => choose(template.number)}
              type="button"
            >
              <strong className="w-4 text-center text-ice-navy">{template.number}</strong>
              <span className="min-w-0 flex-1"><strong className="block text-slate-900">{template.label}</strong><span className="text-slate-600">{template.when}</span></span>
              {sent.includes(template.number) && <Badge tone="good">Đã nhắn</Badge>}
            </button>
          ))}
        </div>
        <div ref={boxRef}>
          <TextField hint="Sửa được trước khi gửi." label="Tin nhắn" multiline onChange={setText} rows={8} value={text} />
        </div>
        {unfilled && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">Còn chỗ trong ngoặc vuông cần điền trước khi gửi.</p>}
        <p aria-live="polite" className="text-sm font-medium text-slate-700">{status}</p>
        {sent.includes(number) && <Btn onClick={() => { onSent(number, false); setStatus('') }} variant="ghost">Bỏ đánh dấu đã nhắn mẫu {number}</Btn>}
      </div>
    </Modal>
  )
}

function describeExam(seat) {
  if (seat.examTotal != null) return `Đã nộp đề, đúng ${seat.examCorrect}/${seat.examTotal} câu`
  return seat.examStarted ? 'Đã vào làm đề, chưa nộp' : 'Chưa làm đề'
}

export function Seat({ seat, sent, busy, onAttend, onDelete, onMessage }) {
  return (
    <li className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:grid-cols-[1fr_auto] lg:items-center">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2"><strong className="break-words text-lg text-ice-navy">{seat.name}</strong>
          {sent.length ? <Badge tone="good">Đã nhắn mẫu {sent.join(', ')}</Badge> : <Badge tone="wait">Chưa nhắn</Badge>}
        </p>
        <p className="break-words text-sm leading-6 text-slate-700">
          <a className="font-semibold text-ice-blue underline" href={`tel:${seat.phone}`}>{seat.phone}</a>{seat.school && `, ${seat.school}`}
        </p>
        <p className="text-sm leading-6 text-slate-700">{describeExam(seat)}{seat.scoreNote && <span className="break-words">. Điểm giả sử: {seat.scoreNote}</span>}</p>
        <p className="text-sm leading-6 text-slate-600">
          {seat.week > 0 ? `Tuần ${seat.week}, ` : ''}{seat.sessionAt ? `buổi chữa ${formatMoment(seat.sessionAt)}` : 'chưa có buổi chữa'}. Giữ chỗ lúc {formatMoment(seat.createdAt)}{seat.source && `, từ ${seat.source}`}.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <CheckField checked={seat.attended} className="mr-2" disabled={busy} onChange={(event) => onAttend(seat, event.target.checked)}>Đã dự</CheckField>
        <Btn icon="chat" onClick={() => onMessage(seat.id)} variant="primary">Nhắn Zalo</Btn>
        <CopyBtn label={`Chép link vé của ${seat.name}`} text={ticketLink(seat)}>Link vé</CopyBtn>
        <Btn aria-label={`Xóa chỗ của ${seat.name}`} disabled={busy} icon="trash" onClick={() => onDelete(seat)} variant="danger">Xóa</Btn>
      </div>
    </li>
  )
}

export function SeatsTab({ rounds }) {
  const [seats, setSeats] = useState(null)
  const [sent, setSent] = useState(readSent)
  const [week, setWeek] = useState('')
  const [onlyNew, setOnlyNew] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [busyId, setBusyId] = useState('')
  const [messageId, setMessageId] = useState('')
  const [deleting, setDeleting] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    let active = true
    getSeats()
      .then((rows) => {
        if (!active) return
        setSeats(rows)
        setError('')
        const known = pruneSent(readSent(), rows)
        writeSent(known)
        setSent(known)
      })
      .catch((failure) => { if (active) setError(getApiErrorMessage(failure, 'Chưa tải được danh sách giữ chỗ.')) })
    return () => { active = false }
  }, [attempt])

  // Nhắn Zalo xong quay lại thì có ngay chỗ mới.
  useEffect(() => {
    const refresh = () => { if (!document.hidden) setAttempt((value) => value + 1) }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])

  function markSent(seatId, number, on) {
    const next = toggleSent(readSent(), seatId, number, on)
    writeSent(next)
    setSent(next)
  }

  async function attend(seat, attended) {
    const mark = (value) => setSeats((rows) => rows.map((row) => (row.id === seat.id ? { ...row, attended: value } : row)))
    setBusyId(seat.id)
    setError('')
    mark(attended)
    try {
      await setSeatAttended(seat.id, attended)
    } catch (failure) {
      mark(!attended)
      setError(getApiErrorMessage(failure, 'Chưa lưu được. Bạn đánh dấu lại nhé.'))
    } finally {
      setBusyId('')
    }
  }

  async function remove() {
    setBusyId(deleting.id)
    setDeleteError('')
    try {
      await deleteSeat(deleting.id)
      setSeats((rows) => rows.filter((row) => row.id !== deleting.id))
      setDeleting(null)
    } catch (failure) {
      setDeleteError(getApiErrorMessage(failure, 'Chưa xóa được. Bạn thử lại nhé.'))
    } finally {
      setBusyId('')
    }
  }

  const weeks = [...new Set((seats ?? []).map((seat) => seat.week))].sort((a, b) => b - a)
  const shown = (seats ?? []).filter((seat) => (week === '' || seat.week === Number(week)) && (!onlyNew || !sent[seat.id]?.length))
  const messageSeat = seats?.find((seat) => seat.id === messageId)
  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="grid items-end gap-x-5 gap-y-2 sm:grid-cols-[14rem_auto_1fr]">
        <SelectField label="Tuần" onChange={setWeek} value={week}>
          <option value="">Tất cả các tuần</option>
          {weeks.map((item) => <option key={item} value={item}>{item > 0 ? `Tuần ${item}` : 'Chưa vào tuần nào'}</option>)}
        </SelectField>
        <CheckField checked={onlyNew} onChange={(event) => setOnlyNew(event.target.checked)}>Chỉ hiện bạn chưa nhắn</CheckField>
        <p aria-live="polite" className="text-sm text-slate-600 sm:pb-3 sm:text-right">{seats && `${shown.length} chỗ`}</p>
      </div>
      <p className="text-sm text-slate-600">Dấu “Đã nhắn” chỉ nhớ trên máy này. Người khác mở máy khác sẽ không thấy.</p>
      <ErrorLine onRetry={() => { setError(''); setAttempt((value) => value + 1) }}>{error}</ErrorLine>
      {!seats && !error && <SkeletonRows className="h-32" rows={4} />}
      {seats && (shown.length
        ? <ul className="grid grid-cols-1 gap-3">{shown.map((seat) => <Seat busy={busyId === seat.id} key={seat.id} onAttend={attend} onDelete={(item) => { setDeleteError(''); setDeleting(item) }} onMessage={setMessageId} seat={seat} sent={sent[seat.id] ?? []} />)}</ul>
        : <EmptyLine>{seats.length ? 'Không có chỗ nào khớp.' : 'Chưa có bạn nào giữ chỗ.'}</EmptyLine>)}
      {messageSeat && (
        <MessageDialog
          key={messageSeat.id}
          onClose={() => setMessageId('')}
          onSent={(number, on) => markSent(messageSeat.id, number, on)}
          round={rounds.find((round) => round.week === messageSeat.week)}
          seat={messageSeat}
          sent={sent[messageSeat.id] ?? []}
        />
      )}
      {deleting && (
        <ConfirmDialog busy={busyId === deleting.id} confirmLabel="Xóa hẳn" error={deleteError} onCancel={() => setDeleting(null)} onConfirm={remove} title={`Xóa chỗ của ${deleting.name}?`}>
          <p>Tên và số điện thoại của bạn này sẽ mất hẳn. Vé bạn đang giữ cũng không mở được nữa.</p>
        </ConfirmDialog>
      )}
    </div>
  )
}
