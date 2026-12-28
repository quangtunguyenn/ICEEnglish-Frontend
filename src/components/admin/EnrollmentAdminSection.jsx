import { useEffect, useState } from 'react'
import { formatPrice } from '../../config/site'
import { cancelEnrollment, confirmEnrollment, getAdminError, getEnrollments } from '../../services/adminSite'
import { Icon } from '../Icon'
import { Button, SearchField, SkeletonRows } from '../ui'
import { arrangeOrders, cleanPhone, describeSource, formatServerTime, isOpenOrder, ORDER_FILTERS, ORDER_STATUS } from './growth'
import { AskDialog, IssuedLinkPanel } from './MemberAdminSection'

export function OrderItem({ order, busy, onAsk, onLink }) {
  const phone = cleanPhone(order.phone)
  const status = ORDER_STATUS[order.status]
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(16,43,92,0.04)]">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <p className="break-words text-lg font-bold text-ice-navy">{order.fullName}</p>
          <p className="mt-1"><span className={`inline-block rounded-md px-2 py-0.5 text-sm font-semibold ring-1 ring-inset ${status.tone}`}>{status.label}</span></p>
        </div>
        <p className="text-right">
          <span className="block text-xl font-extrabold tabular-nums text-slate-900">{formatPrice(order.amount)}</span>
          <span className="font-mono text-sm text-slate-600">{order.code}</span>
        </p>
      </div>
      <div className="mt-3 space-y-1 break-words text-sm leading-6 text-slate-600">
        <p>
          Giữ chỗ lúc {formatServerTime(order.createdAt)}.
          {order.claimedAt && ` Báo đã chuyển lúc ${formatServerTime(order.claimedAt)}.`}
          {order.paidAt && ` Nhận tiền lúc ${formatServerTime(order.paidAt)}${order.confirmedBy ? `, người xác nhận: ${order.confirmedBy}` : ''}.`}
        </p>
        {order.source && <p>Biết ICE qua: {describeSource(order.source)}</p>}
        {order.email && <p>Email: {order.email}</p>}
        {order.note && <p className="whitespace-pre-line rounded-xl bg-slate-50 px-3.5 py-2.5 text-slate-800">{order.note}</p>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2.5">
        {order.status !== 'PAID' && (
          <Button aria-label={`Đã nhận tiền của ${order.fullName}`} className="min-h-11" disabled={busy} onClick={() => onAsk('confirm', order)} size="sm" variant={isOpenOrder(order) ? 'gold' : 'white'}>
            <Icon name="check" strokeWidth={3} /> Đã nhận tiền
          </Button>
        )}
        {order.status === 'PAID' && (
          <Button aria-label={`Lấy đường dẫn kích hoạt cho ${order.fullName}`} className="min-h-11" disabled={busy} onClick={() => onLink(order)} size="sm" variant="white">
            <Icon name="link" /> Lấy đường dẫn kích hoạt
          </Button>
        )}
        <Button className="min-h-11" href={`tel:${phone}`} size="sm" variant="white"><Icon name="phone" /> {order.phone}</Button>
        <Button className="min-h-11" href={`https://zalo.me/${phone}`} rel="noreferrer" size="sm" target="_blank" variant="white">Nhắn Zalo</Button>
        {isOpenOrder(order) && (
          <Button aria-label={`Hủy đơn của ${order.fullName}`} className="min-h-11 text-ice-wrong" disabled={busy} onClick={() => onAsk('cancel', order)} size="sm" variant="white">Hủy đơn</Button>
        )}
      </div>
    </li>
  )
}

export function OrderQuestion({ kind, order }) {
  if (kind === 'cancel') {
    return (
      <>
        <p>Đơn {order.code}, {formatPrice(order.amount)}. Người ghi danh sẽ thấy đơn đã hủy. Tên và số điện thoại vẫn còn ở đây để bạn liên hệ lại.</p>
        {order.status === 'CLAIMED' && <p className="font-semibold text-ice-wrong">Người này đã báo chuyển khoản. Bạn xem lại tài khoản ngân hàng trước khi hủy.</p>}
      </>
    )
  }
  return (
    <>
      <p>Bạn đối chiếu trong tài khoản ngân hàng: số tiền <strong>{formatPrice(order.amount)}</strong>, nội dung <strong>{order.code}</strong>.</p>
      {order.status === 'CANCELLED' && <p className="font-semibold text-ice-wrong">Đơn này đang ở trạng thái đã hủy, xác nhận sẽ mở lại đơn.</p>}
      <p>{order.userId ? 'Tài khoản đang có của người này được chuyển thành học viên' : 'Website tạo ngay một tài khoản học viên cho người này'}, mở toàn bộ phần dành cho lớp. Đơn đã nhận tiền thì không hủy ở đây được nữa.</p>
    </>
  )
}

