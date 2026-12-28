import { useState } from 'react'
import { createPortal } from 'react-dom'
import { getStanding } from '../../campaign/board'
import { formatSession, isPast } from '../../campaign/time'
import { track } from '../../services/analytics'
import { getMySchool, isWeekly, OTHER_SCHOOL } from '../../services/campaign'
import { copyQr } from '../../utils/qrImage'
import { copyText, shareLink } from '../../utils/share'
import { Icon } from '../Icon'
import { Button } from '../ui'
import { Popup } from './Popup'
import { QrCode } from './QrCode'

const INVITE_LABEL = 'Rủ bạn cùng làm'

/** Một lời mời cho bạn bè, nhóm lớp lẫn nhóm trường. Ai vào cũng tự chọn trường nên không đếm nhầm. */
function Invite({ round }) {
  const [status, setStatus] = useState('')
  const { school } = getMySchool()
  const open = isWeekly(round) && !isPast(round.closesAt)
  const standing = open && school && school !== OTHER_SCHOOL ? getStanding(round.board, school) : null
  const url = `${window.location.origin}/gia-su?nguon=ban`
  const text = `Giả sử mai thi, bạn được mấy điểm? Vào làm thử với mình đi.${open ? ' Trường nào đông bạn làm nhất thì lên sóng tập kế tiếp.' : ''}`

  async function share() {
    track('score_shared')
    const result = await shareLink({ title: 'Giả sử mai thi, em được mấy điểm?', text, url })
    if (result === 'copied') setStatus('Đã chép lời mời, dán vào tin nhắn nhé.')
    else if (result === 'failed') setStatus('Máy không cho chép tự động, em nhấn giữ vào link để chép nhé.')
  }
  async function copyCode() {
    const result = await copyQr(url, 'Giả sử mai thi · iceenglish.vn')
    setStatus(result === 'copied' ? 'Đã chép mã QR, dán vào nhóm chat nhé.' : result === 'saved' ? 'Đã tải ảnh mã QR về máy.' : 'Máy không cho chép ảnh, em chụp màn hình mã QR nhé.')
  }

  return (
    <div className="mt-4">
      {standing && <p className="mb-2 text-lg font-bold text-ice-navy">{school} đang {standing.tied ? 'đồng hạng' : 'hạng'} {standing.rank} với {standing.count} bạn{standing.gap ? `, thêm ${standing.gap} bạn là bằng ${standing.next}` : ''}.</p>}
      <p className="leading-relaxed">Gửi cho bạn thân, nhóm lớp hay nhóm trường đều được.{open && ` Mỗi bạn làm xong là thêm một lượt cho trường của bạn đó. Khóa sổ ${formatSession(round.closesAt)}.`}</p>
      <div className="mt-5 flex items-center gap-4 rounded-2xl bg-ice-mist p-3">
        <QrCode className="size-28 shrink-0 rounded-lg" label="Mã QR vào làm bài" text={url} />
        <div className="min-w-0 flex-1">
          <p className="break-all font-semibold leading-snug text-ice-navy">{url.replace(/^https?:\/\//, '')}</p>
          <Button className="mt-2.5 w-full whitespace-nowrap !px-2" onClick={copyCode} size="sm" variant="white"><Icon name="copy" /> Chép mã QR</Button>
        </div>
      </div>
      <div className="mt-4 grid gap-2.5">
        <Button onClick={share} size="lg"><Icon name="share" /> Gửi lời mời</Button>
        <Button onClick={async () => setStatus(await copyText(url) ? 'Đã chép link.' : 'Máy không cho chép, em nhấn giữ vào link để chép nhé.')} variant="white"><Icon name="copy" /> Chép link</Button>
      </div>
      <p aria-live="polite" className="mt-3 font-semibold text-ice-right empty:hidden">{status}</p>
    </div>
  )
}

/** Nút rủ duy nhất của chiến dịch. Hộp mời gắn thẳng vào trang để không dính màu chữ của khối nền xanh. */
export function InviteFriends({ round, ...button }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)} {...button}><Icon name="users" /> {INVITE_LABEL}</Button>
      {open && createPortal(<Popup onClose={() => setOpen(false)} title={INVITE_LABEL}><Invite round={round} /></Popup>, document.body)}
    </>
  )
}
