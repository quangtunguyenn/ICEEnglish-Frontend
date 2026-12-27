/** Khách thấy bài mở miễn phí trước, bài dành cho học viên xếp sau; thứ tự trong mỗi nhóm giữ nguyên. */
export function freeFirst(items, guest) {
  if (!guest) return items
  const isFree = (item) => item.accessible === true
  return [...items.filter(isFree), ...items.filter((item) => !isFree(item))]
}
