import { useEffect, useId, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  archiveExam,
  createStudent,
  deleteDraftExams,
  getAdminExams,
  getApiErrorMessage,
  getAuthProfile,
  getConsultationRequests,
  getExamAnswersRevealed,
  getExamPreview,
  importExam,
  logout,
  publishExam,
  setExamGuestAccess,
  toggleExamAnswersRevealed,
  uploadLearningBundle,
} from '../services/api'
import { Logo } from '../components/Brand'
import { ReadingAdminSection } from '../components/ReadingAdminSection'
import { VideoGuestAccessSection } from '../components/VideoGuestAccessSection'
import { ConsultationAdminSection } from '../components/ConsultationAdminSection'
import { StarterContentCard } from '../components/StarterContentCard'
import { CampaignAdminSection } from '../components/admin/CampaignAdminSection'
import { EnrollmentAdminSection } from '../components/admin/EnrollmentAdminSection'
import { GrowthOverview } from '../components/admin/GrowthOverview'
import { MemberAdminSection } from '../components/admin/MemberAdminSection'
import { ImageLibrarySection } from '../components/admin/ImageLibrarySection'
import { SiteSettingsSection } from '../components/admin/SiteSettingsSection'
import { StudentAdminList } from '../components/StudentAdminList'
import { formatInlineText, questionToHtml, textToHtml } from '../utils/textFormatting'
import { getUserRoles } from '../utils/authRoles'
import { getPartLabel } from '../utils/examList'

/* ────────────────────────────────────────────────────────────────────────────
 * Constants & helpers
 * ────────────────────────────────────────────────────────────────────────── */

const EXAM_MODES = ['GENERAL_EXAM', 'MOCK', 'HOMEWORK']
const TYPE_LABELS = { GENERAL_EXAM: 'Đề luyện', MOCK: 'Đề thi thử', HOMEWORK: 'Bài tập về nhà' }
const STATUS_LABELS = { DRAFT: 'Bản nháp', PUBLISHED: 'Đang mở', ARCHIVED: 'Đã gỡ' }
const FILE_ACCEPT = 'application/json,.json,text/plain,.txt'

const navigation = [
  { id: 'overview', label: 'Tổng quan', icon: 'dashboard' },
  { id: 'growth', label: 'Số liệu', icon: 'chart', adminOnly: true, description: 'Khách rơi ở bước nào, tới từ đâu.' },
  { id: 'campaign', label: 'Chiến dịch', icon: 'send', adminOnly: true, description: 'Đăng đề cho từng tập, đặt giờ khóa sổ, xem trường đông nhất.' },
  { id: 'enrollments', label: 'Ghi danh', icon: 'wallet', adminOnly: true, description: 'Đối chiếu học phí và mở tài khoản học viên.' },
  { id: 'consultations', label: 'Khách tư vấn', icon: 'message', description: 'Gọi lại những bạn vừa để lại số.' },
  { id: 'students', label: 'Học viên', icon: 'users', adminOnly: true, description: 'Tạo tài khoản, khóa hoặc mở lại tài khoản.' },
  { id: 'members', label: 'Tài khoản', icon: 'users', adminOnly: true, description: 'Xem kết quả tự học, mời người mới, cấp lại đường dẫn.' },
  { id: 'exams', label: 'Đề thi', icon: 'fileText', description: 'Tải đề lên, xem trước, đăng, mở miễn phí cho khách.' },
  { id: 'bundle', label: 'Thêm bài học', icon: 'upload', description: 'Từ vựng, bài tập về nhà, tài liệu của một buổi học.' },
  { id: 'videos', label: 'Danh sách bài học', icon: 'layers', adminOnly: true, description: 'Xếp thứ tự, mở miễn phí hoặc xóa bài học.' },
  { id: 'reading', label: 'Bài đọc hiểu', icon: 'book', adminOnly: true, description: 'Tải bài đọc lên, xem trước và đăng.' },
  { id: 'images', label: 'Kho ảnh', icon: 'image', adminOnly: true, description: 'Ảnh cho đề thi, bài tập và chiến dịch.' },
  { id: 'settings', label: 'Cài đặt website', icon: 'settings', adminOnly: true, description: 'Giảng viên, lịch học, liên hệ, tài khoản nhận học phí.' },
]

const examWorkflow = [
  { title: 'Tải lên', text: 'Đề mới là bản nháp, học sinh chưa thấy.' },
  { title: 'Xem trước', text: 'Rà lại câu hỏi, đáp án và lời giải.' },
  { title: 'Đăng', text: 'Học sinh làm được ngay. Muốn khách làm thử thì bật thêm “Mở miễn phí”.' },
]

const emptyStudent = {
  username: '', password: '', fullName: '', studentIrn: '', passwordMock: '', dob: '', gender: '',
}

const inputClass =
  'h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-ice-navy focus:ring-4 focus:ring-ice-navy/10'

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice-navy'

function readStoredProfile() {
  try {
    return JSON.parse(localStorage.getItem('currentUser') || 'null')
  } catch {
    return null
  }
}

function getExamId(exam) {
  return exam?.id || exam?.examId || exam?.exam_id || ''
}

function getExamTitle(exam) {
  return exam?.title || exam?.examTitle || 'Đề chưa có tiêu đề'
}

function getGuestAccess(exam, overrides, id) {
  if (id in overrides) return overrides[id]
  return Boolean(exam?.guestAccessible ?? exam?.guest_accessible ?? exam?.accessible)
}

async function fetchAllExams({ strict = false } = {}) {
  const groups = await Promise.all(EXAM_MODES.map((mode) => strict ? getAdminExams(mode) : getAdminExams(mode).catch(() => [])))
  const uniqueExams = new Map()
  groups.flat().forEach((exam) => {
    const id = getExamId(exam)
    if (id) uniqueExams.set(id, exam)
  })
  return [...uniqueExams.values()]
}

function getInitials(name) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return 'S'
  return words.slice(-2).map((word) => word[0]).join('').toUpperCase()
}

function formatBytes(bytes) {
  if (!bytes) return '0 KB'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/* ────────────────────────────────────────────────────────────────────────────
 * Primitives: icons, buttons, badges, fields
 * ────────────────────────────────────────────────────────────────────────── */

const iconPaths = {
  dashboard: <><rect height="9" rx="1.5" width="7" x="3" y="3" /><rect height="5" rx="1.5" width="7" x="14" y="3" /><rect height="9" rx="1.5" width="7" x="14" y="12" /><rect height="5" rx="1.5" width="7" x="3" y="16" /></>,
  layers: <><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" /><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" /><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" /></>,
  fileText: <><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" /></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>,
  book: <><path d="M12 7v14" /><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" /></>,
  message: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></>,
  chart: <path d="M5 19.5V12M12 19.5V5M19 19.5V9" />,
  wallet: <path d="M4.5 8.5h15v10h-15zM4.5 8.5l11-4v4M15.5 13.5H17" />,
  image: <><rect height="16" rx="2" width="18" x="3" y="4" /><circle cx="9" cy="10" r="1.8" /><path d="m4 18 5-4.500 3.500 3 3.500-4 4.500 5" /></>,
  settings: <path d="M4 7h8.5M17.5 7H20M4 17h2.5M11.5 17H20M15 9.5a2.5 2.5 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 19.5a2.5 2.5 0 1 0 0-5 2.500 2.500 0 0 0 0 5z" />,
  upload: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5" /><path d="M12 3v12" /></>,
  search: <><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>,
  x: <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>,
  menu: <><path d="M4 12h16" /><path d="M4 6h16" /><path d="M4 18h16" /></>,
  chevron: <path d="m9 18 6-6-6-6" />,
  check: <path d="M20 6 9 17l-5-5" />,
  checkCircle: <><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></>,
  alert: <><circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" /></>,
  eye: <><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" /><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" /><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" /><path d="m2 2 20 20" /></>,
  copy: <><rect height="14" rx="2" width="14" x="8" y="8" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></>,
  archive: <><rect height="5" rx="1" width="20" x="2" y="3" /><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" /><path d="M10 12h4" /></>,
  external: <><path d="M7 7h10v10" /><path d="M7 17 17 7" /></>,
  send: <><path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" /><path d="m21.854 2.147-10.94 10.939" /></>,
}

function Icon({ name, className = 'h-5 w-5' }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" viewBox="0 0 24 24">
      {iconPaths[name]}
    </svg>
  )
}

