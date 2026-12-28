import { useState } from 'react'
import { getStanding } from '../../campaign/board'
import { formatSession, isPast } from '../../campaign/time'
import { track } from '../../services/analytics'
import { getMySchool, OTHER_SCHOOL } from '../../services/campaign'
import { copyText, shareLink } from '../../utils/share'
import { Icon } from '../Icon'
import { Button } from '../ui'
import { QrCode } from './QrCode'

/** Link và mã QR để rủ bạn cùng trường. Ai vào cũng tự chọn trường nên không đếm nhầm. */
export function SchoolInvite({ round }) {
  const [status, setStatus] = useState('')
  const saved = getMySchool().school
  const school = saved === OTHER_SCHOOL ? '' : saved
  const open = !isPast(round.closesAt)
  const standing = open && school ? getStanding(round.board, school) : null
  const url = `${window.location.origin}/gia-su?nguon=ban`
  const text = `${school ? `Trường ${school} ơi, vào` : 'Vào'} làm bài "Giả sử mai thi" đi.${open ? ' Trường đông nhất khi khóa sổ được lên sóng tập kế tiếp.' : ''}`

  async function share() {
    track('score_shared')
    const result = await shareLink({ title: 'Giả sử mai thi, em được mấy điểm?', text, url })
    if (result === 'copied') setStatus('Đã chép, dán vào nhóm chat nhé.')
    else if (result === 'failed') setStatus('Máy không cho chép tự động, em nhấn giữ vào link để chép nhé.')
  }
  return (
    <div className="mt-4">
      {standing && <p className="mb-2 text-lg font-bold text-ice-navy">{school} đang {standing.tied ? 'đồng hạng' : 'hạng'} {standing.rank} với {standing.count} bạn{standing.gap ? `, thêm ${standing.gap} bạn là bằng ${standing.next}` : ''}.</p>}
      <p className="leading-relaxed">{open ? `Thả link vào nhóm chat của trường. Trường đông bạn làm bài nhất lúc khóa sổ${round.closesAt ? ` (${formatSession(round.closesAt)})` : ''} được vinh danh và lên sóng tập kế tiếp.` : 'Tập này đã khóa sổ, các bạn vẫn làm bài và xem điểm được.'}</p>
      <div className="mt-5 flex items-center gap-4 rounded-2xl bg-ice-mist p-3">
        <QrCode className="size-28 shrink-0 rounded-lg" label="Mã QR vào làm bài" text={url} />
        <p className="min-w-0 break-all font-semibold text-ice-navy">{url.replace(/^https?:\/\//, '')}</p>
      </div>
      <div className="mt-4 grid gap-2.5">
        <Button onClick={share} size="lg"><Icon name="share" /> Gửi cho bạn cùng trường</Button>
        <Button onClick={async () => setStatus(await copyText(url) ? 'Đã chép link.' : 'Máy không cho chép, em nhấn giữ vào link để chép nhé.')} variant="white"><Icon name="copy" /> Chép link</Button>
      </div>
      <p aria-live="polite" className="mt-3 font-semibold text-ice-right empty:hidden">{status}</p>
    </div>
  )
}
