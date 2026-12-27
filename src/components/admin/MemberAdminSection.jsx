import { hasOwnUsername } from '../account/accountRules'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { formatScore } from '../../config/site'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { changeAccountRole, deleteMember, getAccounts, getAdminError, inviteAccount, issueAccountLink } from '../../services/adminSite'
import { Icon } from '../Icon'
import { Button, SearchField, SkeletonRows } from '../ui'
import { accountActions, accountLinkMessage, accountLinkUrl, cleanPhone, describeAccountAction, describeSeen, formatCount, formatServerTime, ROLES } from './growth'

const inputClass =
  'h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-ice-navy focus:ring-4 focus:ring-ice-navy/10 sm:text-sm'
const cardClass = 'rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,43,92,0.04)]'
const PAGE = 50

/** Hộp hỏi lại trước việc khó hoàn tác. Lỗi hiện ngay trong hộp để người bấm không phải tìm. */
export function AskDialog({ title, children, confirmLabel, danger = false, busy = false, error = '', onCancel, onConfirm }) {
  const ref = useRef(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    // Đóng trước khi gỡ khỏi trang thì trình duyệt mới trả con trỏ về nút vừa bấm.
    return () => dialog.close()
  }, [])

  return (
    <dialog
      aria-labelledby={titleId}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/50"
      onCancel={(event) => { event.preventDefault(); if (!busy) onCancel() }}
      ref={ref}
    >
      <div className="p-6">
        <h2 className="break-words text-lg font-extrabold" id={titleId}>{title}</h2>
        <div className="mt-2 space-y-2 break-words text-sm leading-6 text-slate-600">{children}</div>
        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      </div>
      <div className="grid gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-4 sm:flex sm:justify-end">
        <Button className="min-h-11" disabled={busy} onClick={onCancel} size="sm" variant="white">Quay lại</Button>
        <Button className={`min-h-11 ${danger ? 'text-ice-wrong' : ''}`} disabled={busy} onClick={onConfirm} size="sm" variant={danger ? 'white' : 'gold'}>
          {busy ? 'Đang xử lý...' : confirmLabel}
        </Button>
      </div>
    </dialog>
  )
}

/** Đường dẫn một lần vừa cấp, kèm tin nhắn soạn sẵn. Đóng lại là không xem lại được nên phải tự tay bấm đóng. */
export function IssuedLinkPanel({ name, phone, role, paid = false, link, onClose }) {
  const [copied, setCopied] = useState('')
  const ref = useRef(null)
  const urlId = useId()
  const messageId = useId()
  const url = accountLinkUrl(link.token)
  const message = accountLinkMessage({ name, link, role, paid })
  const zalo = cleanPhone(phone)

  useEffect(() => { ref.current?.focus() }, [link.token])

  async function copy(text, done) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(done)
    } catch {
      setCopied('Trình duyệt không cho chép tự động. Bạn bấm vào ô rồi chép tay nhé.')
    }
  }

  return (
    <section aria-label={`Đường dẫn cho ${name}`} className={`${cardClass} mb-5 scroll-mt-20 border-emerald-300 p-5`} ref={ref} tabIndex={-1}>
      <h2 className="break-words text-lg font-extrabold">
        {link.purpose === 'RESET' ? 'Đường dẫn đặt lại mật khẩu' : 'Đường dẫn kích hoạt'} cho {name}
      </h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Chỉ hiện một lần, dùng được một lần, hạn tới {formatServerTime(link.expiresAt)}. Ai có đường dẫn này cũng vào được tài khoản, nên chỉ gửi cho đúng người.
      </p>
      <label className="mt-4 block text-sm font-semibold text-slate-700" htmlFor={urlId}>Đường dẫn</label>
      <input className={`${inputClass} mt-1.5`} id={urlId} onFocus={(event) => event.target.select()} readOnly value={url} />
      <label className="mt-4 block text-sm font-semibold text-slate-700" htmlFor={messageId}>Tin nhắn Zalo soạn sẵn</label>
      <textarea className={`${inputClass} mt-1.5 h-auto py-2.5 leading-6`} id={messageId} onFocus={(event) => event.target.select()} readOnly rows={5} value={message} />
      <div className="mt-4 flex flex-wrap gap-2.5">
        <Button className="min-h-11" onClick={() => copy(message, 'Đã chép tin nhắn. Mở Zalo rồi dán vào nhé.')} size="sm"><Icon name="copy" /> Chép tin nhắn</Button>
        <Button className="min-h-11" onClick={() => copy(url, 'Đã chép đường dẫn.')} size="sm" variant="white"><Icon name="link" /> Chép đường dẫn</Button>
        {zalo && <Button className="min-h-11" href={`https://zalo.me/${zalo}`} rel="noreferrer" size="sm" target="_blank" variant="white">Mở Zalo {zalo}</Button>}
        <Button className="min-h-11" onClick={onClose} size="sm" variant="white">Đã gửi, đóng lại</Button>
      </div>
      <p aria-live="polite" className="mt-3 min-h-6 text-sm font-semibold text-emerald-700">{copied}</p>
    </section>
  )
}

