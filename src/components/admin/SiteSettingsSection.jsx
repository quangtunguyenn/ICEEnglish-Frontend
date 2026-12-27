import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { BANKS } from '../../config/banks'
import { COURSE, formatPrice } from '../../config/site'
import { getAdminError, getSiteSettings, getTeacherPhotoUrl, saveSiteSettings, saveTeacherPhoto } from '../../services/adminSite'
import { loadSite } from '../../services/site'
import { buildVietQr } from '../../utils/vietqr'
import { Icon } from '../Icon'
import { Button, SkeletonRows } from '../ui'
import { findSettingsProblem, fitSize, formatServerTime, formToSettings, isBankAccount, MAX_PHOTO_BYTES, settingsToForm } from './growth'

const inputClass =
  'h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-ice-navy focus:ring-4 focus:ring-ice-navy/10 sm:text-sm'
const cardClass = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(16,43,92,0.04)] sm:p-6'

const SERVICES = [
  { id: 'email', label: 'Gửi thư điện tử', gives: 'Bật lên thì website tự gửi đường dẫn kích hoạt, hướng dẫn chuyển khoản, thư đặt lại mật khẩu và báo cho ICE khi có khách mới.' },
  { id: 'telegram', label: 'Báo qua Telegram', gives: 'Bật lên thì điện thoại của ICE nhận tin ngay khi có người để lại số, giữ chỗ hoặc báo đã chuyển khoản.' },
  { id: 'autoPayment', label: 'Tự xác nhận học phí', gives: 'Bật lên thì tiền vào đúng mã đơn là tài khoản học viên tự mở, không cần bấm “Đã nhận tiền”.' },
]

/** Vẽ lại ảnh ở cỡ nhỏ dần cho tới khi đủ nhẹ. Chỉ nhận tệp trình duyệt giải mã được thành ảnh thật. */
async function shrinkPhoto(file) {
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('Không mở được tệp này như một tấm ảnh. Bạn chọn ảnh JPG hoặc PNG nhé.')
  }
  try {
    for (const [side, quality] of [[960, 0.86], [960, 0.72], [720, 0.72], [540, 0.6], [400, 0.5]]) {
      const canvas = document.createElement('canvas')
      Object.assign(canvas, fitSize(bitmap.width, bitmap.height, side))
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/webp', quality) })
      // Safari không ghi được WebP và lặng lẽ trả về PNG.
      if (blob?.type !== 'image/webp') {
        if (file.type === 'image/webp' && file.size <= MAX_PHOTO_BYTES) return await readDataUrl(file)
        throw new Error('Trình duyệt này không thu nhỏ ảnh được. Bạn thêm ảnh bằng Chrome trên máy tính hoặc điện thoại Android nhé.')
      }
      if (blob.size <= MAX_PHOTO_BYTES) return await readDataUrl(blob)
    }
  } finally {
    bitmap.close()
  }
  throw new Error('Ảnh vẫn quá nặng sau khi thu nhỏ. Bạn chọn ảnh khác nhé.')
}

function readDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Không đọc được ảnh. Bạn chọn lại nhé.'))
    reader.readAsDataURL(blob)
  })
}

function Field({ label, hint, long = false, onChange, ...props }) {
  const id = useId()
  const Control = long ? 'textarea' : 'input'
  return (
    <div>
      <label className="text-sm font-semibold text-slate-700" htmlFor={id}>{label}</label>
      <Control
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={`${inputClass} mt-1.5 ${long ? 'h-auto py-2.5 leading-6' : ''}`}
        id={id}
        onChange={(event) => onChange(event.target.value)}
        rows={long ? 5 : undefined}
        {...props}
      />
      {hint && <p className="mt-1.5 text-sm leading-5 text-slate-500" id={`${id}-hint`}>{hint}</p>}
    </div>
  )
}

function Group({ title, empty, children }) {
  return (
    <section className={cardClass}>
      <h2 className="text-lg font-extrabold">{title}</h2>
      <p className="mt-1 text-sm leading-6 text-slate-500">{empty}</p>
      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">{children}</div>
    </section>
  )
}

