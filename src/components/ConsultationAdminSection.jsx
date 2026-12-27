import { useEffect, useMemo, useState } from 'react'
import { EXAM } from '../config/site'
import { getApiErrorMessage, getConsultationRequests, updateConsultationStatus } from '../services/api'
import { Icon } from './Icon'
import { Bubble, Button, SearchField, SkeletonRows } from './ui'

const TABS = [
  { status: 'NOT_DONE', label: 'Cần gọi', empty: 'Không còn ai chờ gọi. Giỏi lắm!' },
  { status: 'DONE', label: 'Đã gọi', empty: 'Chưa có khách nào được đánh dấu đã gọi.' },
]

function requestError(error, fallback) {
  if (error.response?.status === 401) return 'Phiên đăng nhập đã hết hạn. Bạn đăng nhập lại nhé.'
  if (error.response?.status === 403) return 'Tài khoản này không được xem danh sách khách tư vấn.'
  return getApiErrorMessage(error, fallback)
}

function describeGrade(birthYear) {
  const grade = 12 - (18 - (EXAM.year - birthYear))
  return grade >= 10 && grade <= 12 ? `Lớp ${grade}, sinh ${birthYear}` : `Sinh ${birthYear}`
}

/** Giờ gửi do máy chủ ghi theo giờ Việt Nam, dạng 2026-12-27T13:05:11. */
function describeTime(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})/.exec(value || '')
  return match ? `${match[4]} ngày ${match[3]}/${match[2]}/${match[1]}` : ''
}

function Lead({ lead, busy, onToggle }) {
  const phone = String(lead.phoneNumberRequest).replace(/[^\d+]/g, '')
  const done = lead.status === 'DONE'
  return (
    <li className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-panel lg:flex-row lg:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <Bubble aria-label={`Muốn đạt ${lead.targetGrade} điểm`} on={done ? undefined : 'gold'} role="img" size="3rem">{lead.targetGrade}</Bubble>
        <div className="min-w-0">
          <p className="break-words text-lg font-bold text-ice-navy">{lead.studentFullname}</p>
          <p className="text-ice-muted">{describeGrade(lead.bod)}, gửi lúc {describeTime(lead.dateRequest)}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <Button href={`tel:${phone}`} size="sm" variant={done ? 'white' : 'gold'}><Icon name="phone" /> {lead.phoneNumberRequest}</Button>
        <Button href={`https://zalo.me/${phone.replace(/^\+84/, '0')}`} rel="noreferrer" size="sm" target="_blank" variant="white">Nhắn Zalo</Button>
        <Button disabled={busy} onClick={() => onToggle(lead)} size="sm" variant={done ? 'white' : 'navy'}>
          {done ? 'Chuyển lại cần gọi' : <><Icon name="check" strokeWidth={3} /> Đã gọi</>}
        </Button>
      </div>
    </li>
  )
}

/** Danh sách khách để lại số. `onPendingChange` báo cho khung quản trị biết còn bao nhiêu khách chưa gọi. */
export function ConsultationAdminSection({ onPendingChange }) {
  const [tab, setTab] = useState('NOT_DONE')
  const [date, setDate] = useState('')
  const [keyword, setKeyword] = useState('')
  const [leads, setLeads] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    getConsultationRequests(date ? { date } : {})
      .then((rows) => {
        if (!active) return
        setLeads(rows)
        setError('')
        if (!date) onPendingChange?.(rows.filter((row) => row.status === 'NOT_DONE').length)
      })
      .catch((requestFailure) => { if (active) setError(requestError(requestFailure, 'Không thể tải danh sách khách tư vấn.')) })
    return () => { active = false }
  }, [attempt, date, onPendingChange])

  // Quay lại tab này sau khi gọi điện hay làm việc khác thì tự lấy khách mới.
  useEffect(() => {
    const refresh = () => { if (!document.hidden) setAttempt((value) => value + 1) }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])

  const shown = useMemo(() => {
    const needle = keyword.trim().toLocaleLowerCase('vi')
    return (leads ?? []).filter((lead) => lead.status === tab &&
      (!needle || `${lead.studentFullname} ${lead.phoneNumberRequest}`.toLocaleLowerCase('vi').includes(needle)))
  }, [keyword, leads, tab])

  async function toggle(lead) {
    const status = lead.status === 'DONE' ? 'NOT_DONE' : 'DONE'
    setBusyId(lead.id)
    setError('')
    try {
      await updateConsultationStatus(lead.id, status)
      setAttempt((value) => value + 1)
      setLeads((current) => current.map((item) => (item.id === lead.id ? { ...item, status } : item)))
    } catch (requestFailure) {
      setError(requestError(requestFailure, 'Chưa cập nhật được. Bạn bấm lại nhé.'))
    } finally {
      setBusyId('')
    }
  }

  return (
    <section>
      <header className="mb-6">
        <h1 className="display-3">Khách xin tư vấn</h1>
        <p className="mt-1 text-ice-muted">Gọi càng sớm càng dễ gặp. Gọi xong bấm “Đã gọi” để không ai gọi trùng.</p>
      </header>
      <div className="mb-5 grid gap-3 lg:grid-cols-[auto_1fr_auto]">
        <div aria-label="Trạng thái" className="grid grid-cols-2 gap-1 rounded-xl bg-ice-sky p-1" role="group">
          {TABS.map((item) => (
            <button
              aria-pressed={tab === item.status}
              className={`min-h-11 rounded-lg px-5 font-bold ${tab === item.status ? 'bg-white text-ice-navy shadow-sm' : 'text-ice-muted'}`}
              key={item.status}
              onClick={() => setTab(item.status)}
              type="button"
            >
              {item.label} {leads && `(${leads.filter((lead) => lead.status === item.status).length})`}
            </button>
          ))}
        </div>
        <SearchField label="Tìm khách" onChange={setKeyword} placeholder="Tìm theo tên hoặc số điện thoại" value={keyword} />
        <label className="flex items-center gap-3 font-semibold">Ngày gửi
          <input className="field w-auto" onChange={(event) => { setLeads(null); setDate(event.target.value) }} type="date" value={date} />
        </label>
      </div>
      {error && (
        <p className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ice-wrong-soft px-4 py-3 font-medium text-ice-wrong" role="alert">
          {error} <button className="font-bold underline" onClick={() => setAttempt((value) => value + 1)} type="button">Tải lại</button>
        </p>
      )}
      {!leads && !error && <SkeletonRows rows={4} />}
      {leads && (shown.length
        ? <ul className="grid gap-3">{shown.map((lead) => <Lead busy={busyId === lead.id} key={lead.id} lead={lead} onToggle={toggle} />)}</ul>
        : <p className="rounded-2xl bg-white p-8 text-center text-ice-muted shadow-panel">{keyword || date ? 'Không có khách nào khớp.' : TABS.find((item) => item.status === tab).empty}</p>)}
    </section>
  )
}
