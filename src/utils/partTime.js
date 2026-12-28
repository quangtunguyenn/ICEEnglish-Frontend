const HOUR = 3600

/** Thời gian vô lý: máy mở qua đêm ở những bài nộp trước khi website biết bỏ lúc rời trang. */
export const isBelievable = (actual, recommended) => actual <= Math.max(HOUR, 10 * (recommended || 0))

/**
 * Một câu nhận xét về nhịp làm của một phần. Nhanh mà sai nhiều thì không khen: đó là dấu hiệu làm ẩu hoặc hết giờ.
 * `correct` và `total` để trống khi đề chưa công bố đáp án.
 */
export function describePace({ actual, recommended, correct, total }) {
  const gap = actual - recommended
  const rate = total > 0 && correct !== undefined ? correct / total : null
  if (gap === 0) return { kind: 'even' }
  if (gap > 0) return { kind: 'slow', seconds: gap }
  if (rate !== null && rate < 0.5) return { kind: 'rushed', seconds: -gap }
  return { kind: rate !== null && rate >= 0.8 ? 'strong' : 'fast', seconds: -gap }
}