function Spinner() {
  return (
    <svg aria-hidden="true" className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeLinecap="round" strokeWidth="3" />
    </svg>
  )
}

const buttonStyles = {
  primary: 'bg-ice-navy text-white shadow-sm hover:bg-ice-ink',
  secondary: 'border border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50',
  success: 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700',
  danger: 'border border-red-200 bg-white text-red-700 hover:bg-red-50',
  dangerSolid: 'bg-red-600 text-white shadow-sm hover:bg-red-700',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
}

function Button({ children, className = '', icon, loading = false, type = 'button', variant = 'primary', ...props }) {
  return (
    <button
      className={`inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${focusRing} ${buttonStyles[variant]} ${className}`}
      type={type}
      {...props}
    >
      {loading ? <Spinner /> : icon && <Icon className="h-4 w-4" name={icon} />}
      {children}
    </button>
  )
}

function Badge({ children, className = '', tone = 'bg-slate-100 text-slate-700 ring-slate-500/15' }) {
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${tone} ${className}`}>
      {children}
    </span>
  )
}

const statusTone = {
  PUBLISHED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  DRAFT: 'bg-amber-50 text-amber-800 ring-amber-600/25',
  ARCHIVED: 'bg-slate-100 text-slate-600 ring-slate-500/20',
}

function Card({ children, className = '' }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,43,92,0.04)] ${className}`}>
      {children}
    </div>
  )
}

function PageHeader({ badge, description, title }) {
  return (
    <header className="mb-7">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="display-3">{title}</h1>
        {badge && <Badge tone="bg-amber-50 text-amber-800 ring-amber-600/25">{badge}</Badge>}
      </div>
      {description && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>}
    </header>
  )
}

function FormField({ autoComplete, hint, label, maxLength, name, onChange, required, type = 'text', value }) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'

  return (
    <div>
      <label className="text-sm font-semibold text-slate-700" htmlFor={id}>
        {label}
        {required && <span aria-hidden="true" className="ml-0.5 text-red-500">*</span>}
      </label>
      <div className="relative mt-1.5">
        <input
          autoComplete={autoComplete}
          className={`${inputClass} ${isPassword ? 'pr-11' : ''}`}
          id={id}
          maxLength={maxLength}
          name={name}
          onChange={onChange}
          required={required}
          type={isPassword && visible ? 'text' : type}
          value={value}
        />
        {isPassword && (
          <button
            aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            className={`absolute right-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 ${focusRing}`}
            onClick={() => setVisible((current) => !current)}
            type="button"
          >
            <Icon className="h-4 w-4" name={visible ? 'eyeOff' : 'eye'} />
          </button>
        )}
      </div>
      {hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

function FileDropzone({ disabled, file, id, onChange }) {
  const [dragging, setDragging] = useState(false)

  function pick(files) {
    const picked = files?.[0]
    if (picked) onChange(picked)
  }

  return (
    <div>
      <label
        className={`flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition focus-within:ring-4 focus-within:ring-ice-navy/15 ${
          dragging
            ? 'border-dashed border-ice-navy bg-ice-navy/[0.04]'
            : file
              ? 'border-emerald-300 bg-emerald-50/60'
              : 'border-dashed border-slate-300 bg-slate-50/70 hover:border-slate-400 hover:bg-slate-50'
        } ${disabled ? 'pointer-events-none opacity-60' : ''}`}
        htmlFor={id}
        onDragLeave={() => setDragging(false)}
        onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          if (!disabled) pick(event.dataTransfer.files)
        }}
      >
        <input
          accept={FILE_ACCEPT}
          className="sr-only"
          disabled={disabled}
          id={id}
          onChange={(event) => {
            pick(event.target.files)
            event.target.value = ''
          }}
          type="file"
        />
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${file ? 'bg-emerald-100 text-emerald-700' : 'bg-white text-ice-navy shadow-sm ring-1 ring-slate-200'}`}>
          <Icon name={file ? 'fileText' : 'upload'} />
        </span>
        <span className="min-w-0 flex-1">
          {file ? (
            <>
              <span className="block truncate text-sm font-semibold text-slate-900">{file.name}</span>
              <span className="block text-xs text-slate-500">{formatBytes(file.size)} · Nhấn để chọn tệp khác</span>
            </>
          ) : (
            <>
              <span className="block text-lg font-semibold text-slate-800">Kéo thả file JSON vào đây</span>
              <span className="block text-sm text-slate-500">hoặc nhấn để chọn từ máy (.json, .txt)</span>
            </>
          )}
        </span>
      </label>
      {file && !disabled && (
        <button
          className={`mt-2 inline-flex items-center gap-1.5 rounded-md text-xs font-semibold text-slate-500 hover:text-red-600 ${focusRing}`}
          onClick={() => onChange(null)}
          type="button"
        >
          <Icon className="h-3.5 w-3.5" name="x" /> Bỏ chọn tệp
        </button>
      )}
    </div>
  )
}

/* ────────────────────────────────────────────────────────────────────────────
 * Feedback: toasts & confirm dialog
 * ────────────────────────────────────────────────────────────────────────── */

function Toast({ children, onDismiss, tone }) {
  const isError = tone === 'error'
  return (
    <div
      className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-white p-3.5 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.35)] ${isError ? 'border-red-200' : 'border-emerald-200'}`}
      role={isError ? 'alert' : 'status'}
    >
      <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${isError ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-700'}`}>
        <Icon className="h-4 w-4" name={isError ? 'alert' : 'check'} />
      </span>
      <p className="min-w-0 flex-1 text-sm font-medium leading-6 text-slate-800">{children}</p>
      <button
        aria-label="Đóng thông báo"
        className={`grid h-7 w-7 shrink-0 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 ${focusRing}`}
        onClick={onDismiss}
        type="button"
      >
        <Icon className="h-4 w-4" name="x" />
      </button>
    </div>
  )
}

function Toasts({ error, notice, onDismissError, onDismissNotice }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-20 sm:items-end sm:px-0">
      {error && <Toast onDismiss={onDismissError} tone="error">{error}</Toast>}
      {notice && <Toast onDismiss={onDismissNotice} tone="success">{notice}</Toast>}
    </div>
  )
}

