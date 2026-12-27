import { useEffect, useState } from 'react'
import { getAdminError } from '../../services/adminSite'
import { deleteImage, getImages, uploadPhoto } from '../../services/images'
import { cloudImage, imageMarkup } from '../../utils/cloudImage'
import { Button, SkeletonRows } from '../ui'
import { ConfirmDialog } from './campaign/bits'
import { ImageFileButton } from './ImageFileButton'

const imageName = (id) => id.replace(/^ice\/\d+-?/, '').replace(/-?[0-9a-f]{8}$/, '').replaceAll('-', ' ') || 'ảnh'

export function ImageCard({ image, onCopy, onDelete }) {
  const name = imageName(image.id)
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <img alt={`Ảnh ${name}`} className="aspect-[4/3] w-full bg-slate-100 object-contain" loading="lazy" src={cloudImage(image.url, 480)} />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          <p className="truncate font-bold">{name}</p>
          <p className="text-sm text-slate-500">{image.width} x {image.height}, {Math.max(1, Math.round(image.bytes / 1024))} KB</p>
        </div>
        <div className="mt-auto flex flex-wrap gap-2">
          <Button className="min-h-11" onClick={() => onCopy(imageMarkup(image.url, name), 'Đã chép. Bạn dán vào chỗ muốn hiện ảnh trong đề.')} size="sm" variant="navy">Chép vào đề</Button>
          <Button className="min-h-11" onClick={() => onCopy(image.url, 'Đã chép đường dẫn ảnh.')} size="sm" variant="white">Chép đường dẫn</Button>
          <button className="min-h-11 px-2 text-sm font-bold text-ice-wrong hover:underline" onClick={() => onDelete(image)} type="button">Xóa</button>
        </div>
      </div>
    </li>
  )
}

/** Kho ảnh dùng chung cho đề thi, bài tập, chiến dịch. Ảnh giảng viên và ảnh bìa bài đọc cũng nằm ở đây. */
export function ImageLibrarySection() {
  const [images, setImages] = useState(null)
  const [next, setNext] = useState(null)
  const [error, setError] = useState('')
  const [off, setOff] = useState(false)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [removing, setRemoving] = useState(null)
  const [removeError, setRemoveError] = useState('')

  useEffect(() => {
    let active = true
    getImages()
      .then((page) => { if (active) { setImages(page.images); setNext(page.next); setError('') } })
      .catch((failure) => {
        if (!active) return
        if (failure.response?.status === 409) setOff(true)
        else setError(getAdminError(failure, 'Chưa tải được kho ảnh.'))
      })
    return () => { active = false }
  }, [attempt])

  async function more() {
    setBusy(true)
    try {
      const page = await getImages(next)
      setImages((current) => [...current, ...page.images.filter((image) => !current.some(({ id }) => id === image.id))])
      setNext(page.next)
    } catch (failure) {
      setNotice(getAdminError(failure, 'Chưa tải thêm được ảnh.'))
    } finally {
      setBusy(false)
    }
  }

  async function add(file) {
    setNotice('')
    const image = await uploadPhoto(file)
    setImages((current) => [image, ...(current ?? [])])
    setNotice('Đã thêm ảnh vào kho.')
  }

  async function copy(text, done) {
    try {
      await navigator.clipboard.writeText(text)
      setNotice(done)
    } catch {
      setNotice(`Trình duyệt không cho chép tự động. Bạn chép tay đoạn này: ${text}`)
    }
  }

  async function remove() {
    setBusy(true)
    setRemoveError('')
    try {
      await deleteImage(removing.id)
      setImages((current) => current.filter(({ id }) => id !== removing.id))
      setRemoving(null)
      setNotice('Đã xóa ảnh.')
    } catch (failure) {
      setRemoveError(getAdminError(failure, 'Chưa xóa được ảnh.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display-3">Kho ảnh</h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">Ảnh dùng trong đề thi, bài tập và bài chiến dịch. Bấm “Chép vào đề” rồi dán vào chỗ muốn hiện ảnh. Chỉ thêm ảnh ICE có quyền dùng.</p>
        </div>
        {images && <ImageFileButton onFile={add}>Thêm ảnh</ImageFileButton>}
      </header>
      <p aria-live="polite" className={notice ? 'mb-4 break-words rounded-xl bg-emerald-50 px-4 py-3 font-medium text-emerald-800' : ''}>{notice}</p>
      {off && <p className="rounded-xl bg-white p-6 leading-7">Kho ảnh chưa bật. Bạn thêm ba khóa <strong>CLOUDINARY_CLOUD_NAME</strong>, <strong>CLOUDINARY_API_KEY</strong>, <strong>CLOUDINARY_API_SECRET</strong> trên Render, chờ máy chủ chạy lại rồi mở mục này.</p>}
      {error && <p className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ice-wrong-soft px-4 py-3 font-medium text-ice-wrong" role="alert">{error} <button className="min-h-11 font-bold underline" onClick={() => { setError(''); setAttempt((value) => value + 1) }} type="button">Tải lại</button></p>}
      {!images && !off && !error && <SkeletonRows rows={3} />}
      {images && !images.length && <p className="rounded-xl bg-white p-6 text-slate-600">Chưa có ảnh nào.</p>}
      {images?.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {images.map((image) => <ImageCard image={image} key={image.id} onCopy={copy} onDelete={(target) => { setRemoveError(''); setRemoving(target) }} />)}
        </ul>
      )}
      {next && <Button className="mt-5 min-h-11" disabled={busy} onClick={more} size="sm" variant="white">Xem thêm ảnh</Button>}
      {removing && (
        <ConfirmDialog busy={busy} confirmLabel="Xóa ảnh" error={removeError} onCancel={() => setRemoving(null)} onConfirm={remove} title="Xóa ảnh này?">
          <p>Ảnh mất hẳn khỏi kho, không lấy lại được.</p>
        </ConfirmDialog>
      )}
    </section>
  )
}