function PhotoPicker({ src, disabled, onPick }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inputId = useId()

  async function choose(event) {
    const [file] = event.target.files
    event.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      onPick(await shrinkPhoto(file))
    } catch (failure) {
      setError(getAdminError(failure, 'Chưa dùng được ảnh này. Bạn chọn ảnh khác nhé.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sm:col-span-2">
      <p className="text-sm font-semibold text-slate-700">Ảnh giảng viên</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-4">
        {src
          ? <img alt="Ảnh giảng viên đang chọn" className="size-28 rounded-2xl object-cover ring-1 ring-slate-200" src={src} />
          : <span className="grid size-28 place-items-center rounded-2xl bg-slate-100 text-slate-400"><Icon name="user" size="2.5rem" /></span>}
        <div className="flex flex-wrap gap-2.5">
          <label className="btn btn-white btn-sm min-h-11 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ice-blue" htmlFor={inputId}>
            {busy ? 'Đang thu nhỏ...' : src ? 'Đổi ảnh' : 'Chọn ảnh'}
            <input accept="image/*" className="sr-only" disabled={busy || disabled} id={inputId} onChange={choose} type="file" />
          </label>
          {src && <Button className="min-h-11" disabled={busy || disabled} onClick={() => { setError(''); onPick('') }} size="sm" variant="white">Gỡ ảnh</Button>}
        </div>
      </div>
      <p className="mt-1.5 text-sm text-slate-500">Ảnh được thu nhỏ ngay trên máy bạn. Chỉ dùng ảnh khi giảng viên đã đồng ý.</p>
      {error && <p className="mt-2 text-sm font-semibold text-ice-wrong" role="alert">{error}</p>}
    </div>
  )
}

export function QrPreview({ bin, accountNumber }) {
  const ready = Boolean(bin) && isBankAccount(accountNumber)
  const text = ready
    ? buildVietQr({ bin, accountNumber: accountNumber.replace(/\s/g, ''), amount: COURSE.price, content: 'XEM THU' })
    : ''
  const [qr, setQr] = useState(null)

  useEffect(() => {
    if (!text) return undefined
    let active = true
    import('uqr')
      .then(({ encode }) => { if (active) setQr({ text, ...encode(text, { ecc: 'M', border: 4 }) }) })
      .catch(() => { if (active) setQr({ text, failed: true }) })
    return () => { active = false }
  }, [text])

  const current = qr?.text === text ? qr : null
  const path = useMemo(() => current?.data?.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))).join(''), [current])
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 p-4 sm:col-span-2">
      {path
        ? <svg aria-label="Mã VietQR xem trước" className="size-44 rounded-lg bg-white" role="img" shapeRendering="crispEdges" viewBox={`0 0 ${current.size} ${current.size}`}><path d={path} /></svg>
        : <span className="grid size-44 place-items-center rounded-lg bg-white p-3 text-center text-sm text-slate-500">{current?.failed ? 'Chưa vẽ được mã. Bạn kiểm tra mạng nhé.' : ready ? 'Đang vẽ mã...' : 'Mã QR hiện ở đây khi đủ ngân hàng và số tài khoản.'}</span>}
      <p className="min-w-0 flex-1 basis-52 text-sm leading-6 text-slate-600">
        Mở app ngân hàng quét thử, xem tên chủ tài khoản và số tiền {formatPrice(COURSE.price)} hiện ra có đúng không rồi thoát, không cần chuyển. Mã thật có nội dung là mã đơn của từng người.
      </p>
    </div>
  )
}

