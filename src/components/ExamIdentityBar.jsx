import { Icon } from './Icon'

function formatExamDate(value) {
  const timestamp = Date.parse(value || '')
  if (!Number.isFinite(timestamp)) return '—'
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(timestamp)
}

/** Thanh trên cùng của phòng thi: thông tin thí sinh bên trái, đồng hồ và nút nộp bên phải. */
export function ExamIdentityBar({
  candidateName = 'Thí sinh',
  candidateSbd = '',
  examStartedAt,
  showIdentity = true,
  title,
  onExit,
  exitLabel = 'Rời phòng thi',
  children,
}) {
  return (
    <header className="on-navy flex min-h-16 shrink-0 items-center gap-2 bg-ice-navy px-2 pt-[env(safe-area-inset-top)] text-white sm:gap-4 sm:px-5">
      {onExit && (
        <button
          aria-label={exitLabel}
          className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-white/12"
          onClick={onExit}
          title={exitLabel}
          type="button"
        >
          <Icon name="close" size="1.5rem" />
        </button>
      )}
      <img alt="" className="hidden h-8 w-auto lg:block" height="100" src="/brand/mark-white.svg" width="146" />
      <div className="min-w-0 flex-1">
        {showIdentity ? (
          <>
            <p className="truncate font-bold leading-tight">{candidateName}</p>
            <p className="flex gap-x-5 text-sm text-white/80">
              <span className="truncate">{candidateSbd && candidateSbd !== '—' ? `SBD: ${candidateSbd}` : title}</span>
              <span className="shrink-0 max-md:hidden">Môn thi: Tiếng Anh</span>
              <span className="shrink-0 max-md:hidden">Ngày thi: {formatExamDate(examStartedAt)}</span>
            </p>
          </>
        ) : title && <p className="truncate font-bold">{title}</p>}
      </div>
      {children && <div className="flex shrink-0 items-center gap-2.5 sm:gap-4">{children}</div>}
    </header>
  )
}
