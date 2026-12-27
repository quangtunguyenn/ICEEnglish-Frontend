import { Icon } from './Icon'

const pageButton = 'grid h-11 min-w-11 place-items-center rounded-full px-3 font-bold tabular-nums transition-colors disabled:opacity-35'

export function ExamPager({ loading = false, onPageChange, page, totalPages }) {
  if (totalPages <= 1) return null
  const anchors = [...new Set([0, page - 1, page, page + 1, totalPages - 1])]
    .filter((number) => number >= 0 && number < totalPages)
    .sort((a, b) => a - b)
  const pages = anchors.flatMap((number, index) =>
    index > 0 && number - anchors[index - 1] === 2 ? [number - 1, number] : [number],
  )

  return (
    <nav aria-label="Phân trang" className="mt-8 flex flex-wrap items-center justify-center gap-1.5">
      <p aria-live="polite" className="sr-only">Trang {page + 1} trên {totalPages}</p>
      <button
        aria-label="Trang trước"
        className={`${pageButton} text-ice-navy hover:bg-ice-sky`}
        disabled={loading || page <= 0}
        onClick={() => onPageChange(page - 1)}
        type="button"
      >
        <Icon name="arrowLeft" />
      </button>
      {pages.map((number, index) => (
        <span className="contents" key={number}>
          {index > 0 && number - pages[index - 1] > 1 && <span aria-hidden="true" className="px-1 text-ice-muted">…</span>}
          <button
            aria-current={number === page ? 'page' : undefined}
            aria-label={`Trang ${number + 1}`}
            className={`${pageButton} ${number === page ? 'bg-ice-navy text-white' : 'text-ice-navy hover:bg-ice-sky'}`}
            disabled={loading}
            onClick={() => onPageChange(number)}
            type="button"
          >
            {number + 1}
          </button>
        </span>
      ))}
      <button
        aria-label="Trang sau"
        className={`${pageButton} text-ice-navy hover:bg-ice-sky`}
        disabled={loading || page + 1 >= totalPages}
        onClick={() => onPageChange(page + 1)}
        type="button"
      >
        <Icon name="arrowRight" />
      </button>
    </nav>
  )
}