/** Đơn ghi danh Masterclass. `onPendingChange` báo cho khung quản trị biết còn bao nhiêu đơn đang chờ. */
export function EnrollmentAdminSection({ onPendingChange }) {
  const [orders, setOrders] = useState(null)
  const [filter, setFilter] = useState('all')
  const [keyword, setKeyword] = useState('')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [asking, setAsking] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [issued, setIssued] = useState(null)

  useEffect(() => {
    let active = true
    getEnrollments()
      .then((rows) => {
        if (!active) return
        setOrders(rows)
        setError('')
        onPendingChange?.(rows.filter(isOpenOrder).length)
      })
      .catch((requestError) => { if (active) setError(getAdminError(requestError, 'Chưa tải được đơn ghi danh.')) })
    return () => { active = false }
  }, [attempt, onPendingChange])

  // Mở app ngân hàng đối chiếu rồi quay lại thì danh sách tự mới.
  useEffect(() => {
    const refresh = () => { if (!document.hidden) setAttempt((value) => value + 1) }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])

  function replaceOrder(next) {
    setOrders((current) => current.map((order) => (order.id === next.id ? next : order)))
    setAttempt((value) => value + 1)
  }

  function showConfirmation(order, { enrollment, link, separateAccount }) {
    const received = order.status === 'PAID' ? '' : `Đã nhận ${formatPrice(enrollment.amount)} của ${enrollment.fullName}. `
    setIssued(link && { name: enrollment.fullName, phone: enrollment.phone, role: 'STUDENT', paid: true, link })
    setNotice(link
      ? `${received}Gửi đường dẫn bên dưới để người học đặt mật khẩu.${separateAccount ? ' Email trong đơn đã có một tài khoản miễn phí, nhưng đơn gửi lúc chưa đăng nhập nên website tạo tài khoản học viên riêng. Nhắc người học dùng tài khoản mới này.' : ''}`
      : enrollment.userId
        ? `${received}${enrollment.fullName} đã có mật khẩu, đăng nhập như bình thường là vào học được.`
        : `${received}Tài khoản gắn với đơn này không còn. Bạn mời lại ở mục Tài khoản.`)
    replaceOrder(enrollment)
  }

  async function run() {
    const { kind, order } = asking
    setBusy(true)
    setActionError('')
    try {
      if (kind === 'confirm') {
        showConfirmation(order, await confirmEnrollment(order.id))
      } else {
        replaceOrder(await cancelEnrollment(order.id))
        setNotice(`Đã hủy đơn ${order.code} của ${order.fullName}.`)
      }
      setAsking(null)
    } catch (requestError) {
      setActionError(getAdminError(requestError, 'Chưa làm được. Bạn thử lại nhé.'))
    } finally {
      setBusy(false)
    }
  }

  /** Máy chủ cho xác nhận lại nhiều lần: đơn đã nhận tiền thì chỉ cấp thêm đường dẫn, không tạo thêm tài khoản. */
  async function fetchLink(order) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      showConfirmation(order, await confirmEnrollment(order.id))
    } catch (requestError) {
      setError(getAdminError(requestError, 'Chưa lấy được đường dẫn. Bạn thử lại nhé.'))
    } finally {
      setBusy(false)
    }
  }

  const shown = orders && arrangeOrders(orders, filter, keyword)

  return (
    <section>
      <header className="mb-6">
        <h1 className="display-3">Ghi danh</h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">Thấy tiền vào tài khoản ngân hàng với đúng mã đơn thì bấm “Đã nhận tiền”, người học có tài khoản ngay.</p>
      </header>

      <p aria-live="polite" className="mb-3 font-semibold text-emerald-700">{notice}</p>
      {issued && <IssuedLinkPanel key={issued.link.token} {...issued} onClose={() => { setIssued(null); setNotice('') }} />}

      <div className="mb-5 grid grid-cols-1 gap-3 lg:grid-cols-[auto_1fr]">
        <div aria-label="Trạng thái đơn" className="grid grid-cols-2 gap-1 rounded-xl bg-ice-sky p-1 sm:grid-cols-4" role="group">
          {ORDER_FILTERS.map((item) => (
            <button
              aria-pressed={filter === item.id}
              className={`min-h-11 rounded-lg px-3 font-bold ${filter === item.id ? 'bg-white text-ice-navy shadow-sm' : 'text-ice-muted'}`}
              key={item.id}
              onClick={() => setFilter(item.id)}
              type="button"
            >
              {item.label} {orders && `(${arrangeOrders(orders, item.id).length})`}
            </button>
          ))}
        </div>
        <SearchField label="Tìm đơn" onChange={setKeyword} placeholder="Tên, số điện thoại hoặc mã đơn" value={keyword} />
      </div>

      {error && (
        <p className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ice-wrong-soft px-4 py-3 font-medium text-ice-wrong" role="alert">
          {error} <button className="min-h-11 font-bold underline" onClick={() => setAttempt((value) => value + 1)} type="button">Tải lại</button>
        </p>
      )}
      {!orders && !error && <SkeletonRows className="h-44" rows={3} />}
      {shown && (shown.length
        ? <ul className="grid grid-cols-1 gap-3">{shown.map((order) => <OrderItem busy={busy} key={order.id} onAsk={(kind, target) => { setActionError(''); setNotice(''); setAsking({ kind, order: target }) }} onLink={fetchLink} order={order} />)}</ul>
        : <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">{keyword ? 'Không có đơn nào khớp.' : filter === 'open' ? 'Không còn đơn nào đang chờ.' : 'Chưa có đơn nào.'}</p>)}
      {orders?.length >= 300 && <p className="mt-4 text-sm text-slate-500">Đơn đã xong chỉ hiện 300 đơn gần nhất.</p>}

      {asking && (
        <AskDialog
          busy={busy}
          confirmLabel={asking.kind === 'confirm' ? 'Đã nhận tiền' : 'Hủy đơn'}
          danger={asking.kind === 'cancel'}
          error={actionError}
          onCancel={() => setAsking(null)}
          onConfirm={run}
          title={asking.kind === 'confirm' ? `Đã nhận ${formatPrice(asking.order.amount)} từ ${asking.order.fullName}?` : `Hủy đơn của ${asking.order.fullName}?`}
        >
          <OrderQuestion {...asking} />
        </AskDialog>
      )}
    </section>
  )
}