export function ServiceStates({ services }) {
  return (
    <section className={cardClass}>
      <h2 className="text-lg font-extrabold">Dịch vụ kèm theo</h2>
      <p className="mt-1 text-sm leading-6 text-slate-500">Các dịch vụ này bật ở máy chủ, không bật được từ trang này.</p>
      <ul className="mt-4 grid gap-4">
        {SERVICES.map(({ id, label, gives }) => (
          <li key={id}>
            <p className="flex flex-wrap items-center gap-2 font-bold text-slate-900">
              {label}
              <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${services?.[id] ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{services?.[id] ? 'Đang chạy' : 'Chưa bật'}</span>
            </p>
            <p className="mt-0.5 text-sm leading-6 text-slate-600">{gives}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function SiteSettingsForm({ view, onSaved, onDirtyChange }) {
  const [saved, setSaved] = useState(() => settingsToForm(view.info))
  const [form, setForm] = useState(saved)
  // null: giữ ảnh đang có; chuỗi rỗng: gỡ ảnh; còn lại là ảnh mới dạng data URL.
  const [photo, setPhoto] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const saving = useRef(false)
  const dirty = photo !== null || Object.keys(form).some((name) => form[name] !== saved[name])

  useEffect(() => {
    onDirtyChange?.(dirty)
    if (!dirty) return undefined
    const warn = (event) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => {
      window.removeEventListener('beforeunload', warn)
      onDirtyChange?.(false)
    }
  }, [dirty, onDirtyChange])

  const bind = (name) => ({
    disabled: busy,
    value: form[name],
    onChange: (value) => { setForm((current) => ({ ...current, [name]: value })); setNotice('') },
  })

  async function submit(event) {
    event.preventDefault()
    if (saving.current) return
    const problem = findSettingsProblem(form)
    setError(problem)
    setNotice('')
    if (problem) return
    saving.current = true
    setBusy(true)
    let infoSaved = false
    try {
      // Lấy lại bản mới nhất để không ghi đè phần chiến dịch vừa được sửa ở nơi khác.
      const latest = await getSiteSettings()
      await saveSiteSettings(formToSettings(latest.info, form))
      infoSaved = true
      setSaved(form)
      if (photo !== null) await saveTeacherPhoto(photo)
      const next = await getSiteSettings().catch(() => null)
      if (next) {
        const clean = settingsToForm(next.info)
        setSaved(clean)
        setForm(clean)
        onSaved?.(next)
      }
      // Không đọc lại được thì giữ ảnh vừa chọn trên màn hình; bấm Lưu lần nữa cũng chỉ gửi lại đúng ảnh đó.
      if (next || photo === null) setPhoto(null)
      setNotice('Đã lưu. Website đổi theo sau ít phút.')
      loadSite({ fresh: true })
    } catch (requestError) {
      const reason = getAdminError(requestError, 'Chưa lưu được. Bạn thử lại nhé.')
      setError(infoSaved ? `Phần chữ đã lưu, ảnh thì chưa. ${reason}` : reason)
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  const banks = BANKS.some((bank) => bank.bin === form.bankBin) || !form.bankBin
    ? BANKS
    : [{ bin: form.bankBin, name: view.info.bank?.name ?? form.bankBin }, ...BANKS]
  const bankSelect = bind('bankBin')

  return (
    <form className="grid grid-cols-1 gap-6" noValidate onSubmit={submit}>
      <Group empty="Mục nào để trống thì các trang này không hiện mục đó. Chưa có tên giảng viên thì cả phần giới thiệu giảng viên được ẩn." title="Trang lớp học, ghi danh và phụ huynh">
        <Field label="Tên giảng viên" maxLength={100} {...bind('teacherName')} />
        <Field hint="Ví dụ: Tối thứ hai, tư, sáu từ 19:30" label="Lịch học" maxLength={200} {...bind('schedule')} />
        <div className="sm:col-span-2"><Field hint="Tối đa 600 ký tự. Chỉ ghi điều có thật và kiểm chứng được." label="Giới thiệu giảng viên" long maxLength={600} {...bind('teacherBio')} /></div>
        <PhotoPicker disabled={busy} onPick={(next) => { setPhoto(next === '' && !view.teacherPhotoVersion ? null : next); setNotice('') }} src={photo ?? getTeacherPhotoUrl(view.teacherPhotoVersion)} />
        <Field label="Khai giảng" maxLength={100} {...bind('openingDate')} />
        <Field label="Học thử" maxLength={200} {...bind('trial')} />
      </Group>

      <Group empty="Để trống thì website không có dòng thông báo nào." title="Thông báo trên website">
        <div className="sm:col-span-2"><Field hint="Một câu ngắn, tối đa 160 ký tự. Hết việc thì xóa đi." label="Thông báo" maxLength={160} {...bind('notice')} /></div>
      </Group>

      <Group empty="Để trống thì nút Zalo, địa chỉ hoặc tên đơn vị tương ứng không hiện. Số điện thoại vẫn hiện như cũ." title="Liên hệ và cuối trang">
        <Field hint="Điền số điện thoại hoặc đường dẫn https://zalo.me/..." label="Zalo" maxLength={200} {...bind('zalo')} />
        <Field label="Tên đơn vị (theo giấy phép)" maxLength={200} {...bind('legalName')} />
        <div className="sm:col-span-2"><Field label="Địa chỉ" maxLength={250} {...bind('address')} /></div>
      </Group>

      <Group empty="Để trống thì người ghi danh không thấy số tài khoản và mã QR, chỉ được báo là ICE sẽ gọi hướng dẫn đóng học phí." title="Trang ghi danh: tài khoản nhận học phí">
        <label className="text-sm font-semibold text-slate-700">Ngân hàng
          <select className={`${inputClass} mt-1.5`} disabled={bankSelect.disabled} onChange={(event) => bankSelect.onChange(event.target.value)} value={bankSelect.value}>
            <option value="">Chưa chọn</option>
            {banks.map((bank) => <option key={bank.bin} value={bank.bin}>{bank.name}</option>)}
          </select>
        </label>
        <Field autoComplete="off" label="Số tài khoản" maxLength={30} {...bind('bankNumber')} />
        <div className="sm:col-span-2"><Field autoComplete="off" hint="Ghi đúng như tên hiện trong app ngân hàng để người chuyển đối chiếu." label="Tên chủ tài khoản" maxLength={80} {...bind('bankOwner')} /></div>
        <QrPreview accountNumber={form.bankNumber} bin={form.bankBin} />
      </Group>

      <Group empty="Để trống thì nút đăng nhập bằng Google không hiện, học sinh vẫn dùng email như thường." title="Trang đăng nhập và đăng ký">
        <div className="sm:col-span-2"><Field autoCapitalize="none" autoComplete="off" hint="Mã kết thúc bằng .apps.googleusercontent.com, lấy trong Google Cloud." label="Google Client ID" maxLength={200} spellCheck={false} {...bind('googleClientId')} /></div>
      </Group>

      <Group empty="Học sinh không thấy mục này. Để trống thì ICE không nhận thư báo khi có khách mới, đơn mới." title="Chỉ ICE dùng">
        <div className="sm:col-span-2">
          <Field autoCapitalize="none" hint={view.services?.email ? undefined : 'Dịch vụ gửi thư chưa bật nên tạm thời chưa có thư báo.'} inputMode="email" label="Email nhận thông báo" maxLength={100} type="email" {...bind('notifyEmail')} />
        </div>
      </Group>

      <ServiceStates services={view.services} />

      <div className={`${cardClass} sticky bottom-3 z-10 flex flex-wrap items-center gap-x-4 gap-y-2 !p-4 shadow-lg`}>
        <Button className="min-h-11" disabled={busy || !dirty} size="sm" type="submit">{busy ? 'Đang lưu...' : 'Lưu cài đặt'}</Button>
        <div className="min-w-0 flex-1 basis-48 text-sm font-semibold">
          {error && <p className="text-ice-wrong" role="alert">{error}</p>}
          <p aria-live="polite" className={dirty ? 'text-amber-800' : 'text-emerald-700'}>{dirty ? !error && 'Có thay đổi chưa lưu.' : notice}</p>
        </div>
      </div>
    </form>
  )
}

/** Cài đặt website. `onDirtyChange(true)` để khung quản trị hỏi lại trước khi rời mục đang sửa dở. */
export function SiteSettingsSection({ onDirtyChange }) {
  const [view, setView] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    getSiteSettings()
      .then((next) => { if (active) { setView(next); setError('') } })
      .catch((requestError) => { if (active) setError(getAdminError(requestError, 'Chưa tải được cài đặt.')) })
    return () => { active = false }
  }, [attempt])

  return (
    <section>
      <header className="mb-6">
        <h1 className="display-3">Cài đặt website</h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
          Các mục xếp theo chỗ học sinh nhìn thấy. Mục chưa điền thì tự ẩn trên website.
          {view?.updatedAt && ` Lưu lần cuối lúc ${formatServerTime(view.updatedAt)}.`}
        </p>
      </header>
      {error && (
        <p className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ice-wrong-soft px-4 py-3 font-medium text-ice-wrong" role="alert">
          {error} <button className="min-h-11 font-bold underline" onClick={() => setAttempt((value) => value + 1)} type="button">Tải lại</button>
        </p>
      )}
      {!view && !error && <SkeletonRows className="h-56" rows={3} />}
      {view && <SiteSettingsForm onDirtyChange={onDirtyChange} onSaved={setView} view={view} />}
    </section>
  )
}
