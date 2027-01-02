import { EXAM } from '../../config/site'
import { useNow } from '../../hooks/useNow'
import { useSession } from '../../hooks/useSession'
import { getStreak, getWeek } from '../../study/progress'
import { getReminderUrl } from '../../utils/calendar'
import { CoatNote } from '../climb/ClimbBits'
import { Icon } from '../Icon'
import { Bubble, Button } from '../ui'

const DAY_LETTERS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

/** Chuỗi ngày học và 7 ngày gần nhất. */
export function WeekStreak({ days, className = '' }) {
  const { streak, today } = getStreak(days)
  // HTML dựng sẵn mang ngày của hôm đưa web lên, nên tên thứ chỉ điền khi đã biết hôm nay là ngày nào.
  const ready = useNow() !== null
  return (
    <section aria-labelledby="streak-title" className={`panel flex flex-col p-6 ${className}`}>
      <h2 className="flex items-center gap-2 text-xl font-bold" id="streak-title">
        <Icon className={streak ? 'text-ice-gold-600' : 'text-ice-muted'} name="flame" size="1.6rem" />
        {streak ? `${streak} ngày liền` : 'Bắt đầu chuỗi ngày học'}
      </h2>
      <p className="mt-1">
        {today ? 'Hôm nay đã có học, giỏi lắm!' : streak ? 'Học một chút hôm nay để giữ chuỗi nhé.' : 'Mỗi ngày 5 phút thôi, đều là được.'}
      </p>
      <ol className="mt-auto flex justify-between gap-1 pt-5">
        {getWeek(days).map(({ day, done, coat }) => (
          <li className="grid justify-items-center gap-1.5" key={day}>
            <Bubble className={coat ? 'bg-ice-gold-100' : ''} on={done ? 'gold' : undefined} size="2.2rem">{done ? <Icon name="check" size="1rem" strokeWidth={3.4} /> : coat ? <Icon name="shield" size="1.1rem" /> : null}</Bubble>
            <span className="text-xs font-semibold text-ice-muted">{ready ? DAY_LETTERS[(day + 4) % 7] : '\u00a0'}<span className="sr-only">{done ? ' có học' : coat ? ' áo ấm giữ chuỗi' : ' chưa học'}</span></span>
          </li>
        ))}
      </ol>
      <CoatNote days={days} />
    </section>
  )
}

/** Mời khách tạo tài khoản đúng lúc đã có thứ đáng giữ. */
export function KeepProgress({ title = 'Giữ lại thành quả này', children = 'Dữ liệu đang nằm trên máy này. Tạo tài khoản miễn phí để đổi máy hay xóa trình duyệt vẫn còn nguyên.' }) {
  const session = useSession()
  if (session) return null
  return (
    <aside className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-3xl bg-ice-gold-100 p-5 sm:p-6">
      <div className="min-w-56 flex-1">
        <p className="text-lg font-bold text-ice-navy">{title}</p>
        <p className="mt-1 leading-relaxed">{children}</p>
      </div>
      <Button to="/dang-ky" variant="navy">Tạo tài khoản miễn phí</Button>
    </aside>
  )
}

export function ReminderButton({ variant = 'white', size, className }) {
  const url = getReminderUrl({
    title: 'Ôn tiếng Anh 15 phút',
    details: 'Mở ICE English, ôn thẻ tới hạn và làm lại câu sai.',
    until: EXAM.startsAt,
  })
  return <Button className={className} href={url} rel="noreferrer" size={size} target="_blank" variant={variant}><Icon name="calendar" /> Đặt lịch nhắc mỗi tối</Button>
}
