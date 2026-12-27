import { useId, useState } from 'react'
import { getAdminError } from '../../services/adminSite'

/** Nút chọn một tấm ảnh. `onFile` làm việc với ảnh; lỗi hiện ngay dưới nút. */
export function ImageFileButton({ children, busyLabel = 'Đang tải ảnh lên...', disabled = false, onFile }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const id = useId()

  async function choose(event) {
    const [file] = event.target.files
    event.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      await onFile(file)
    } catch (failure) {
      setError(getAdminError(failure, 'Chưa dùng được ảnh này. Bạn chọn ảnh khác nhé.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <label className="btn btn-white btn-sm min-h-11 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ice-blue" htmlFor={id}>
        {busy ? busyLabel : children}
        <input accept="image/*" className="sr-only" disabled={busy || disabled} id={id} onChange={choose} type="file" />
      </label>
      {error && <p className="mt-2 text-sm font-semibold text-ice-wrong" role="alert">{error}</p>}
    </div>
  )
}
