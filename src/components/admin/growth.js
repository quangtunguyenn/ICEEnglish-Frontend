// Phần tính toán của trang quản trị: số liệu, đơn ghi danh, tài khoản, cài đặt. Không đụng tới giao diện.
import { BANKS } from '../../config/banks'
import { COURSE } from '../../config/site'
import { keyToDay, toDay } from '../../study/dates'
import { SITE_URL } from '../../utils/seo'

/* Số liệu */

/** Dưới mức này, thêm bớt vài lượt là tỉ lệ đã nhảy mạnh nên không nói gì chắc được. */
export const MIN_BASE = 30
export const NOT_ENOUGH = 'chưa đủ số để kết luận'

export const formatCount = (value) => Number(value || 0).toLocaleString('vi-VN')

const FUNNEL = [
  { id: 'visit', label: 'Vào web', events: ['visit'] },
  { id: 'started', label: 'Bắt đầu bài', events: ['mini_test_started', 'exam_started'] },
  { id: 'scored', label: 'Có điểm', events: ['mini_test_finished', 'exam_submitted'] },
  { id: 'contact', label: 'Để lại số hoặc giữ chỗ', events: ['lead', 'seat_reserved'] },
  { id: 'enrolled', label: 'Ghi danh', events: ['enroll_created'] },
  { id: 'paid', label: 'Đã đóng tiền', events: ['enroll_paid'] },
]

const sum = (events, names) => names.reduce((total, name) => total + (Number(events?.[name]) || 0), 0)

function formatPercent(ratio) {
  const percent = ratio * 100
  return `${percent.toLocaleString('vi-VN', { maximumFractionDigits: percent > 0 && percent < 10 ? 1 : 0 })}%`
}

/** Phần trăm so với bước liền trước. Đếm lượt chứ không đếm người nên có thể vượt 100%. */
export function describeConversion(count, base) {
  if (base < MIN_BASE) return NOT_ENOUGH
  return count > base ? 'nhiều lượt hơn bước trước' : `${formatPercent(count / base)} của bước trước`
}

/** `tone`: up, down, same hoặc unknown. */
export function describeChange(count, before) {
  if (before < MIN_BASE) return { tone: 'unknown', text: NOT_ENOUGH }
  const change = Math.round(((count - before) / before) * 100)
  if (change === 0) return { tone: 'same', text: 'gần như không đổi' }
  return change > 0
    ? { tone: 'up', text: `tăng ${formatCount(change)}%` }
    : { tone: 'down', text: `giảm ${formatCount(-change)}%` }
}

export function buildFunnel(events, previous) {
  const counts = FUNNEL.map((step) => sum(events, step.events))
  const largest = Math.max(1, ...counts)
  return FUNNEL.map((step, index) => {
    const before = sum(previous, step.events)
    return {
      id: step.id,
      label: step.label,
      count: counts[index],
      before,
      width: (counts[index] / largest) * 100,
      conversion: index ? describeConversion(counts[index], counts[index - 1]) : null,
      change: describeChange(counts[index], before),
    }
  })
}

const CHANNELS = [
  ['tiktok', 'TikTok'],
  ['facebook', 'Facebook'],
  ['zalo', 'Zalo'],
  ['google', 'Google'],
  ['friend', 'Bạn bè, lớp học, phiếu'],
]

/** Kênh nhiều lượt nhất đứng trước. `share` là null khi tổng còn quá ít. */
export function buildChannels(events) {
  const rows = CHANNELS.map(([id, label]) => ({ id, label, count: sum(events, [`from_${id}`]) }))
  const total = rows.reduce((all, row) => all + row.count, 0)
  const largest = Math.max(1, ...rows.map((row) => row.count))
  return {
    total,
    rows: rows
      .sort((a, b) => b.count - a.count)
      .map((row) => ({ ...row, width: (row.count / largest) * 100, share: total >= MIN_BASE ? formatPercent(row.count / total) : null })),
  }
}

const FEATURES = [
  { id: 'reading', label: 'Đọc xong một bài đọc hiểu', events: ['reading_done'] },
  { id: 'traps', label: 'Chơi hết một lượt Soi bẫy', events: ['traps_done'] },
  { id: 'climb', label: 'Xong một màn leo núi từ vựng', events: ['stage_done'] },
  { id: 'review', label: 'Ôn xong một buổi', events: ['review_done'] },
  { id: 'exam', label: 'Nộp một đề', events: ['exam_submitted'] },
  { id: 'mini', label: 'Làm xong Điểm giả sử', events: ['mini_test_finished'] },
  { id: 'ai', label: 'Hỏi trợ lý AI', events: ['chat_asked', 'ai_explained'] },
]

