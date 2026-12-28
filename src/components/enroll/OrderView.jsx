import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatPrice } from '../../config/site'
import { useSession } from '../../hooks/useSession'
import { useSubmit } from '../../hooks/useSubmit'
import { claimEnrollment, getActivationToken } from '../../services/account'
import { getApiErrorMessage, getAuthProfile } from '../../services/api'
import { getSession } from '../../services/session'
import { ContactButtons, PhoneLinks } from '../account/ContactIce'
import { FormMessage } from '../account/fields'
import { Icon } from '../Icon'
import { Button, PageHeader, StateNote } from '../ui'
import { BankTransfer } from './BankTransfer'
import { describeOrder, isOpen } from './orderState'

// Mỗi lần xin là một đường dẫn mới kèm một email, nên mỗi đơn chỉ xin một lần dù React có gắn lại trang.
const activations = new Map()
function getActivationOnce(id) {
  if (!activations.has(id)) activations.set(id, getActivationToken(id))
  return activations.get(id)
}

function PaidOrder({ order }) {
  const { id, needsActivation } = order
  const session = useSession()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!needsActivation) {
      // Tài khoản miễn phí đang đăng nhập vừa thành học viên: tải lại hồ sơ để mở khóa ngay.
      if (getSession()) getAuthProfile().catch(() => { /* Lần tải trang sau sẽ cập nhật. */ })
      return undefined
    }
    let active = true
    getActivationOnce(id)
      .then((token) => { if (active) navigate(`/kich-hoat#${token}`, { replace: true }) })
      .catch((requestError) => {
        activations.delete(id)
        if (active) setError(getApiErrorMessage(requestError, 'Chưa mở được trang kích hoạt.'))
      })
    return () => { active = false }
  }, [id, needsActivation, attempt, navigate])

  if (!needsActivation) {
    return (
      <div className="mt-6">
        <p className="leading-relaxed">{session ? 'Tài khoản của bạn đã mở toàn bộ đề, từ vựng và bài đọc.' : 'Bạn đăng nhập bằng tài khoản của mình để vào học.'}</p>
        <Button className="mt-5" size="lg" to={session ? '/' : '/dang-nhap'}>{session ? 'Vào góc học tập' : 'Đăng nhập để vào học'}</Button>
      </div>
    )
  }
  if (!error) return <p className="mt-6 leading-relaxed" role="status">Đang mở trang để bạn chọn tên đăng nhập và mật khẩu...</p>
  return (
    <div className="mt-6 grid gap-4">
      <FormMessage error={error} />
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => { setError(''); setAttempt(attempt + 1) }} variant="navy"><Icon name="refresh" /> Thử lại</Button>
        <Button to="/dang-nhap" variant="white">Đăng nhập</Button>
      </div>
      <p>Vẫn chưa được thì gọi ICE <PhoneLinks />.</p>
    </div>
  )
}

function Claim({ order, onChange }) {
  const { sending, error, submit } = useSubmit(async () => { onChange(await claimEnrollment(order.id)) }, { fallback: 'Chưa báo được cho ICE. Bạn thử lại nhé.' })
  return (
    <section aria-labelledby="claim-title" className="panel p-5 sm:p-8">
      <h2 className="text-xl font-bold" id="claim-title">Chuyển xong rồi?</h2>
      <p className="mt-1 leading-relaxed">Bấm nút này để ICE biết mà đối chiếu. Chưa chuyển thì khoan bấm nhé.</p>
      <div className="mt-5 grid justify-items-start gap-4">
        <FormMessage error={error} />
        <Button disabled={sending} onClick={submit} size="lg">{sending ? 'Đang báo...' : 'Tôi đã chuyển khoản'}</Button>
      </div>
    </section>
  )
}

/** Một đơn ghi danh. `bank` trống là ICE chưa điền tài khoản; `siteReady` là đã biết chắc có hay không. */
export function OrderView({ order, bank, siteReady, zalo, stopped, onChange, onRecheck, onForget }) {
  const waitingForBank = !bank && !siteReady && order.status === 'PENDING'
  const copy = describeOrder(order, Boolean(bank) || waitingForBank)
  const open = isOpen(order)
  return (
    <div className="shell max-w-4xl pb-16">
      <PageHeader description={`Mã đơn ${order.code}, ghi danh cho ${order.fullName}, học phí ${formatPrice(order.amount)}.`} title="Đơn ghi danh của bạn" />
      <div className="grid gap-5">
        <section aria-labelledby="order-status" className="panel p-5 sm:p-8">
          <div aria-live="polite">
            <p className="sticker px-3 py-1 font-bold">{copy.label}</p>
            <h2 className="display-3 mt-3" id="order-status">{copy.title}</h2>
            <p className="mt-2 leading-relaxed">{copy.text}</p>
          </div>
          {order.status === 'PAID' && <PaidOrder order={order} />}
          {open && (stopped ? (
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
              <p className="leading-relaxed text-ice-muted">Trang đã thôi tự kiểm tra vì mở khá lâu.</p>
              <Button onClick={onRecheck} size="sm" className="min-h-11" variant="navy"><Icon name="refresh" /> Kiểm tra lại</Button>
            </div>
          ) : <p className="mt-4 text-sm leading-relaxed text-ice-muted">Cứ để trang này mở, trạng thái tự cập nhật.</p>)}
          {(!open || !bank) && order.status !== 'PAID' && !waitingForBank && <ContactButtons className="mt-5" zalo={zalo} />}
        </section>

        {waitingForBank && <div className="skeleton h-80" role="status"><span className="sr-only">Đang tải thông tin chuyển khoản</span></div>}
        {bank && order.status === 'PENDING' && <><BankTransfer bank={bank} order={order} /><Claim onChange={onChange} order={order} /></>}
        {bank && order.status === 'CLAIMED' && (
          <details className="panel px-5 sm:px-8">
            <summary className="flex min-h-14 items-center font-bold text-ice-navy">Xem lại thông tin chuyển khoản</summary>
            <p className="pb-4 leading-relaxed">Lỡ bấm báo trước khi chuyển thì bạn vẫn chuyển theo thông tin này, không cần tạo đơn khác.</p>
            <div className="pb-5"><BankTransfer bank={bank} order={order} /></div>
          </details>
        )}

        {open && bank && (
          <section aria-labelledby="order-help" className="px-1">
            <h2 className="text-xl font-bold" id="order-help">Có gì chưa rõ?</h2>
            <p className="mt-1 leading-relaxed">Hỏi ICE trước khi chuyển khoản cũng được.</p>
            <ContactButtons className="mt-4" zalo={zalo} />
          </section>
        )}
        <div className="border-t border-ice-line pt-5">
          <p className="leading-relaxed text-ice-muted">Dùng chung máy với người khác? Tạo đơn khác sẽ xóa đơn này khỏi máy. ICE vẫn giữ đơn, mã là {order.code}.</p>
          <Button className="mt-3 min-h-11" onClick={onForget} size="sm" variant="white">Tạo đơn khác</Button>
        </div>
      </div>
    </div>
  )
}

export function MissingOrder({ zalo, onForget }) {
  return (
    <div className="shell pb-16">
      <PageHeader title="Ghi danh ICE Masterclass" />
      <StateNote
        action={<><Button onClick={onForget}>Tạo đơn mới</Button><ContactButtons className="justify-center" zalo={zalo} /></>}
        title="Không tìm thấy đơn này"
      >
        Đơn có thể đã được xóa, hoặc đường dẫn bị thiếu một phần. Nếu bạn đã chuyển khoản, đừng tạo đơn mới mà gọi ICE để kiểm tra.
      </StateNote>
    </div>
  )
}
