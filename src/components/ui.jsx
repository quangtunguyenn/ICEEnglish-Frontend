import { Link } from 'react-router-dom'
import { Mascot } from './Brand'
import { Icon } from './Icon'

export function Button({ to, href, variant = 'gold', size = '', className = '', children, ...props }) {
  const classes = `btn btn-${variant} ${size ? `btn-${size}` : ''} ${className}`
  if (to) return <Link className={classes} to={to} {...props}>{children}</Link>
  if (href) return <a className={classes} href={href} {...props}>{children}</a>
  return <button className={classes} type="button" {...props}>{children}</button>
}

export function Bubble({ on, size, className = '', children, ...props }) {
  return (
    <span
      className={`bubble ${className}`}
      data-on={on || undefined}
      style={size ? { '--bubble': size } : undefined}
      {...props}
    >
      {children}
    </span>
  )
}

/** Đầu trang của các trang chức năng: nói ngay đây là gì, không có ảnh bìa chiếm chỗ. */
export function PageHeader({ title, description, children }) {
  return (
    <header className="flex flex-col gap-5 pb-6 pt-7 sm:pb-8 sm:pt-10 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl">
        <h1 className="display-3">{title}</h1>
        {description && <p className="mt-2 leading-relaxed text-ice-muted">{description}</p>}
      </div>
      {children}
    </header>
  )
}

export function BackLink({ to, state, children }) {
  return (
    <Link
      className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 font-semibold text-ice-navy hover:text-ice-blue"
      state={state}
      to={to}
    >
      <Icon name="arrowLeft" /> {children}
    </Link>
  )
}

/** Trạng thái trống hoặc lỗi, luôn kèm việc nên làm tiếp theo. */
export function StateNote({ pose = 'suynghi', title, children, action, role, heading: Heading = 'p' }) {
  return (
    <div className="panel flex flex-col items-center px-6 py-10 text-center sm:py-12" role={role}>
      <Mascot className="h-32 w-auto sm:h-40" pose={pose} sizes="12rem" />
      <Heading className="mt-5 text-xl font-bold text-ice-navy">{title}</Heading>
      {children && <div className="mt-2 max-w-md leading-relaxed text-ice-muted">{children}</div>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  )
}

export function ErrorNote({ message, onRetry, title = 'Chưa tải được nội dung' }) {
  return (
    <StateNote
      action={onRetry && <Button onClick={onRetry} variant="navy"><Icon name="refresh" /> Thử lại</Button>}
      pose="soc"
      role="alert"
      title={title}
    >
      {message}
    </StateNote>
  )
}

export function SkeletonRows({ rows = 5, className = 'h-20' }) {
  return (
    <div aria-label="Đang tải" className="grid gap-3" role="status">
      {Array.from({ length: rows }, (_, index) => <div className={`skeleton ${className}`} key={index} />)}
    </div>
  )
}

export function SearchField({ label, value, onChange, placeholder, className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Icon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ice-muted" name="search" />
      <input
        aria-label={label}
        className="field pl-12"
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        type="search"
        value={value}
      />
    </div>
  )
}

/** Mép dưới hình chữ V như gáy sách trong logo; `color` là màu của khối kế tiếp. */
export function FoldEdge({ className = '' }) {
  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 -bottom-px block h-[clamp(2.25rem,6vw,5.5rem)] w-full ${className}`}
      fill="currentColor"
      preserveAspectRatio="none"
      viewBox="0 0 100 100"
    >
      <path d="M0 45 33 98Q34 100 36 98.500L100 0V101H0z" />
    </svg>
  )
}

export function PageLoading() {
  return (
    <div className="shell py-10" role="status">
      <span className="sr-only">Đang tải trang</span>
      <div className="skeleton h-10 w-2/3 max-w-md" />
      <div className="skeleton mt-4 h-5 w-1/2 max-w-sm" />
      <div className="skeleton mt-10 h-24" />
      <div className="skeleton mt-3 h-24" />
      <div className="skeleton mt-3 h-24" />
    </div>
  )
}
