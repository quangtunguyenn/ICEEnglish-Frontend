import { useState } from 'react'

/** Ảnh bìa bài đọc; không có ảnh hoặc ảnh hỏng thì không chiếm chỗ. */
export function ReadingCover({ url, className = '' }) {
  const [failedUrl, setFailedUrl] = useState('')
  const src = typeof url === 'string' ? url.trim() : ''
  if (!src || failedUrl === src) return null

  return (
    <span className={`block overflow-hidden bg-ice-sky ${className}`}>
      <img alt="" className="size-full object-cover" decoding="async" loading="lazy" onError={() => setFailedUrl(src)} src={src} />
    </span>
  )
}