function ConfirmDialog({ busy, confirmLabel, description, error, examId, examTitle, onCancel, onConfirm, open, title, tone }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const isDanger = tone === 'danger'

  return (
    <dialog
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/50 backdrop:backdrop-blur-[2px]"
      onCancel={(event) => { event.preventDefault(); if (!busy) onCancel() }}
      onClick={(event) => { if (!busy && event.target === ref.current) onCancel() }}
      ref={ref}
    >
      <div className="p-6">
        <span className={`grid h-11 w-11 place-items-center rounded-xl ${isDanger ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'}`}>
          <Icon name={isDanger ? 'archive' : 'send'} />
        </span>
        <h2 className="mt-4 text-lg font-extrabold text-slate-900">{title}</h2>
        <p className="mt-1.5 text-sm leading-6 text-slate-600">{description}</p>
        {examTitle && <div className="mt-4 rounded-xl bg-slate-50 px-3.5 py-3 ring-1 ring-inset ring-slate-200">
          <p className="line-clamp-2 text-sm font-semibold text-slate-800">{examTitle}</p>
          <p className="mt-0.5 break-all font-mono text-[11px] text-slate-500">{examId}</p>
        </div>}
        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      </div>
      <div className="flex justify-end gap-2 rounded-b-2xl border-t border-slate-100 bg-slate-50/60 px-6 py-4">
        <Button disabled={busy} onClick={onCancel} variant="secondary">Huỷ</Button>
        <Button disabled={busy} onClick={onConfirm} variant={isDanger ? 'dangerSolid' : 'success'}>{confirmLabel}</Button>
      </div>
    </dialog>
  )
}

/* ────────────────────────────────────────────────────────────────────────────
 * Page shell
 * ────────────────────────────────────────────────────────────────────────── */