function Stat({ label, value }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="font-bold text-slate-900">{value}</dd>
    </div>
  )
}

const score = (value) => (value == null ? 'Chưa có' : formatScore(value))

export function AccountItem({ account, now, onAsk }) {
  const actions = accountActions(account.role)
  const learner = account.role === 'MEMBER' || account.role === 'STUDENT'
  const phone = cleanPhone(account.phone)
  const name = account.fullName || account.username
  return (
    <li className={`${cardClass} p-5`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="min-w-0 break-words text-lg font-bold text-ice-navy">{name}</p>
        {!account.active && <span className="rounded-md bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">Đang bị khóa</span>}
        {!account.activated && <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">Chưa đặt mật khẩu</span>}
      </div>
      <p className="mt-1 break-words text-sm text-slate-500">
        {account.activated && hasOwnUsername(account) && <>Tên đăng nhập {account.username}. </>}
        {account.email ? <>{account.email}{!account.emailVerified && ' (chưa xác minh)'}. </> : 'Chưa có email. '}
        Tạo lúc {formatServerTime(account.createdAt)}.
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3 lg:grid-cols-6">
        {learner && (
          <>
            <Stat label="Đề đã làm" value={formatCount(account.examCount)} />
            <Stat label="Điểm cao nhất" value={score(account.bestScore)} />
            <Stat label="Điểm gần nhất" value={score(account.lastScore)} />
            <Stat label="Mục tiêu" value={account.targetScore == null ? 'Chưa đặt' : formatScore(account.targetScore)} />
            <Stat label="Từ đã lưu" value={formatCount(account.savedWords)} />
          </>
        )}
        <Stat label="Vào gần nhất" value={describeSeen(account.lastSeenAt, now)} />
      </dl>
      <div className="mt-4 flex flex-wrap gap-2.5">
        {phone && <Button className="min-h-11" href={`tel:${phone}`} size="sm" variant="white"><Icon name="phone" /> {phone}</Button>}
        {phone && <Button className="min-h-11" href={`https://zalo.me/${phone}`} rel="noreferrer" size="sm" target="_blank" variant="white">Nhắn Zalo</Button>}
        {actions.link && (
          <Button aria-label={`Cấp đường dẫn mới cho ${name}`} className="min-h-11" onClick={() => onAsk('link', account)} size="sm" variant="white">
            <Icon name="link" /> Cấp đường dẫn mới
          </Button>
        )}
        {actions.changeTo && (
          <Button aria-label={`Chuyển ${name} thành ${actions.changeTo === 'STUDENT' ? 'học viên' : 'tài khoản miễn phí'}`} className="min-h-11" onClick={() => onAsk('role', account)} size="sm" variant={actions.changeTo === 'STUDENT' ? 'navy' : 'white'}>
            {actions.changeTo === 'STUDENT' ? 'Chuyển thành học viên' : 'Chuyển về miễn phí'}
          </Button>
        )}
        {actions.remove && (
          <Button aria-label={`Xóa tài khoản ${name}`} className="min-h-11 text-ice-wrong" onClick={() => onAsk('remove', account)} size="sm" variant="white">
            <Icon name="trash" /> Xóa
          </Button>
        )}
      </div>
    </li>
  )
}

export function InviteForm({ onInvited }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    setBusy(true)
    setError('')
    try {
      const link = await inviteAccount(values)
      form.reset()
      onInvited({ name: values.fullName.trim(), phone: values.phone, role: values.role, link })
    } catch (requestError) {
      setError(getAdminError(requestError, 'Chưa mời được. Bạn thử lại nhé.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <details className={`${cardClass} mb-5`}>
      <summary className="flex min-h-14 items-center gap-2 px-5 font-bold text-ice-navy"><Icon name="plus" /> Mời học viên hoặc giáo viên</summary>
      <form className="border-t border-slate-100 p-5" onSubmit={submit}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-slate-700">Vai trò
            <select className={`${inputClass} mt-1.5`} name="role">
              <option value="STUDENT">Học viên</option>
              <option value="TEACHER">Giáo viên</option>
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-700">Họ và tên
            <input autoComplete="off" className={`${inputClass} mt-1.5`} maxLength={100} minLength={2} name="fullName" required />
          </label>
          <label className="text-sm font-semibold text-slate-700">Số điện thoại (không bắt buộc)
            <input autoComplete="off" className={`${inputClass} mt-1.5`} inputMode="tel" name="phone" type="tel" />
          </label>
          <label className="text-sm font-semibold text-slate-700">Email (không bắt buộc)
            <input autoComplete="off" className={`${inputClass} mt-1.5`} maxLength={100} name="email" type="email" />
          </label>
        </div>
        <p className="mt-3 text-sm leading-6 text-slate-500">Website tạo tài khoản rồi đưa bạn một đường dẫn để gửi cho người đó tự đặt mật khẩu. Có email thì đường dẫn cũng được gửi qua thư khi dịch vụ gửi thư đang chạy.</p>
        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <Button className="mt-4 min-h-11" disabled={busy} size="sm" type="submit">{busy ? 'Đang tạo...' : 'Tạo tài khoản và lấy đường dẫn'}</Button>
      </form>
    </details>
  )
}

export function MemberAdminSection() {
  const [role, setRole] = useState('MEMBER')
  const [keyword, setKeyword] = useState('')
  const needle = useDebouncedValue(keyword.trim())
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [visible, setVisible] = useState(PAGE)
  const [asking, setAsking] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [issued, setIssued] = useState(null)

  useEffect(() => {
    let active = true
    getAccounts({ role, ...(needle && { keyword: needle }) })
      .then((rows) => { if (active) { setResult({ role, needle, rows, now: Date.now() }); setError('') } })
      .catch((requestError) => { if (active) setError(getAdminError(requestError, 'Chưa tải được danh sách tài khoản.')) })
    return () => { active = false }
  }, [attempt, needle, role])

  const rows = result?.role === role ? result.rows : null
  const stale = rows && result.needle !== needle
  const current = ROLES.find((item) => item.id === role)

  function ask(kind, account) {
    setActionError('')
    setNotice('')
    setAsking({ kind, account })
  }

  async function run() {
    const { kind, account } = asking
    const name = account.fullName || account.username
    setBusy(true)
    setActionError('')
    try {
      if (kind === 'link') {
        const link = await issueAccountLink(account.id)
        setIssued({ name, phone: account.phone, role: account.role, link })
      } else if (kind === 'role') {
        const target = accountActions(account.role).changeTo
        await changeAccountRole(account.id, target)
        setNotice(target === 'STUDENT' ? `${name} đã là học viên.` : `${name} đã về tài khoản miễn phí.`)
      } else {
        await deleteMember(account.id)
        setNotice(`Đã xóa tài khoản của ${name}.`)
      }
      setAsking(null)
      setAttempt((value) => value + 1)
    } catch (requestError) {
      setActionError(getAdminError(requestError, 'Chưa làm được. Bạn thử lại nhé.'))
    } finally {
      setBusy(false)
    }
  }

  function selectRole(next) {
    setRole(next)
    setVisible(PAGE)
    setError('')
  }

  const copy = asking && describeAccountAction(asking.kind, asking.account)

  return (
    <section>
      <header className="mb-6">
        <h1 className="display-3">Tài khoản</h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">Xem ai đang học đều để gọi trước, mời người mới, cấp lại đường dẫn khi quên mật khẩu.</p>
      </header>

      <InviteForm onInvited={(next) => { setIssued(next); setNotice(''); selectRole(next.role); setKeyword(''); setAttempt((value) => value + 1) }} />
      {issued && <IssuedLinkPanel key={issued.link.token} {...issued} onClose={() => setIssued(null)} />}

      <div className="mb-5 grid grid-cols-1 gap-3 lg:grid-cols-[auto_1fr]">
        <div aria-label="Loại tài khoản" className="grid grid-cols-2 gap-1 rounded-xl bg-ice-sky p-1 sm:grid-cols-4" role="group">
          {ROLES.map((item) => (
            <button
              aria-pressed={role === item.id}
              className={`min-h-11 rounded-lg px-4 font-bold ${role === item.id ? 'bg-white text-ice-navy shadow-sm' : 'text-ice-muted'}`}
              key={item.id}
              onClick={() => selectRole(item.id)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </div>
        <SearchField label="Tìm tài khoản" onChange={(value) => { setKeyword(value); setVisible(PAGE) }} placeholder="Tên, email hoặc số điện thoại" value={keyword} />
      </div>

      <p aria-live="polite" className="mb-3 text-sm font-semibold text-emerald-700">{notice}</p>
      {error && (
        <p className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ice-wrong-soft px-4 py-3 font-medium text-ice-wrong" role="alert">
          {error} <button className="min-h-11 font-bold underline" onClick={() => setAttempt((value) => value + 1)} type="button">Tải lại</button>
        </p>
      )}
      {!rows && !error && <SkeletonRows className="h-40" rows={3} />}
      {rows && (
        <div aria-busy={stale || undefined} className={stale ? 'opacity-60' : ''}>
          <p className="mb-3 text-sm text-slate-500" role="status">
            {rows.length ? `${formatCount(rows.length)} ${current.person}, ai vừa vào học xếp trước.` : needle ? 'Không có tài khoản nào khớp.' : `Chưa có ${current.person} nào.`}
          </p>
          <ul className="grid grid-cols-1 gap-3">
            {rows.slice(0, visible).map((account) => <AccountItem account={account} key={account.id} now={result.now} onAsk={ask} />)}
          </ul>
          {rows.length > visible && <Button className="mt-4 min-h-11 w-full" onClick={() => setVisible((value) => value + PAGE)} size="sm" variant="white">Xem thêm {Math.min(PAGE, rows.length - visible)} tài khoản</Button>}
          {role === 'STUDENT' && <p className="mt-4 text-sm text-slate-500">Khóa hoặc xóa hẳn học viên thì làm ở mục Học viên.</p>}
        </div>
      )}

      {asking && (
        <AskDialog busy={busy} confirmLabel={copy.confirm} danger={copy.danger} error={actionError} onCancel={() => setAsking(null)} onConfirm={run} title={copy.title}>
          {copy.lines.map((line) => <p key={line}>{line}</p>)}
        </AskDialog>
      )}
    </section>
  )
}