/** Phần nào của web được dùng nhiều nhất. `finished` là tỉ lệ bài đọc hiểu được đọc tới cuối, null khi còn quá ít lượt. */
export function buildUsage(events, previous) {
  const rows = FEATURES.map(({ id, label, events: names }) => {
    const count = sum(events, names)
    return { id, label, count, change: describeChange(count, sum(previous, names)) }
  })
  const largest = Math.max(1, ...rows.map((row) => row.count))
  const started = sum(events, ['reading_started'])
  return {
    total: rows.reduce((all, row) => all + row.count, 0),
    rows: rows.sort((a, b) => b.count - a.count).map((row) => ({ ...row, width: (row.count / largest) * 100 })),
    started,
    finished: started >= MIN_BASE ? formatPercent(Math.min(1, sum(events, ['reading_done']) / started)) : null,
  }
}

export const DAILY_METRICS = [
  { id: 'visits', label: 'Vào web', unit: 'lượt vào web' },
  { id: 'exams', label: 'Nộp đề', unit: 'đề đã nộp' },
  { id: 'signups', label: 'Tạo tài khoản', unit: 'tài khoản mới' },
  { id: 'leads', label: 'Để lại số', unit: 'khách để lại số' },
]

/** Mốc trên cùng của trục, luôn chẵn để vạch giữa cũng là số nguyên. */
export function niceMax(value) {
  for (let scale = 1; ; scale *= 10) {
    for (const step of [2, 4, 6, 8, 10]) if (step * scale >= value) return step * scale
  }
}

export const formatShortDay = (value) => String(value).slice(5, 10).split('-').reverse().join('/')

