import { useState } from 'react'
import { useSubmit } from '../../hooks/useSubmit'
import { track } from '../../services/analytics'
import { createClass, getMySchool, OTHER_SCHOOL, useCampaign } from '../../services/campaign'
import { copyText, shareLink } from '../../utils/share'
import { TextField } from '../account/fields'
import { Icon } from '../Icon'
import { Button } from '../ui'
import { QrCode } from './QrCode'

export function ClassProgress({ room }) {
  const left = Math.max(0, room.goal - room.count)
  return (
    <div>
      <p className="font-semibold leading-snug text-ice-navy">
        {room.count} bạn lớp {room.name} đã làm xong{left > 0 ? `, còn ${left} bạn nữa thầy chữa riêng cho lớp.` : '.'}
      </p>
      <div aria-hidden="true" className="mt-2 h-3 overflow-hidden rounded-full bg-ice-sky"><span className="block h-full rounded-full bg-ice-gold" style={{ width: `${Math.min(100, (room.count / room.goal) * 100)}%` }} /></div>
      {room.place && (
        <p className="mt-2 leading-relaxed">
          {room.place <= room.weeklyLimit
            ? `Đủ ${room.goal} bạn rồi! Lớp em có buổi chữa riêng 30 phút online tuần này. Nhắn ICE để chọn giờ nhé.`
            : `Lớp em đủ ${room.goal} bạn, nhưng tuần này ICE đã nhận đủ ${room.weeklyLimit} lớp. Nhắn ICE để xếp sang tuần sau.`}
        </p>
      )}
    </div>
  )
}

/** Tạo link lớp: chọn trường, gõ tên lớp, nhận link và mã QR để thả vào nhóm chat. */
export function ClassInvite({ week }) {
  const { schools, moreSchools } = useCampaign()
  const saved = getMySchool().school
  const isListed = schools.includes(saved) || moreSchools.includes(saved)
  const [school, setSchool] = useState(isListed ? saved : saved && saved !== OTHER_SCHOOL ? OTHER_SCHOOL : '')
  const [typed, setTyped] = useState(isListed || saved === OTHER_SCHOOL ? '' : saved)
  const [name, setName] = useState('')
  const [room, setRoom] = useState(null)
  const [status, setStatus] = useState('')
  const { sending, error, submit } = useSubmit(async () => {
    setRoom(await createClass({ school: school === OTHER_SCHOOL ? typed.trim() : school, name: name.trim(), week }))
  }, { fallback: 'Chưa tạo được link. Em thử lại nhé.' })

  if (!room) {
    return (
      <form className="mt-4 grid gap-4" onSubmit={submit}>
        <p className="leading-relaxed">Thả link vào nhóm lớp. Đủ 20 bạn làm bài trong tuần, thầy ICE chữa riêng cho lớp em 30 phút online, miễn phí. Mỗi tuần nhận 3 lớp đủ sớm nhất.</p>
        <label className="font-semibold text-ice-navy">Trường
          <select className="field mt-1.5" onChange={(event) => setSchool(event.target.value)} required value={school}>
            <option value="">Chọn trường</option>
            {[...schools, ...moreSchools, OTHER_SCHOOL].map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        {school === OTHER_SCHOOL && <TextField autoComplete="off" label="Tên trường" maxLength={60} onChange={(event) => setTyped(event.target.value)} required value={typed} />}
        <TextField autoCapitalize="characters" autoComplete="off" label="Tên lớp" maxLength={16} onChange={(event) => setName(event.target.value)} placeholder="12A5" required value={name} />
        {error && <p className="font-semibold text-ice-wrong" role="alert">{error}</p>}
        <Button disabled={sending} size="lg" type="submit">{sending ? 'Đang tạo…' : 'Lấy link lớp'}</Button>
      </form>
    )
  }

  const url = `${window.location.origin}/lop/${room.code}`
  const text = `Lớp ${room.name} ơi, vào làm bài "Giả sử mai thi" đi. Đủ ${room.goal} bạn là thầy ICE chữa riêng cho lớp mình.`
  async function share() {
    track('score_shared')
    const result = await shareLink({ title: `Lớp ${room.name}, ${room.school}`, text, url })
    if (result === 'copied') setStatus('Đã chép, dán vào nhóm lớp nhé.')
  }
  return (
    <div className="mt-4">
      <ClassProgress room={room} />
      <div className="mt-5 flex items-center gap-4 rounded-2xl bg-ice-mist p-3">
        <QrCode className="size-28 shrink-0 rounded-lg" label={`Mã QR của lớp ${room.name}`} text={url} />
        <p className="min-w-0 break-all font-semibold text-ice-navy">{url.replace(/^https?:\/\//, '')}</p>
      </div>
      <div className="mt-4 grid gap-2.5">
        <Button onClick={share} size="lg"><Icon name="share" /> Gửi vào nhóm lớp</Button>
        <Button onClick={async () => setStatus(await copyText(url) ? 'Đã chép link.' : 'Máy không cho chép, em nhấn giữ vào link để chép nhé.')} variant="white"><Icon name="copy" /> Chép link</Button>
      </div>
      <p aria-live="polite" className="mt-3 font-semibold text-ice-right empty:hidden">{status}</p>
    </div>
  )
}
