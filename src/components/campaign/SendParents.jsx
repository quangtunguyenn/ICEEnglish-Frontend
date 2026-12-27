import { useState } from 'react'
import { Link } from 'react-router-dom'
import { encodeSlip } from '../../campaign/slip'
import { useSession } from '../../hooks/useSession'
import { track } from '../../services/analytics'
import { shareLink } from '../../utils/share'
import { TextField } from '../account/fields'
import { Icon } from '../Icon'
import { ScorePicker } from '../ScorePicker'
import { Button } from '../ui'

/** Phiếu Điểm giả sử: em tự xem lại rồi tự gửi. Tên và điểm chỉ nằm trong đường dẫn em gửi. */
export function SendParents({ slip, suggested }) {
  const session = useSession()
  const [name, setName] = useState(session?.fullName?.trim().split(/\s+/).at(-1) ?? '')
  const [target, setTarget] = useState(suggested)
  const [status, setStatus] = useState('')
  const url = `/phieu#${encodeSlip({ ...slip, name: name.trim(), target })}`

  async function send() {
    track('parents_sent')
    const result = await shareLink({ title: 'Phiếu Điểm giả sử môn Tiếng Anh', text: 'Ba mẹ coi giúp con tờ phiếu này nha:', url: `${window.location.origin}${url}` })
    setStatus(result === 'copied' ? 'Đã chép tin nhắn kèm link, dán vào Zalo gửi ba mẹ nhé.' : result === 'failed' ? 'Máy không cho chép tự động. Em bấm xem phiếu rồi chép địa chỉ trên trình duyệt nhé.' : '')
  }

  return (
    <div className="mt-3 grid gap-5">
      <p className="leading-relaxed">Phiếu ghi điểm ước lượng, dạng còn sai và cách ICE giúp. Ba mẹ mở là đọc được, không cần tài khoản.</p>
      <TextField autoComplete="given-name" hint="Bỏ trống cũng được." label="Tên của em" maxLength={30} onChange={(event) => setName(event.target.value)} value={name} />
      <ScorePicker label="Em muốn được mấy điểm?" name="slip-target" onChange={setTarget} value={target} values={[5, 6, 7, 8, 9, 10]} />
      <div className="grid gap-2.5">
        <Button onClick={send} size="lg"><Icon name="send" /> Gửi ba mẹ</Button>
        <Link className="link flex min-h-11 items-center justify-center" rel="noreferrer" target="_blank" to={url}>Xem trước phiếu</Link>
      </div>
      <p aria-live="polite" className="font-semibold text-ice-right empty:hidden">{status}</p>
    </div>
  )
}
