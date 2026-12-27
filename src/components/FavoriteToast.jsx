import { Icon } from './Icon'

const COPY = {
  added: ['Đã thêm', 'vào Từ của tôi'],
  removed: ['Đã xóa', 'khỏi Từ của tôi'],
}

/** Thông báo ngắn sau khi lưu hoặc xóa từ. `notification`: { id, word, variant: 'added' | 'removed' }. */
export function FavoriteToast({ notification }) {
  const [verb, place] = COPY[notification?.variant] ?? COPY.added
  return (
    <div aria-atomic="true" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-[90] flex justify-center lg:bottom-8" role="status">
      {notification && (
        <p className="animate-rise flex max-w-md items-center gap-3 rounded-2xl bg-ice-navy px-5 py-3.5 font-medium text-white shadow-[0_1.5rem_3rem_-1rem_rgb(5_15_48/0.6)]" data-variant={notification.variant ?? 'added'} key={notification.id}>
          <Icon className="text-ice-gold" name={notification.variant === 'removed' ? 'minus' : 'heart'} />
          <span>{verb} <strong>“{notification.word}”</strong> {place}</span>
        </p>
      )}
    </div>
  )
}