/** Tọa độ theo phần trăm, gốc ở góc trên bên trái. */
export function buildDailyChart(daily, metric) {
  const values = daily.map((day) => Number(day[metric]) || 0)
  const top = niceMax(Math.max(0, ...values))
  const points = daily.map((day, index) => ({
    day: day.day,
    label: formatShortDay(day.day),
    value: values[index],
    x: daily.length > 1 ? (index / (daily.length - 1)) * 100 : 50,
    y: 100 - (values[index] / top) * 100,
  }))
  const line = points.map((point, index) => `${index ? 'L' : 'M'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join('')
  return {
    points,
    ticks: [top, top / 2, 0],
    line,
    area: points.length ? `${line}L${points.at(-1).x.toFixed(2)} 100L${points[0].x.toFixed(2)} 100Z` : '',
    total: values.reduce((all, value) => all + value, 0),
    peak: points.reduce((best, point) => (point.value > (best?.value ?? 0) ? point : best), null),
  }
}

/* Giờ giấc: máy chủ gửi giờ Việt Nam không kèm múi giờ nên đọc thẳng từ chữ, không qua Date. */

export function formatServerTime(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})/.exec(value || '')
  return match ? `${match[4]} ngày ${match[3]}/${match[2]}/${match[1]}` : ''
}

export function describeSeen(value, now = Date.now()) {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(value || '')
  if (!match) return 'Chưa vào lần nào'
  const days = toDay(now) - keyToDay(match[1])
  if (days <= 0) return `Hôm nay lúc ${match[2]}`
  if (days === 1) return `Hôm qua lúc ${match[2]}`
  return days < 30 ? `${days} ngày trước` : `Ngày ${match[1].split('-').reverse().join('/')}`
}

/* Đơn ghi danh */

export const ORDER_STATUS = {
  CLAIMED: { label: 'Báo đã chuyển, chờ đối chiếu', tone: 'bg-amber-50 text-amber-800 ring-amber-600/25' },
  PENDING: { label: 'Đã giữ chỗ, chưa chuyển tiền', tone: 'bg-sky-50 text-sky-800 ring-sky-600/20' },
  PAID: { label: 'Đã đóng tiền', tone: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
  CANCELLED: { label: 'Đã hủy', tone: 'bg-slate-100 text-slate-600 ring-slate-500/20' },
}

export const ORDER_FILTERS = [
  { id: 'all', label: 'Tất cả', statuses: Object.keys(ORDER_STATUS) },
  { id: 'open', label: 'Đang chờ', statuses: ['CLAIMED', 'PENDING'] },
  { id: 'paid', label: 'Đã đóng tiền', statuses: ['PAID'] },
  { id: 'cancelled', label: 'Đã hủy', statuses: ['CANCELLED'] },
]

export const isOpenOrder = (order) => order.status === 'CLAIMED' || order.status === 'PENDING'

const SOURCES = { tiktok: 'TikTok', facebook: 'Facebook', zalo: 'Zalo', google: 'Google', lop: 'Link của lớp', ban: 'Bạn bè gửi', phieu: 'Phiếu phát tay' }
export const describeSource = (source) => SOURCES[String(source || '').toLowerCase()] ?? source ?? ''

/** Bỏ dấu và khoảng trắng để gõ "nguyen van a" hay "0901 234" đều tìm ra. */
export const searchKey = (text) => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f\s]/g, '').replace(/[đĐ]/g, 'd').toLowerCase()

/** Báo đã chuyển đứng đầu, ai chờ lâu hơn xếp trước; rồi tới đơn giữ chỗ, đã đóng, đã hủy theo thứ tự mới nhất. */
export function arrangeOrders(orders, filterId = 'all', keyword = '') {
  const { statuses } = ORDER_FILTERS.find((filter) => filter.id === filterId) ?? ORDER_FILTERS[0]
  const needle = searchKey(keyword)
  const rank = Object.keys(ORDER_STATUS)
  const time = (order) => String(order.status === 'CLAIMED' ? order.claimedAt : order.createdAt)
  return orders
    .filter((order) => statuses.includes(order.status) &&
      (!needle || [order.code, order.fullName, order.phone].some((text) => searchKey(text).includes(needle))))
    .sort((a, b) => rank.indexOf(a.status) - rank.indexOf(b.status) ||
      (a.status === 'CLAIMED' ? time(a).localeCompare(time(b)) : time(b).localeCompare(time(a))))
}

/* Tài khoản */

export const ROLES = [
  { id: 'MEMBER', label: 'Miễn phí', person: 'tài khoản miễn phí' },
  { id: 'STUDENT', label: 'Học viên', person: 'học viên' },
  { id: 'TEACHER', label: 'Giáo viên', person: 'giáo viên' },
  { id: 'ADMIN', label: 'Quản trị', person: 'quản trị viên' },
]

/** Khớp với những gì máy chủ cho phép ở AccountAdminService. */
export const accountActions = (role) => ({
  link: role !== 'ADMIN',
  changeTo: { MEMBER: 'STUDENT', STUDENT: 'MEMBER' }[role] ?? null,
  remove: role === 'MEMBER',
})

export const cleanPhone = (phone) => String(phone ?? '').replace(/[^\d+]/g, '').replace(/^\+84/, '0')

export const accountLinkUrl = (token) => `${SITE_URL}/kich-hoat#${token}`

/** Tin nhắn soạn sẵn để dán vào Zalo. `paid`: gửi ngay sau khi nhận học phí. */
export function accountLinkMessage({ name, link, role = 'STUDENT', paid = false }) {
  const intro = link.purpose === 'RESET'
    ? 'ICE English gửi bạn đường dẫn đặt lại mật khẩu.'
    : paid
      ? `ICE English đã nhận học phí ${COURSE.name} của bạn. Bạn mở đường dẫn dưới đây để đặt mật khẩu và vào học.`
      : `ICE English đã mở tài khoản${{ STUDENT: ' học viên', TEACHER: ' giáo viên' }[role] ?? ''} cho bạn. Bạn mở đường dẫn dưới đây để đặt mật khẩu.`
  const until = formatServerTime(link.expiresAt)
  return `Chào ${name}, ${intro}\n${accountLinkUrl(link.token)}\nĐường dẫn chỉ dùng được một lần${until ? `, hạn tới ${until}` : ''}. Bạn đừng gửi cho người khác nhé.`
}

/** Lời hỏi lại cho từng việc: gọi đúng tên người và nói rõ chuyện gì sẽ xảy ra. */
export function describeAccountAction(kind, account) {
  const name = account.fullName || account.username
  if (kind === 'link') {
    return account.activated
      ? {
          title: `Cấp đường dẫn đặt lại mật khẩu cho ${name}?`,
          lines: ['Đường dẫn dùng được một lần trong 2 ngày. Đường dẫn đặt lại mật khẩu cấp trước đó hết hiệu lực.', 'Mật khẩu hiện tại vẫn dùng được cho tới khi đặt mật khẩu mới.'],
          confirm: 'Cấp đường dẫn',
        }
      : {
          title: `Cấp đường dẫn kích hoạt cho ${name}?`,
          lines: ['Đường dẫn dùng được một lần trong 30 ngày để tự đặt tên đăng nhập và mật khẩu.'],
          confirm: 'Cấp đường dẫn',
        }
  }
  if (kind === 'remove') {
    return {
      title: `Xóa tài khoản của ${name}?`,
      lines: ['Tài khoản, điểm, lộ trình và từ đã lưu bị xóa vĩnh viễn, không lấy lại được.', 'Đơn ghi danh cũ, nếu có, vẫn còn trong mục Ghi danh.'],
      confirm: 'Xóa vĩnh viễn',
      danger: true,
    }
  }
  return account.role === 'MEMBER'
    ? {
        title: `Chuyển ${name} thành học viên?`,
        lines: ['Tài khoản này mở được toàn bộ đề, từ vựng và bài đọc, có thêm số báo danh và mật khẩu phòng thi thử.', 'Việc này không ghi nhận học phí. Nếu có đơn ghi danh, bạn bấm “Đã nhận tiền” ở mục Ghi danh.'],
        confirm: 'Chuyển thành học viên',
      }
    : {
        title: `Chuyển ${name} về tài khoản miễn phí?`,
        lines: ['Phần dành riêng cho học viên bị đóng lại. Điểm và từ đã lưu vẫn còn.', 'Bạn chuyển lại thành học viên lúc nào cũng được.'],
        confirm: 'Chuyển về miễn phí',
        danger: true,
      }
}

/* Cài đặt website */

const TEXT_FIELDS = ['schedule', 'openingDate', 'trial', 'refund', 'notice', 'zalo', 'address', 'legalName', 'googleClientId', 'notifyEmail']

export function settingsToForm(info) {
  return {
    ...Object.fromEntries(TEXT_FIELDS.map((name) => [name, info?.[name] ?? ''])),
    teacherName: info?.teacher?.name ?? '',
    teacherBio: info?.teacher?.bio ?? '',
    bankBin: info?.bank?.bin ?? '',
    bankNumber: info?.bank?.accountNumber ?? '',
    bankOwner: info?.bank?.accountName ?? '',
  }
}

const filled = (value) => value.trim() || null

/** Ghép phần vừa sửa vào bản mới nhất trên máy chủ, giữ nguyên `campaign` và mọi mục không có trong biểu mẫu. */
export function formToSettings(latest, form) {
  const number = form.bankNumber.replace(/\s/g, '')
  const bankName = BANKS.find((bank) => bank.bin === form.bankBin)?.name ??
    (latest?.bank?.bin === form.bankBin ? latest.bank.name : null)
  return {
    ...latest,
    ...Object.fromEntries(TEXT_FIELDS.map((name) => [name, filled(form[name])])),
    teacher: filled(form.teacherName) ? { name: filled(form.teacherName), bio: filled(form.teacherBio) } : null,
    bank: number ? { bin: form.bankBin, name: bankName, accountNumber: number, accountName: filled(form.bankOwner) } : null,
  }
}

/** Những chỗ điền dở mà máy chủ sẽ lặng lẽ bỏ qua hoặc từ chối. Trả về chuỗi rỗng khi lưu được. */
export function findSettingsProblem(form) {
  if (form.teacherBio.trim() && !form.teacherName.trim()) return 'Bạn điền tên giảng viên thì phần giới thiệu mới lưu được.'
  const bank = [form.bankBin, form.bankNumber.trim(), form.bankOwner.trim()]
  if (bank.some(Boolean) && !bank.every(Boolean)) return 'Tài khoản nhận học phí cần đủ ngân hàng, số tài khoản và tên chủ tài khoản, hoặc để trống cả ba.'
  if (form.bankNumber.trim() && !isBankAccount(form.bankNumber)) return 'Số tài khoản chỉ gồm chữ không dấu và số, từ 4 đến 19 ký tự.'
  return ''
}

export const isBankAccount = (value) => /^[0-9A-Za-z]{4,19}$/.test(value.replace(/\s/g, ''))

export const MAX_PHOTO_BYTES = 300000

/** Thu cho vừa khung vuông cạnh `max`, giữ tỉ lệ, không phóng to ảnh nhỏ. */
export function fitSize(width, height, max) {
  const ratio = Math.min(1, max / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) }
}