export function AdminPage() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState(readStoredProfile)
  const [access, setAccess] = useState(() =>
    localStorage.getItem('accessToken') ? 'checking' : 'unauthorized',
  )
  const [section, setSection] = useState('overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyKey, setBusyKey] = useState('')
  const [bundleFile, setBundleFile] = useState(null)
  const [examFile, setExamFile] = useState(null)
  const [examType, setExamType] = useState('GENERAL_EXAM')
  const [student, setStudent] = useState(emptyStudent)
  const [exams, setExams] = useState([])
  const [examsLoading, setExamsLoading] = useState(true)
  const [examId, setExamId] = useState('')
  const [preview, setPreview] = useState(null)
  const [answersRevealed, setAnswersRevealed] = useState(null)
  const [guestOverrides, setGuestOverrides] = useState({})
  const [confirmAction, setConfirmAction] = useState(null)
  const [pendingLeads, setPendingLeads] = useState(null)
  const [pendingOrders, setPendingOrders] = useState(0)
  const [sectionDirty, setSectionDirty] = useState(false)
  const deletingDrafts = useRef(false)
  const busy = busyKey !== ''

  useEffect(() => {
    let active = true
    const token = localStorage.getItem('accessToken')
    if (!token) return () => { active = false }

    getAuthProfile()
      .then((currentProfile) => {
        if (!active) return
        setProfile(currentProfile)
        const roles = getUserRoles(currentProfile)
        setAccess(roles.includes('ADMIN') || roles.includes('TEACHER') ? 'authorized' : 'unauthorized')
      })
      .catch(() => {
        if (active) setAccess('unauthorized')
      })

    return () => { active = false }
  }, [])

  useEffect(() => {
    if (access !== 'authorized') return
    let active = true
    fetchAllExams()
      .then((list) => { if (active) setExams(list) })
      .finally(() => { if (active) setExamsLoading(false) })
    getConsultationRequests({ status: 'NOT_DONE' })
      .then((rows) => { if (active) setPendingLeads(rows.length) })
      .catch(() => { /* Chỉ là con số nhắc việc; mục Khách tư vấn sẽ báo lỗi đầy đủ. */ })
    return () => { active = false }
  }, [access])

  useEffect(() => {
    if (!examId || access !== 'authorized') return
    let active = true
    getExamAnswersRevealed(examId)
      .then((revealed) => {
        if (active) setAnswersRevealed({ examId, revealed })
      })
      .catch(() => {
        if (active) setAnswersRevealed({ examId, revealed: 'error' })
      })
    return () => { active = false }
  }, [access, examId])

  useEffect(() => {
    if (!notice) return undefined
    const timer = setTimeout(() => setNotice(''), 4500)
    return () => clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    if (!menuOpen) return undefined
    function onKeyDown(event) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  // null = đang tải · true/false = đã có · 'error' = không xác định được
  const currentAnswerStatus = answersRevealed?.examId === examId ? answersRevealed.revealed : null
  const selectedExam = exams.find((exam) => getExamId(exam) === examId) || null

  async function runAction(key, action, successMessage) {
    setError('')
    setNotice('')
    setBusyKey(key)
    try {
      const result = await action()
      if (successMessage) setNotice(successMessage)
      return result
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Thao tác thất bại. Vui lòng thử lại.'))
      return null
    } finally {
      setBusyKey('')
    }
  }

  async function refreshExamList(options) {
    setExams(await fetchAllExams(options))
  }

  function changeSection(id) {
    if (sectionDirty && !window.confirm('Có thay đổi chưa lưu. Rời mục này là mất. Bạn vẫn muốn rời?')) return
    setSectionDirty(false)
    setSection(id)
    setMenuOpen(false)
    setError('')
    setNotice('')
    window.scrollTo({ top: 0 })
  }

  async function handleBundleSubmit(event) {
    event.preventDefault()
    if (!bundleFile) {
      setError('Bạn chưa chọn file bài học.')
      return
    }
    const result = await runAction(
      'bundle',
      () => uploadLearningBundle(bundleFile),
      'Đã thêm bài học.',
    )
    if (result) setBundleFile(null)
  }

  async function handleExamImport(event) {
    event.preventDefault()
    if (!examFile) {
      setError('Bạn chưa chọn file đề thi.')
      return
    }
    const result = await runAction(
      'import',
      () => importExam(examFile, examType),
      'Đã tải đề lên dạng nháp. Xem trước rồi bấm Đăng đề.',
    )
    if (result) {
      const importedId = getExamId(result)
      setExamFile(null)
      setPreview(null)
      if (importedId) setExamId(importedId)
      refreshExamList()
    }
  }

  async function handlePreview() {
    const result = await runAction('preview', () => getExamPreview(examId))
    if (result) setPreview(result)
  }

  async function handlePublish() {
    const result = await runAction('publish', () => publishExam(examId), 'Đã đăng đề, học sinh làm được ngay.')
    if (result === null) return
    setPreview((current) => current && { ...current, status: 'PUBLISHED' })
    refreshExamList()
  }

  async function handleArchive() {
    const result = await runAction('archive', () => archiveExam(examId), 'Đã gỡ đề, học sinh không còn thấy.')
    if (result === null) return
    setPreview((current) => current && { ...current, status: 'ARCHIVED' })
    refreshExamList()
  }

  async function runConfirmed() {
    const kind = confirmAction
    if (kind === 'deleteDrafts') {
      if (deletingDrafts.current) return
      deletingDrafts.current = true
      setBusyKey('deleteDrafts')
      setError('')
      setNotice('')
      try {
        const count = await deleteDraftExams()
        setConfirmAction(null)
        setExamId('')
        setPreview(null)
        setAnswersRevealed(null)
        setGuestOverrides({})
        setNotice(`Đã xóa ${count} đề nháp.`)
        try {
          await refreshExamList({ strict: true })
        } catch (requestError) {
          setError(`Đã xóa đề nháp nhưng không tải lại được danh sách đề. ${getApiErrorMessage(requestError)}`)
        }
      } catch (requestError) {
        if (requestError.response?.status === 401) setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
        else if (requestError.response?.status === 403) setError('Bạn không có quyền xóa đề nháp.')
        else setError(getApiErrorMessage(requestError, 'Không thể xóa đề nháp. Vui lòng thử lại.'))
      } finally {
        deletingDrafts.current = false
        setBusyKey('')
      }
      return
    }
    setConfirmAction(null)
    if (kind === 'publish') await handlePublish()
    if (kind === 'archive') await handleArchive()
  }

  async function handleToggleAnswers() {
    const result = await runAction('toggle', () => toggleExamAnswersRevealed(examId))
    if (result === null) return
    const status = result?.is_answers_revealed ?? result?.isAnswersRevealed
    if (typeof status === 'boolean') {
      setAnswersRevealed({ examId, revealed: status })
      setNotice(status ? 'Đã công bố đáp án.' : 'Đã ẩn đáp án.')
      return
    }
    try {
      const revealed = await getExamAnswersRevealed(examId)
      setAnswersRevealed({ examId, revealed })
      setNotice(revealed ? 'Đã công bố đáp án.' : 'Đã ẩn đáp án.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Không thể xác minh trạng thái đáp án.'))
    }
  }

  async function handleToggleGuestAccess() {
    const next = !getGuestAccess(selectedExam, guestOverrides, examId)
    const result = await runAction('guest', () => setExamGuestAccess(examId, next))
    if (result === null) return
    setGuestOverrides((current) => ({ ...current, [examId]: next }))
    setNotice(next ? 'Đề này đã mở miễn phí cho khách.' : 'Đề này chỉ còn dành cho học viên.')
  }

  async function handleCopyId() {
    try {
      await navigator.clipboard.writeText(examId)
      setError('')
      setNotice('Đã chép mã đề.')
    } catch {
      setError('Không chép tự động được. Bạn bôi đen mã đề rồi chép tay nhé.')
    }
  }

  async function handleCreateStudent(event) {
    event.preventDefault()
    const { studentIrn, passwordMock, dob, gender, ...requiredFields } = student
    const payload = {
      ...requiredFields,
      ...(studentIrn.trim() && { studentIrn: studentIrn.trim() }),
      ...(passwordMock && { passwordMock }),
      ...(dob && { dob: dob.split('-').reverse().join('/') }),
      ...(gender && { gender }),
    }
    const result = await runAction(
      'student',
      () => createStudent(payload),
      `Đã tạo tài khoản ${student.username}.`,
    )
    if (result) setStudent(emptyStudent)
    return Boolean(result)
  }

  function signOut() {
    try {
      logout()
      navigate('/dang-nhap', { replace: true })
    } catch {
      setError('Không thể đăng xuất. Vui lòng kiểm tra quyền lưu trữ của trình duyệt và thử lại.')
    }
  }

  if (access === 'checking') {
    return (
      <main className="grid min-h-screen place-items-center bg-ice-mist px-4">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm font-semibold text-slate-600 shadow-sm" role="status">
          <span className="text-ice-navy"><Spinner /></span>
          Đang xác minh quyền truy cập…
        </div>
      </main>
    )
  }
  if (access === 'unauthorized') {
    const destination = getUserRoles(profile).includes('TEACHER') ? '/giao-vien' : '/'
    return <Navigate replace to={localStorage.getItem('accessToken') ? destination : '/dang-nhap'} />
  }

  const isAdmin = getUserRoles(profile).includes('ADMIN')
  const visibleNavigation = navigation.filter((item) => !item.adminOnly || isAdmin)
  const activeSection = visibleNavigation.some((item) => item.id === section) ? section : 'overview'
  const activeItem = visibleNavigation.find((item) => item.id === activeSection)
  const displayName = profile?.fullName || profile?.username || 'bạn'

  const confirmCopy = confirmAction === 'deleteDrafts'
    ? {
        title: 'Xóa tất cả đề nháp?',
        description: 'Mọi đề nháp cùng câu hỏi bên trong bị xóa vĩnh viễn, không lấy lại được. Đề đã đăng và đề đã gỡ không bị ảnh hưởng.',
        confirmLabel: 'Xóa tất cả đề nháp',
        tone: 'danger',
      }
    : confirmAction === 'archive'
    ? {
        title: 'Gỡ đề này xuống?',
        description: 'Học sinh sẽ không còn thấy và không làm được đề này nữa.',
        confirmLabel: 'Gỡ đề',
        tone: 'danger',
      }
    : {
        title: 'Đăng đề này?',
        description: 'Học sinh làm được ngay sau khi đăng. Bạn nhớ xem trước câu hỏi và đáp án đã.',
        confirmLabel: 'Đăng đề',
        tone: 'success',
      }

  return (
    <div className="min-h-screen bg-ice-mist text-slate-900 antialiased">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-lg"
        href="#main-content"
      >
        Bỏ qua điều hướng
      </a>

      {menuOpen && (
        <button
          aria-label="Đóng menu"
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMenuOpen(false)}
          type="button"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[17rem] flex-col border-r border-slate-200 bg-white transition-[transform,visibility] duration-300 lg:visible lg:translate-x-0 ${menuOpen ? 'visible translate-x-0 shadow-2xl' : 'invisible -translate-x-full'}`}
        id="admin-sidebar"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-5">
          <button aria-label="ICE English, về Tổng quan" className={`rounded-lg ${focusRing}`} onClick={() => changeSection('overview')} type="button">
            <Logo height={28} />
          </button>
          <button
            aria-label="Đóng menu"
            className={`grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden ${focusRing}`}
            onClick={() => setMenuOpen(false)}
            type="button"
          >
            <Icon name="x" />
          </button>
        </div>

        <nav aria-label="Điều hướng quản trị" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {visibleNavigation.map((item) => {
            const active = activeSection === item.id
            return (
              <button
                aria-current={active ? 'page' : undefined}
                className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${focusRing} ${active ? 'bg-ice-navy/[0.07] text-ice-navy' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
                key={item.id}
                onClick={() => changeSection(item.id)}
                type="button"
              >
                {active && <span aria-hidden="true" className="absolute -left-3 bottom-2 top-2 w-1 rounded-r-full bg-ice-gold" />}
                <Icon className={`h-[1.15rem] w-[1.15rem] ${active ? 'text-ice-navy' : 'text-slate-400'}`} name={item.icon} />
                {item.label}
                {item.id === 'enrollments' && pendingOrders > 0 && (
                  <span className="ml-auto rounded-full bg-ice-gold px-2 py-0.5 text-xs font-extrabold text-ice-navy">{pendingOrders}<span className="sr-only"> đơn chờ xử lý</span></span>
                )}
                {item.id === 'consultations' && pendingLeads > 0 && (
                  <span className="ml-auto rounded-full bg-ice-gold px-2 py-0.5 text-xs font-extrabold text-ice-navy">{pendingLeads}<span className="sr-only"> khách chờ gọi</span></span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="shrink-0 border-t border-slate-200 p-3">
          <div className="flex items-center gap-3 rounded-xl p-2">
            <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ice-navy text-sm font-bold text-ice-gold">
              {getInitials(displayName)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">{displayName}</p>
              <p className="text-xs text-slate-500">{isAdmin ? 'Quản trị viên' : 'Giáo viên'}</p>
            </div>
            <button
              aria-label="Đăng xuất"
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-red-50 hover:text-red-600 ${focusRing}`}
              onClick={signOut}
              title="Đăng xuất"
              type="button"
            >
              <Icon className="h-[1.15rem] w-[1.15rem]" name="logout" />
            </button>
          </div>
        </div>
      </aside>

      {/* Content */}
      <div className="lg:pl-[17rem]">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-ice-mist/85 px-4 backdrop-blur sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              aria-controls="admin-sidebar"
              aria-expanded={menuOpen}
              aria-label="Mở menu"
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-300 bg-white text-slate-700 lg:hidden ${focusRing}`}
              onClick={() => setMenuOpen(true)}
              type="button"
            >
              <Icon name="menu" />
            </button>
            <nav aria-label="Vị trí hiện tại" className="flex min-w-0 items-center gap-1.5 text-sm">
              <span className="hidden text-slate-500 sm:inline">Quản trị</span>
              <Icon className="hidden h-3.5 w-3.5 text-slate-300 sm:block" name="chevron" />
              <span className="truncate font-semibold text-slate-800">{activeItem?.label}</span>
            </nav>
          </div>
        
        </header>

        <main className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-8 lg:py-10" id="main-content">
          {activeSection === 'overview' && (
            <OverviewSection
              displayName={displayName}
              exams={exams}
              examsLoading={examsLoading}
              isAdmin={isAdmin}
              items={visibleNavigation.filter((item) => item.id !== 'overview')}
              onNavigate={changeSection}
              onStarterLoaded={() => refreshExamList()}
              pendingLeads={pendingLeads}
            />
          )}
          {activeSection === 'bundle' && (
            <BundleSection
              busy={busy}
              file={bundleFile}
              loading={busyKey === 'bundle'}
              onFileChange={setBundleFile}
              onSubmit={handleBundleSubmit}
            />
          )}
          {activeSection === 'exams' && (
            <ExamsSection
              answersRevealed={currentAnswerStatus}
              busy={busy}
              busyKey={busyKey}
              examFile={examFile}
              examId={examId}
              examType={examType}
              exams={exams}
              examsLoading={examsLoading}
              guestOverrides={guestOverrides}
              onToggleGuestAccess={handleToggleGuestAccess}
              onArchive={() => setConfirmAction('archive')}
              onClosePreview={() => setPreview(null)}
              onCopyId={handleCopyId}
              onDeleteDrafts={() => { setError(''); setNotice(''); setConfirmAction('deleteDrafts') }}
              onExamFileChange={setExamFile}
              onExamIdChange={(value) => { setExamId(value); setPreview(null) }}
              onExamTypeChange={setExamType}
              onImport={handleExamImport}
              onPreview={handlePreview}
              onPublish={() => setConfirmAction('publish')}
              onSelectExam={(exam) => { setExamId(getExamId(exam)); setPreview(null) }}
              onToggleAnswers={handleToggleAnswers}
              preview={preview}
              selectedExam={selectedExam}
            />
          )}
          {activeSection === 'videos' && isAdmin && <VideoGuestAccessSection onVideosChanged={async () => {
            setExamId('')
            setPreview(null)
            setAnswersRevealed(null)
            setGuestOverrides({})
            await refreshExamList({ strict: true })
          }} />}
          {activeSection === 'reading' && isAdmin && <ReadingAdminSection />}
          {activeSection === 'growth' && isAdmin && <GrowthOverview onOpen={changeSection} />}
          {activeSection === 'campaign' && isAdmin && <CampaignAdminSection onDirtyChange={setSectionDirty} />}
          {activeSection === 'enrollments' && isAdmin && <EnrollmentAdminSection onPendingChange={setPendingOrders} />}
          {activeSection === 'members' && isAdmin && <MemberAdminSection />}
          {activeSection === 'images' && isAdmin && <ImageLibrarySection />}
          {activeSection === 'settings' && isAdmin && <SiteSettingsSection onDirtyChange={setSectionDirty} />}
          {activeSection === 'consultations' && <ConsultationAdminSection onPendingChange={setPendingLeads} />}
          {activeSection === 'students' && isAdmin && (
            <StudentsSection
              loading={busyKey === 'student'}
              busy={busy}
              onChange={setStudent}
              onSubmit={handleCreateStudent}
              student={student}
            />
          )}
        </main>
      </div>

      <Toasts
        error={error}
        notice={notice}
        onDismissError={() => setError('')}
        onDismissNotice={() => setNotice('')}
      />

      <ConfirmDialog
        busy={busy}
        confirmLabel={confirmCopy.confirmLabel}
        description={confirmCopy.description}
        error={confirmAction === 'deleteDrafts' ? error : ''}
        examId={examId}
        examTitle={confirmAction === 'deleteDrafts' ? '' : selectedExam ? getExamTitle(selectedExam) : 'Đề nháp, chưa đăng'}
        onCancel={() => setConfirmAction(null)}
        onConfirm={runConfirmed}
        open={confirmAction !== null}
        title={confirmCopy.title}
        tone={confirmCopy.tone}
      />
    </div>
  )
}

/* ────────────────────────────────────────────────────────────────────────────
 * Overview
 * ────────────────────────────────────────────────────────────────────────── */

function OverviewSection({ displayName, exams, examsLoading, isAdmin, items, onNavigate, onStarterLoaded, pendingLeads }) {
  const missingExams = ['GENERAL_EXAM', 'MOCK'].some((type) =>
    !exams.some((exam) => exam.examType === type && exam.status === 'PUBLISHED'))
  // Giữ thẻ lại sau khi nạp xong để người quản trị đọc được bước tiếp theo.
  const [starterShown, setStarterShown] = useState(false)
  const showStarter = isAdmin && !examsLoading && (missingExams || starterShown)

  return (
    <>
      <PageHeader title={`Chào ${displayName}`} />
      {pendingLeads > 0 && (
        <button
          className={`mb-6 flex w-full items-center gap-5 rounded-2xl bg-ice-gold p-5 text-left text-ice-navy sm:p-6 ${focusRing}`}
          onClick={() => onNavigate('consultations')}
          type="button"
        >
          <span className="text-5xl font-extrabold tabular-nums">{pendingLeads}</span>
          <span className="flex-1 text-lg font-bold leading-snug">khách để lại số đang chờ ICE gọi</span>
          <Icon className="h-6 w-6 shrink-0" name="chevron" />
        </button>
      )}
      {showStarter && (
        <StarterContentCard
          onLoaded={onStarterLoaded}
          onOpenExams={() => onNavigate('exams')}
          onStart={() => setStarterShown(true)}
        />
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Card className="overflow-hidden">
          <ul className="divide-y divide-slate-100">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  className={`group flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-slate-50 focus-visible:-outline-offset-2 ${focusRing}`}
                  onClick={() => onNavigate(item.id)}
                  type="button"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ice-navy/[0.06] text-ice-navy transition group-hover:bg-ice-navy group-hover:text-white">
                    <Icon name={item.icon} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-slate-900">{item.label}</span>
                    <span className="mt-0.5 block text-sm leading-5 text-slate-500">{item.description}</span>
                  </span>
                  {item.id === 'exams' && !examsLoading && (
                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{exams.length} đề</span>
                  )}
                  <Icon className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" name="chevron" />
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <section className="relative isolate overflow-hidden rounded-2xl bg-ice-ink p-6 text-white shadow-[0_20px_50px_-30px_rgba(7,21,46,0.8)]">
          <h2 className="text-lg font-extrabold text-white">Đưa một đề lên website</h2>
          <ol className="mt-5">
            {examWorkflow.map((step, index) => (
              <li
                className={`relative pb-6 pl-11 last:pb-0 ${index < examWorkflow.length - 1 ? 'before:absolute before:left-[0.9rem] before:top-9 before:h-[calc(100%-2rem)] before:w-px before:bg-white/15' : ''}`}
                key={step.title}
              >
                <span className="absolute left-0 top-0 grid h-[1.9rem] w-[1.9rem] place-items-center rounded-full bg-ice-gold text-xs font-extrabold text-ice-ink">{index + 1}</span>
                <p className="pt-0.5 text-sm font-bold">{step.title}</p>
                <p className="mt-0.5 text-sm leading-5 text-slate-300">{step.text}</p>
              </li>
            ))}
          </ol>
          <button
            className="mt-6 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-ice-gold px-4 text-sm font-extrabold text-ice-ink transition hover:bg-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            onClick={() => onNavigate('exams')}
            type="button"
          >
            Tải đề lên
            <Icon className="h-4 w-4" name="chevron" />
          </button>
        </section>
      </div>
    </>
  )
}

/* ────────────────────────────────────────────────────────────────────────────
 * Learning bundle
 * ────────────────────────────────────────────────────────────────────────── */

function SampleLink({ file }) {
  return <a className="link mt-4 inline-block text-sm" download href={`/mau/${file}`}>Tải file mẫu</a>
}

function BundleSection({ busy, file, loading, onFileChange, onSubmit }) {
  return (
    <>
      <PageHeader
        description="Một file cho một buổi học. Có từ vựng, bài tập về nhà hoặc link video đều được, chỉ cần có ít nhất một thứ."
        title="Thêm bài học"
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <Card className="p-6">
          <form className="space-y-5" onSubmit={onSubmit}>
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-700" id="bundle-file-label">File bài học</p>
              <FileDropzone disabled={busy} file={file} id="learning-bundle-file" onChange={onFileChange} />
            </div>
            <div className="flex justify-end border-t border-slate-100 pt-5">
              <Button disabled={busy || !file} icon="upload" loading={loading} type="submit">
                {loading ? 'Đang tải lên…' : 'Thêm bài học'}
              </Button>
            </div>
          </form>
        </Card>
        <Card className="p-5">
          <h2 className="text-sm font-bold text-slate-900">Trong file có thể có</h2>
          <ul className="mt-3 space-y-2.5">
            {['Từ vựng kèm nghĩa và ví dụ', 'Bài tập về nhà có lời giải', 'Link tài liệu', 'Link video YouTube, không bắt buộc'].map((text) => (
              <li className="flex items-center gap-2.5 text-sm text-slate-600" key={text}>
                <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Icon className="h-3 w-3" name="check" /></span>
                {text}
              </li>
            ))}
          </ul>
          <SampleLink file="bai-hoc-mau.json" />
        </Card>
      </div>
    </>
  )
}

/* ────────────────────────────────────────────────────────────────────────────
 * Students
 * ────────────────────────────────────────────────────────────────────────── */

function StudentsSection({ busy, loading, onChange, onSubmit, student }) {
  const [created, setCreated] = useState(0)
  const genderId = useId()

  function updateField(event) {
    const { name, value } = event.target
    onChange((current) => ({ ...current, [name]: value }))
  }

  async function submitStudent(event) {
    if (await onSubmit(event)) setCreated((value) => value + 1)
  }

  return (
    <>
      <PageHeader
        description="Tìm học viên, xem thông tin thi thử, khóa hoặc mở lại tài khoản."
        title="Học viên"
      />
      <StudentAdminList created={created} />

      <Card className="mt-8">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-extrabold text-slate-900">Tạo tài khoản học viên</h2>
          <p className="mt-0.5 text-sm text-slate-500">Các trường có dấu * là bắt buộc.</p>
        </div>
        <form onSubmit={submitStudent}>
          <div className="grid gap-5 p-6 sm:grid-cols-2">
            <FormField autoComplete="username" label="Tên đăng nhập" name="username" onChange={updateField} required value={student.username} />
            <FormField autoComplete="name" label="Họ và tên" name="fullName" onChange={updateField} required value={student.fullName} />
            <div className="sm:col-span-2">
              <FormField autoComplete="new-password" label="Mật khẩu tạm thời" name="password" onChange={updateField} required type="password" value={student.password} />
            </div>
          </div>

          <div className="border-t border-slate-100 bg-slate-50/50 p-6">
            <h3 className="text-sm font-bold text-slate-800">Thông tin thi thử <span className="font-medium text-slate-500">(không bắt buộc)</span></h3>
            <p className="mt-0.5 text-sm text-slate-500">Dùng để đăng nhập vào phòng thi thử như ngày thi thật, khác với mật khẩu tài khoản.</p>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <FormField label="Số báo danh" maxLength={50} name="studentIrn" onChange={updateField} value={student.studentIrn} />
              <FormField autoComplete="off" label="Mật khẩu thi thử" maxLength={100} name="passwordMock" onChange={updateField} value={student.passwordMock} />
              <FormField label="Ngày sinh" name="dob" onChange={updateField} type="date" value={student.dob} />
              <div>
                <label className="text-sm font-semibold text-slate-700" htmlFor={genderId}>Giới tính</label>
                <select className={`${inputClass} mt-1.5`} id={genderId} name="gender" onChange={updateField} value={student.gender}>
                  <option value="">Chưa chọn</option>
                  <option value="MALE">Nam</option>
                  <option value="FEMALE">Nữ</option>
                  <option value="OTHER">Khác</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4">
            <Button disabled={busy} onClick={() => onChange(emptyStudent)} variant="ghost">Xoá nhập</Button>
            <Button disabled={busy} loading={loading} type="submit">{loading ? 'Đang tạo…' : 'Tạo tài khoản'}</Button>
          </div>
        </form>
      </Card>
    </>
  )
}

/* ────────────────────────────────────────────────────────────────────────────
 * Exams
 * ────────────────────────────────────────────────────────────────────────── */

function ExamsSection({
  answersRevealed,
  busy,
  busyKey,
  examFile,
  examId,
  examType,
  exams,
  examsLoading,
  guestOverrides,
  onArchive,
  onClosePreview,
  onCopyId,
  onDeleteDrafts,
  onExamFileChange,
  onExamIdChange,
  onExamTypeChange,
  onImport,
  onPreview,
  onPublish,
  onSelectExam,
  onToggleAnswers,
  onToggleGuestAccess,
  preview,
  selectedExam,
}) {
  const guestAccess = getGuestAccess(selectedExam, guestOverrides, examId)
  const [query, setQuery] = useState('')
  const previewRef = useRef(null)
  const normalizedQuery = query.trim().toLowerCase()
  const filteredExams = normalizedQuery
    ? exams.filter((exam) => `${getExamTitle(exam)} ${getExamId(exam)}`.toLowerCase().includes(normalizedQuery))
    : exams
  const answersKnown = typeof answersRevealed === 'boolean'

  useEffect(() => {
    if (!preview) return
    previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [preview])

  return (
    <>
      <PageHeader
        description="Tải đề lên, xem trước, rồi đăng cho học sinh làm."
        title="Đề thi"
      />

      {/* Import */}
      <Card className="p-5 sm:p-6">
        <form className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto] lg:items-end" onSubmit={onImport}>
          <div>
            <p className="text-sm font-semibold text-slate-700" id="exam-type-label">Loại đề</p>
            <div aria-labelledby="exam-type-label" className="mt-1.5 inline-flex rounded-xl bg-slate-100 p-1" role="radiogroup">
              {['GENERAL_EXAM', 'MOCK'].map((type) => (
                <button
                  aria-checked={examType === type}
                  className={`h-9 rounded-lg px-3.5 text-xs font-bold transition ${focusRing} ${examType === type ? 'bg-white text-ice-navy shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                  key={type}
                  onClick={() => onExamTypeChange(type)}
                  role="radio"
                  type="button"
                >
                  {type === 'MOCK' ? 'Đề thi thử' : 'Đề luyện'}
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-slate-500">Tải lên xong là bản nháp, chưa ai thấy.</p>
            <SampleLink file={examType === 'MOCK' ? 'de-thi-thu-mau.json' : 'de-luyen-mau.json'} />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-semibold text-slate-700">File đề</p>
            <FileDropzone disabled={busy} file={examFile} id="exam-import-file" onChange={onExamFileChange} />
          </div>
          <Button disabled={busy || !examFile} icon="upload" loading={busyKey === 'import'} type="submit">
            {busyKey === 'import' ? 'Đang tải lên…' : 'Tải đề lên'}
          </Button>
        </form>
      </Card>

      <div className="mt-4 flex justify-end">
        <Button disabled={busy} onClick={onDeleteDrafts} variant="danger">Xóa tất cả đề nháp</Button>
      </div>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[21rem_minmax(0,1fr)]">
        {/* Exam list */}
        <Card className="overflow-hidden xl:sticky xl:top-24">
          <div className="border-b border-slate-100 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Tất cả đề</h2>
              {!examsLoading && <Badge>{exams.length}</Badge>}
            </div>
            <div className="relative mt-3">
              <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" name="search" />
              <input
                aria-label="Tìm đề theo tên hoặc mã"
                className={`${inputClass} h-10 pl-9`}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Tìm theo tên hoặc mã"
                type="search"
                value={query}
              />
            </div>
          </div>
          <div className="max-h-[32rem] overflow-y-auto p-2">
            {examsLoading && (
              <div aria-busy="true" className="space-y-1 p-1" role="status">
                <span className="sr-only">Đang tải danh sách…</span>
                {[0, 1, 2, 3].map((item) => (
                  <div className="animate-pulse rounded-xl px-3 py-3" key={item}>
                    <div className="h-3.5 w-4/5 rounded bg-slate-200" />
                    <div className="mt-2 h-2.5 w-3/5 rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            )}
            {!examsLoading && !exams.length && (
              <p className="px-3 py-8 text-center text-sm text-slate-500">Chưa có đề nào. Tải đề đầu tiên lên ở khung phía trên.</p>
            )}
            {!examsLoading && exams.length > 0 && !filteredExams.length && (
              <p className="px-3 py-8 text-center text-sm text-slate-500">Không tìm thấy đề phù hợp.</p>
            )}
            <ul className="space-y-0.5">
              {filteredExams.map((exam) => {
                const id = getExamId(exam)
                const selected = examId === id
                return (
                  <li key={id}>
                    <button
                      aria-pressed={selected}
                      className={`relative w-full rounded-xl px-3 py-2.5 text-left transition ${focusRing} ${selected ? 'bg-ice-navy/[0.07]' : 'hover:bg-slate-50'}`}
                      onClick={() => onSelectExam(exam)}
                      type="button"
                    >
                      {selected && <span aria-hidden="true" className="absolute bottom-2.5 left-0 top-2.5 w-1 rounded-r-full bg-ice-gold" />}
                      <span className={`line-clamp-2 block text-[16px] font-bold ${selected ? 'text-ice-navy' : 'text-slate-800'}`}>{getExamTitle(exam)}</span>
                      <span className="mt-1.5 flex flex-wrap gap-1.5">
                        {TYPE_LABELS[exam.examType] && <Badge>{TYPE_LABELS[exam.examType]}</Badge>}
                        {exam.status === 'DRAFT' && <Badge tone={statusTone.DRAFT}>{STATUS_LABELS.DRAFT}</Badge>}
                        {getGuestAccess(exam, guestOverrides, id) && <Badge tone={statusTone.PUBLISHED}>Miễn phí</Badge>}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </Card>

        {/* Workspace */}
        <div className="min-w-0 space-y-6">
          <Card className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="line-clamp-2 text-lg font-extrabold text-ice-navy">
                  {examId ? (selectedExam ? getExamTitle(selectedExam) : 'Đề nháp, chưa đăng') : 'Chọn một đề để bắt đầu'}
                </h2>
                {!examId && (
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Chọn đề ở danh sách bên cạnh, hoặc tải một đề mới lên.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5">
              <label className="text-sm font-semibold text-slate-700" htmlFor="exam-id-input">Mã đề</label>
              <div className="relative mt-1.5">
                <input
                  className={`${inputClass} pr-11 text-[15px]`}
                  id="exam-id-input"
                  onChange={(event) => onExamIdChange(event.target.value)}
                  placeholder="Tự điền khi bạn chọn đề"
                  spellCheck={false}
                  value={examId}
                />
                <button
                  aria-label="Chép mã đề"
                  className={`absolute right-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40 ${focusRing}`}
                  disabled={!examId}
                  onClick={onCopyId}
                  title="Chép mã đề"
                  type="button"
                >
                  <Icon className="h-4 w-4" name="copy" />
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button disabled={busy || !examId} icon="eye" loading={busyKey === 'preview'} onClick={onPreview} variant="secondary">Xem trước</Button>
              <Button disabled={busy || !examId} icon="send" loading={busyKey === 'publish'} onClick={onPublish} variant="success">Đăng đề</Button>
              <span className="hidden flex-1 sm:block" />
              <Button disabled={busy || !examId} icon="archive" loading={busyKey === 'archive'} onClick={onArchive} variant="danger">Gỡ đề</Button>
            </div>

            <div className="mt-5 flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3.5 ring-1 ring-inset ring-slate-200">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800" id="answers-switch-label">Công bố đáp án</p>
                <p className="mt-0.5 text-xs leading-5 text-slate-500" role="status">
                  {!examId && 'Chọn một đề để bật hoặc tắt.'}
                  {examId && answersRevealed === null && 'Đang kiểm tra trạng thái đáp án…'}
                  {examId && answersRevealed === 'error' && 'Không xác định được trạng thái đáp án.'}
                  {examId && answersKnown && (answersRevealed ? 'Học viên nộp bài xong xem được đáp án và lời giải.' : 'Đang ẩn: học viên nộp bài xong chỉ thấy điểm. Đề luyện nên bật ngay khi đăng.')}
                </p>
              </div>
              <button
                aria-checked={answersKnown ? answersRevealed : false}
                aria-labelledby="answers-switch-label"
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${focusRing} ${answersRevealed === true ? 'bg-emerald-600' : 'bg-slate-300'}`}
                disabled={busy || !examId || !answersKnown}
                onClick={onToggleAnswers}
                role="switch"
                type="button"
              >
                <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${answersRevealed === true ? 'translate-x-5' : ''}`} />
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3.5 ring-1 ring-inset ring-slate-200">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800" id="guest-switch-label">Mở miễn phí cho khách</p>
                <p className="mt-0.5 text-xs leading-5 text-slate-500" role="status">
                  {!examId && 'Chọn một đề để bật hoặc tắt.'}
                  {examId && (guestAccess ? 'Ai vào website cũng làm được đề này.' : 'Khách chỉ thấy tên đề, muốn làm thì phải là học viên.')}
                </p>
              </div>
              <button
                aria-checked={guestAccess}
                aria-labelledby="guest-switch-label"
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${focusRing} ${guestAccess ? 'bg-emerald-600' : 'bg-slate-300'}`}
                disabled={busy || !examId}
                onClick={onToggleGuestAccess}
                role="switch"
                type="button"
              >
                <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${guestAccess ? 'translate-x-5' : ''}`} />
              </button>
            </div>
          </Card>

          {preview && (
            <div ref={previewRef} className="scroll-mt-24">
              <ExamPreview onClose={onClosePreview} preview={preview} />
            </div>
          )}
        </div>
      </div>
    </>
  )
}

/* ────────────────────────────────────────────────────────────────────────────
 * Exam preview
 * ────────────────────────────────────────────────────────────────────────── */

const previewOptions = ['A', 'B', 'C', 'D']

function Rich({ className = '', html }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
}

function ExamPreview({ onClose, preview }) {
  const exam = preview.exam || preview
  const parts = [...(preview.parts || exam.parts || [])].sort(
    (first, second) => (first.orderIndex ?? 0) - (second.orderIndex ?? 0),
  )
  const questionTotal = parts.reduce((sum, part) => sum + (part.questions || []).length, 0)
  const duration = exam.durationMinutes ?? exam.duration_minutes

  return (
    <Card className="overflow-hidden">
      <header className="flex items-start justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
        <div className="min-w-0">
          <h2 className="text-lg font-extrabold text-slate-900">{getExamTitle(exam)}</h2>
          <p className="mt-1 text-sm text-slate-500">Đủ câu hỏi theo thứ tự gốc, kèm đáp án và lời giải. Chỉ người quản lý xem được.</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge>{parts.length} phần</Badge>
            <Badge>{questionTotal} câu</Badge>
            {duration > 0 && <Badge>{duration} phút</Badge>}
            {exam.examType && <Badge>{TYPE_LABELS[exam.examType] ?? exam.examType}</Badge>}
            {exam.status && <Badge tone={statusTone[exam.status] || undefined}>{STATUS_LABELS[exam.status] ?? exam.status}</Badge>}
            <Badge>{exam.shuffleParts ? 'Có trộn phần' : 'Không trộn phần'}</Badge>
          </div>
        </div>
        <Button className="shrink-0" icon="x" onClick={onClose} variant="ghost">Đóng</Button>
      </header>

      <div className="space-y-4 bg-slate-50/60 p-4 sm:p-6">
        {parts.map((part, partIndex) => {
          const questions = part.questions || []
          return (
            <details className="group overflow-hidden rounded-xl border border-slate-200 bg-white" key={part.id || part.partId || partIndex} open>
              <summary className={`flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1.5 bg-white px-4 py-3.5 hover:bg-slate-50 focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden ${focusRing}`}>
                <Icon className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-90" name="chevron" />
                <h3 className="font-bold text-slate-900">{part.partName || part.part_name || `Phần ${partIndex + 1}`}</h3>
                {part.partType && <Badge tone="bg-cyan-50 text-cyan-800 ring-cyan-600/20">{getPartLabel(part.partType)}</Badge>}
                {part.fixedPosition && <Badge tone="bg-amber-50 text-amber-800 ring-amber-600/25">Cố định vị trí</Badge>}
                {part.shuffleGroup && <Badge tone="bg-violet-50 text-violet-800 ring-violet-600/20">Nhóm: {part.shuffleGroup}</Badge>}
                <span className="ml-auto text-xs font-semibold text-slate-500">{questions.length} câu</span>
              </summary>

              {part.passageText && (
                <div className={`max-h-96 overflow-y-auto border-t border-slate-100 bg-slate-50/70 p-4 sm:p-5 ${part.translate ? 'grid gap-5 lg:grid-cols-2' : ''}`}>
                  <Rich
                    className="text-[13.5px] leading-7 text-slate-700 [&_h2]:mb-3 [&_h2]:text-center [&_h2]:font-bold [&_h2]:uppercase [&_p]:mb-3"
                    html={textToHtml(part.passageText)}
                  />
                  {part.translate && (
                    <Rich
                      className="text-[13.5px] leading-7 text-slate-500 lg:border-l lg:border-slate-200 lg:pl-5 [&_p]:mb-3"
                      html={textToHtml(part.translate)}
                    />
                  )}
                </div>
              )}

              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {questions.map((question, questionIndex) => {
                  const correct = question.correctOpt || question.correctOption || question.correct_option
                  const number = question.orderIndex || question.order_index || questionIndex + 1
                  const relatedVideoIds = question.relatedVideoIds || question.related_video_ids ||
                    [question.relatedVideoId || question.related_video_id].filter(Boolean)
                  return (
                    <article className="p-4 sm:p-5" key={question.id || question.questionId || questionIndex}>
                      <Rich className="text-sm font-semibold leading-6 text-slate-900 [&_p]:mb-2" html={questionToHtml(number, question.content)} />
                      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                        {previewOptions.map((key) => {
                          const text = question[`opt${key}`]
                          if (text == null || text === '') return null
                          const isCorrect = correct === key
                          return (
                            <li
                              className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 text-[13px] leading-5 ${isCorrect ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-slate-200 text-slate-700'}`}
                              key={key}
                            >
                              <span className={`mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{key}</span>
                              <span className={`min-w-0 flex-1 ${isCorrect ? 'font-semibold' : ''}`} dangerouslySetInnerHTML={{ __html: formatInlineText(text) }} />
                              {isCorrect && <Icon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" name="checkCircle" />}
                            </li>
                          )
                        })}
                      </ul>
                      {!correct && (
                        <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-red-600">
                          <Icon className="h-4 w-4" name="alert" /> Chưa có đáp án đúng.
                        </p>
                      )}
                      {question.explanation && (
                        <div className="mt-3 rounded-lg bg-slate-50 p-3 ring-1 ring-inset ring-slate-200">
                          <p className="text-xs font-bold text-slate-500">Lời giải</p>
                          <Rich
                            className="mt-1 text-[13px] leading-6 text-slate-600"
                            html={formatInlineText(question.explanation).replace(/\n/g, '<br>')}
                          />
                        </div>
                      )}
                      {relatedVideoIds.length > 0 && (
                        <p className="mt-3 break-all font-mono text-[11px] text-slate-500">
                          Bài học liên quan: {relatedVideoIds.join(', ')}
                        </p>
                      )}
                    </article>
                  )
                })}
              </div>
            </details>
          )
        })}
      </div>
    </Card>
  )
}