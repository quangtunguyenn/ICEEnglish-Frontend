import { useEffect, useRef, useState } from 'react'
import { useConsultationInvite } from '../components/ConsultationInvite'
import { addFavoriteVocabulary, getApiErrorMessage } from '../services/api'

/** Lưu từ vào "Từ của tôi" kèm thông báo ngắn; khách bấm lưu thì mời học. */
export function useFavoriteWords(guest) {
  const inviteToCourse = useConsultationInvite()
  const [toast, setToast] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const timer = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  function notify(word, variant = 'added') {
    setToast((current) => ({ word, variant, id: (current?.id ?? 0) + 1 }))
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(null), 2600)
  }

  async function saveWord({ word, meaning }) {
    if (guest) {
      inviteToCourse('Lưu từ vào danh sách riêng')
      return null
    }
    setError('')
    setSaving(true)
    try {
      const created = await addFavoriteVocabulary({ word, meaning })
      notify(word)
      return created
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Không thể lưu từ này. Vui lòng thử lại.'))
      return null
    } finally {
      setSaving(false)
    }
  }

  return { saveWord, saving, toast, notify, error, setError }
}
