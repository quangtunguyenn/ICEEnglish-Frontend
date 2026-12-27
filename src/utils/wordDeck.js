export function shuffleItems(items) {
  const shuffled = [...items]
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
  }
  return shuffled
}

/** Xáo thứ tự thẻ, luôn khác thứ tự đang có khi còn từ 2 thẻ trở lên. */
export function shuffleOrder(order) {
  let next = shuffleItems(order)
  for (let attempt = 0; attempt < 8 && order.length > 1 && next.every((value, index) => value === order[index]); attempt += 1) {
    next = shuffleItems(order)
  }
  return next
}

/** Mỗi từ kèm tối đa 4 lựa chọn nghĩa, không có hai lựa chọn trùng nghĩa. */
export function createQuiz(words, options = words) {
  return words.map((answer) => {
    const seen = new Set([answer.meaning.toLocaleLowerCase('vi-VN')])
    const distractors = shuffleItems(options).filter((item) => {
      const meaning = item.meaning.toLocaleLowerCase('vi-VN')
      if (item.id === answer.id || seen.has(meaning)) return false
      seen.add(meaning)
      return true
    }).slice(0, 3)
    return shuffleItems([answer, ...distractors])
  })
}
