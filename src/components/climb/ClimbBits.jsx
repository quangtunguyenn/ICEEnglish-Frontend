import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getStreak, MILESTONES } from '../../study/progress'
import { isSoundOn, playSound, setSound } from '../../utils/sound'
import { shareLink } from '../../utils/share'
import { SITE_URL } from '../../utils/seo'
import { Icon } from '../Icon'
import { Bubble, Button } from '../ui'

export const metres = (value) => `${Math.round(value).toLocaleString('vi-VN')} m`

/** Tên núi đặt giữa câu: "Núi Bà Rá" thành "núi Bà Rá". */
export const inText = (name) => name[0].toLocaleLowerCase('vi-VN') + name.slice(1)

/** Ba sao của một màn: học xong, còn nhớ qua hôm sau, còn nhớ sau hơn mười ngày. */
export function Stars({ count, size = '1rem', className = '' }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`}>
      {[1, 2, 3].map((star) => (
        <svg aria-hidden="true" height={size} key={star} viewBox="0 0 24 24" width={size}>
          <path d="M12 2.500 14.900 8.700 21.700 9.500 16.700 14.200 18 20.900 12 17.600 6 20.900 7.300 14.200 2.300 9.500 9.100 8.700z" fill={star <= count ? '#fbb726' : '#d2ddf4'} stroke={star <= count ? '#d48f08' : '#b9c8ea'} strokeLinejoin="round" strokeWidth="1.400" />
        </svg>
      ))}
      <span className="sr-only">{count} trên 3 sao</span>
    </span>
  )
}

/** Áo ấm giữ chuỗi: lỡ một ngày thì mất một áo thay vì mất cả chuỗi. */
function Coat({ on }) {
  return (
    <svg aria-hidden="true" height="1.9rem" viewBox="0 0 32 32" width="1.9rem">
      <path d="M11 4 4 8l-2 9 5 2 1-4v13h16V15l1 4 5-2-2-9-7-4c-1 3-3 4-5 4s-4-1-5-4z" fill={on ? '#fbb726' : '#e4edff'} stroke={on ? '#8a5c00' : '#a9bbe4'} strokeLinejoin="round" strokeWidth="1.800" />
      <path d="M16 8v20M19 14h2M19 19h2" fill="none" stroke={on ? '#8a5c00' : '#a9bbe4'} strokeLinecap="round" strokeWidth="1.800" />
    </svg>
  )
}

export function CoatNote({ days }) {
  const { coats, streak, next } = getStreak(days)
  return (
    <div className="mt-4 flex items-center gap-3 rounded-2xl bg-ice-mist px-4 py-3">
      <span className="flex shrink-0 -space-x-1"><Coat on={coats > 0} /><Coat on={coats > 1} /></span>
      <p className="text-sm leading-snug">
        <strong className="text-ice-navy">{coats ? `${coats} áo ấm` : 'Chưa có áo ấm'}</strong>{' '}
        {coats ? 'Lỡ một ngày, áo giữ chuỗi cho em.' : 'Học 3 ngày liền được một chiếc, lỡ một ngày áo sẽ giữ chuỗi.'}
        {next && streak > 0 && <span className="block text-ice-muted">Còn {next - streak} ngày tới mốc {next} ngày.</span>}
      </p>
    </div>
  )
}

/** Mốc chuỗi ngày vừa chạm hôm nay, để chúc mừng đúng một lần. */
export const getMilestone = (before, after) => MILESTONES.find((day) => before < day && after >= day) ?? null

export function SoundToggle({ className = '' }) {
  const [on, setOn] = useState(isSoundOn)
  return (
    <button
      aria-label="Âm báo đúng sai"
      aria-pressed={on}
      className={`grid size-11 shrink-0 place-items-center rounded-full ${on ? 'text-ice-navy' : 'text-ice-muted'} hover:bg-ice-sky ${className}`}
      onClick={() => {
        setSound(!on)
        setOn(!on)
        if (!on) playSound('tap')
      }}
      type="button"
    >
      <span className="relative grid place-items-center"><Icon name="sound" size="1.4rem" />{!on && <span aria-hidden="true" className="absolute h-[1.7rem] w-0.5 -rotate-45 rounded bg-current" />}</span>
    </button>
  )
}

const FLAKES = Array.from({ length: 22 }, (_, index) => ({
  left: `${(index * 37) % 100}%`, '--wait': `${(index % 7) * 0.12}s`, '--time': `${1.9 + (index % 5) * 0.3}s`, '--drift': `${((index * 13) % 9) - 4}rem`,
  width: `${0.5 + (index % 3) * 0.2}rem`, height: `${0.5 + (index % 3) * 0.2}rem`,
}))

/** Mảnh băng và mảnh vàng rơi xuống lúc ăn mừng, chạy một lần rồi thôi. */
export function IceBurst() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      {FLAKES.map((style, index) => <span className={`climb-flake rounded-[2px] ${['bg-ice-gold', 'bg-[#a9c4ff]', 'bg-ice-blue'][index % 3]}`} key={index} style={style} />)}
    </span>
  )
}

/** Gửi cho bạn: mở bảng chia sẻ của máy, không có thì chép sẵn. */
export function ShareButton({ path, text, title = 'Leo núi từ vựng, ICE English', children, variant = 'white', ...props }) {
  const [note, setNote] = useState('')
  return (
    <>
      <Button
        onClick={async () => {
          const result = await shareLink({ title, text, url: `${SITE_URL}${path}` })
          setNote(result === 'copied' ? 'Đã chép, dán vào Zalo hay Messenger là xong.' : result === 'failed' ? 'Máy chưa cho chép, em chụp màn hình gửi nhé.' : '')
        }}
        variant={variant}
        {...props}
      >
        <Icon name="share" /> {children}
      </Button>
      <span aria-live="polite" className={note ? 'basis-full text-center text-sm font-semibold text-ice-right' : 'sr-only'}>{note}</span>
    </>
  )
}

export function QuestRow({ done, icon, title, text, to, action, idle }) {
  const body = (
    <>
      <Bubble className={idle ? 'text-ice-muted' : ''} on={done ? 'right' : idle ? undefined : 'gold'} size="2.9rem"><Icon name={done ? 'check' : icon} size="1.3rem" strokeWidth={done ? 3.2 : 2} /></Bubble>
      <span className="min-w-0 flex-1">
        <span className={`block text-lg font-bold leading-snug ${done || idle ? 'text-ice-muted' : 'text-ice-navy'}`}>{title}</span>
        <span className="block leading-snug text-ice-muted">{text}</span>
      </span>
      {!done && !idle && <span className="hidden shrink-0 rounded-xl bg-ice-sky px-3.5 py-2 font-bold text-ice-navy group-hover:bg-ice-gold sm:block">{action}</span>}
    </>
  )
  const className = 'group flex min-h-20 items-center gap-4 rounded-2xl px-3 py-3 sm:px-4'
  return idle ? <div className={className}>{body}</div> : <Link className={`${className} hover:bg-ice-gold-50`} to={to}>{body}</Link>
}
