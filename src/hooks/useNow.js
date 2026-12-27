import { useEffect, useState } from 'react'

/** Thời điểm hiện tại, `null` ở lần vẽ đầu để HTML dựng sẵn khớp với trình duyệt. */
export function useNow() {
  const [now, setNow] = useState(null)
  // oxlint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setNow(Date.now()) }, [])
  return now
}
