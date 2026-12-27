import { useEffect, useState } from 'react'
import { formatPrice } from '../../config/site'
import { isInAppBrowser } from '../../utils/inAppBrowser'
import { buildVietQr } from '../../utils/vietqr'
import { copyText } from '../account/clipboard'
import { Icon } from '../Icon'
import { Button } from '../ui'
import { buildQrMatrix, drawQr, toSvgPath } from './qr'

function CopyRow({ label, value, copy = value, onCopy, strong }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-ice-line py-3 last:border-0">
      <div className="min-w-0">
        <dt className="text-sm text-ice-muted">{label}</dt>
        <dd className={`break-words font-bold text-ice-navy ${strong ? 'text-xl tabular-nums' : ''}`}>{value}</dd>
      </div>
      <dd>
        <Button aria-label={`Chép ${label.toLocaleLowerCase('vi-VN')}`} className="min-h-11" onClick={() => onCopy(label, copy)} size="sm" variant="white">
          <Icon name="copy" /> Chép
        </Button>
      </dd>
    </div>
  )
}

function saveFile(blob, name) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

function QrCode({ content, code, onStatus }) {
  const [matrix, setMatrix] = useState(null)
  const [failed, setFailed] = useState(false)
  const [picture, setPicture] = useState('')
  const inApp = isInAppBrowser()

  useEffect(() => {
    let active = true
    buildQrMatrix(content)
      .then((result) => { if (active) setMatrix(result) })
      .catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [content])

  async function save() {
    const canvas = drawQr(matrix)
    const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/png') })
    const name = `${code}.png`
    const file = blob && new File([blob], name, { type: 'image/png' })
    if (file && window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] })
        return
      } catch (error) {
        if (error?.name === 'AbortError') return
      }
    }
    // Zalo và Facebook chặn tải tệp. Đổi mã thành ảnh thật thì nhấn giữ để lưu được.
    setPicture(canvas.toDataURL('image/png'))
    if (blob && !inApp) {
      saveFile(blob, name)
      onStatus('Đã tải ảnh mã QR về máy.')
    } else {
      onStatus('Nhấn giữ vào mã QR rồi chọn Lưu ảnh. Không được thì chụp màn hình.')
    }
  }

  if (failed) return <p className="rounded-2xl bg-ice-gold-50 px-5 py-4 leading-relaxed">Chưa tạo được mã QR. Bạn chép thông tin bên cạnh để chuyển khoản nhé.</p>
  const label = `Mã QR chuyển khoản, nội dung ${code}`
  return (
    <div>
      <div className="mx-auto w-full max-w-72 overflow-hidden rounded-2xl border-2 border-ice-line bg-white">
        {picture && <img alt={label} className="block aspect-square w-full" src={picture} />}
        {!picture && matrix && (
          <svg aria-label={label} className="block aspect-square w-full" role="img" shapeRendering="crispEdges" viewBox={`0 0 ${matrix.length} ${matrix.length}`}>
            <path d={`M0 0h${matrix.length}v${matrix.length}H0z`} fill="#fff" />
            <path d={toSvgPath(matrix)} fill="#000" />
          </svg>
        )}
        {!matrix && <div className="skeleton aspect-square" role="status"><span className="sr-only">Đang tạo mã QR</span></div>}
      </div>
      <Button className="mx-auto mt-4 flex min-h-11" disabled={!matrix} onClick={save} size="sm" variant="white"><Icon name="arrowDown" /> Lưu ảnh mã QR</Button>
      <p className="mt-4 text-sm leading-relaxed text-ice-muted">
        {inApp ? 'Bạn đang mở trang trong Zalo, Facebook hoặc một ứng dụng khác nên máy không tự quét được màn hình của mình.' : 'Đang xem trên chính điện thoại dùng để chuyển khoản?'}
        {' '}Lưu ảnh này, mở ứng dụng ngân hàng, vào mục quét mã rồi chọn ảnh từ thư viện. Hoặc chép từng dòng thông tin.
      </p>
    </div>
  )
}

/** Thông tin chuyển khoản của một đơn. `bank` do quản trị viên điền trong mục Cài đặt. */
export function BankTransfer({ order, bank }) {
  const [status, setStatus] = useState('')
  const rows = [
    { label: 'Ngân hàng', value: bank.name },
    { label: 'Số tài khoản', value: bank.accountNumber, strong: true },
    { label: 'Chủ tài khoản', value: bank.accountName },
    { label: 'Số tiền', value: formatPrice(order.amount), copy: String(order.amount), strong: true },
    { label: 'Nội dung chuyển khoản', value: order.code, strong: true },
  ]

  async function copy(label, text) {
    const copied = await copyText(text)
    setStatus(copied ? `Đã chép ${label.toLocaleLowerCase('vi-VN')}.` : 'Máy không cho chép tự động. Bạn nhấn giữ vào dòng chữ để chép.')
  }

  return (
    <section aria-labelledby="transfer-title" className="panel p-5 sm:p-8">
      <h2 className="display-3" id="transfer-title">Chuyển khoản học phí</h2>
      <p className="mt-3 rounded-2xl bg-ice-gold-100 px-5 py-4 leading-relaxed">
        <strong className="text-ice-navy">Bạn chưa đủ 18 tuổi?</strong> Cho ba mẹ xem trang này và đồng ý rồi hãy chuyển khoản.
      </p>
      <div className="mt-6 grid gap-8 md:grid-cols-[18rem_1fr]">
        <QrCode
          code={order.code}
          content={buildVietQr({ bin: bank.bin, accountNumber: bank.accountNumber, amount: order.amount, content: order.code })}
          onStatus={setStatus}
        />
        <div className="min-w-0">
          <dl>{rows.map((row) => <CopyRow key={row.label} onCopy={copy} {...row} />)}</dl>
          <Button className="mt-4 w-full" onClick={() => copy('tất cả thông tin', rows.map((row) => `${row.label}: ${row.value}`).join('\n'))} variant="white">
            <Icon name="copy" /> Chép tất cả
          </Button>
          <p className="mt-4 leading-relaxed">Giữ đúng nội dung <strong className="text-ice-navy">{order.code}</strong> để ICE nhận ra bạn. Trước khi xác nhận trong ứng dụng ngân hàng, xem lại tên chủ tài khoản có khớp không.</p>
        </div>
      </div>
      <p aria-live="polite" className="mt-4 font-semibold text-ice-right empty:hidden">{status}</p>
    </section>
  )
}
