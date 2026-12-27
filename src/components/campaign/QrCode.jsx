import { useEffect, useState } from 'react'

/** Mã QR vẽ ngay trên máy, chỉ tải bộ vẽ khi cần. */
export function QrCode({ text, label, className = '' }) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    let active = true
    import('uqr').then(({ renderSVG }) => { if (active) setSvg(renderSVG(text, { border: 2, blackColor: '#09235c' })) }).catch(() => { /* Không vẽ được thì vẫn còn đường dẫn. */ })
    return () => { active = false }
  }, [text])
  if (!svg) return <div className={`skeleton aspect-square ${className}`} />
  return <img alt={label} className={className} src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} />
}
