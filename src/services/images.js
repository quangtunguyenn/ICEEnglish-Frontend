// Kho ảnh Cloudinary: máy chủ ký phép, trình duyệt gửi ảnh thẳng tới Cloudinary.
import { api } from './api'
import { shrinkPhoto } from '../utils/shrinkPhoto'

export async function getImages(cursor) {
  const { data } = await api.get('/api/v1/admin/images', { params: cursor ? { cursor } : {} })
  return data
}

export const deleteImage = (id) => api.delete('/api/v1/admin/images', { params: { id } })

export async function uploadImage(blob, fileName) {
  const { data: ticket } = await api.post('/api/v1/admin/images/ticket', { fileName })
  const form = new FormData()
  for (const [name, value] of Object.entries(ticket.fields)) form.append(name, value)
  form.append('file', blob, 'anh')
  const response = await fetch(ticket.uploadUrl, { method: 'POST', body: form }).catch(() => null)
  const saved = response?.ok ? await response.json().catch(() => null) : null
  if (!saved?.secure_url) {
    throw new Error(response?.status === 401
      ? 'Cloudinary không nhận khóa này. Bạn kiểm tra lại ba biến CLOUDINARY trên Render.'
      : 'Chưa gửi được ảnh lên Cloudinary. Bạn kiểm tra mạng rồi thử lại nhé.')
  }
  return { id: saved.public_id, url: saved.secure_url, width: saved.width, height: saved.height, bytes: saved.bytes, createdAt: saved.created_at }
}

/** Thu nhỏ trên máy rồi mới gửi, để kho miễn phí dùng được lâu. */
export async function uploadPhoto(file) {
  return uploadImage(await shrinkPhoto(file, { side: 1600, maxBytes: 900_000 }), file.name)
}
