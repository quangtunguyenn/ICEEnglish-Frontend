import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useConsultationInvite } from '../components/ConsultationInvite'
import { CourseStrip } from '../components/CourseStrip'
import { FavoriteToast } from '../components/FavoriteToast'
import { Icon } from '../components/Icon'
import { TryInstead } from '../components/TryInstead'
import { BackLink, Bubble, Button, ErrorNote, PageHeader, SearchField, SkeletonRows, StateNote } from '../components/ui'
import { WordDeck } from '../components/vocabulary/WordDeck'
import { useFavoriteWords } from '../hooks/useFavoriteWords'
import { useGuestMode } from '../hooks/useGuestMode'
import {
  getApiErrorMessage,
  getFavoriteVocabularyDeck,
  getGuestVideos,
  getGuestVideoVocabularies,
  getVideoTitles,
  getVideoVocabularies,
  removeFavoriteVocabulary,
} from '../services/api'
import { freeFirst } from '../utils/freeFirst'
import { getVideoId, getVideoTitle, sortVideoTitles } from '../utils/videoTitles'
import { normalizeVideoVocabularies } from '../utils/videoVocabulary'

const MY_WORDS = 'cua-toi'
const getWordCount = (lesson) => lesson?.vocabulary_count ?? lesson?.vocabularyCount

/** Bài học có từ vựng; API cũ chưa trả số từ thì chỉ đoán được theo loại bài. */
function hasWords(lesson) {
  const count = getWordCount(lesson)
  if (count != null) return count > 0
  const type = lesson?.type ?? lesson?.videoType ?? lesson?.video_type
  return !type || String(type).toLowerCase() === 'lecture'
}

function useLessons(guest) {
  const [state, setState] = useState({ lessons: null, error: '' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    ;(guest ? getGuestVideos() : getVideoTitles())
      .then((items) => { if (active) setState({ lessons: freeFirst(sortVideoTitles(items.filter(hasWords)), guest), error: '' }) })
      .catch((error) => { if (active) setState({ lessons: null, error: getApiErrorMessage(error, 'Không thể tải danh sách chủ đề.') }) })
    return () => { active = false }
  }, [attempt, guest])
  return { ...state, retry: () => { setState({ lessons: null, error: '' }); setAttempt((value) => value + 1) } }
}

function Tabs({ mine }) {
  return (
    <nav aria-label="Loại từ vựng" className="grid grid-cols-2 gap-1 self-start rounded-xl bg-ice-sky p-1 lg:self-auto">
      {[['/tu-vung', 'Theo chủ đề', !mine], [`/tu-vung?muc=${MY_WORDS}`, 'Từ của tôi', mine]].map(([to, label, active]) => (
        <Link
          aria-current={active ? 'page' : undefined}
          className={`inline-flex min-h-11 items-center justify-center rounded-lg px-4 font-bold ${active ? 'bg-white text-ice-navy shadow-sm' : 'text-ice-muted hover:text-ice-navy'}`}
          key={to}
          to={to}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}

function TopicList({ guest }) {
  const inviteToCourse = useConsultationInvite()
  const { lessons, error, retry } = useLessons(guest)
  const rowClass = 'flex h-full w-full items-center gap-4 rounded-2xl p-4 text-left sm:p-5'

  return (
    <div className="shell pb-16">
      <PageHeader description="Chọn một chủ đề, lật thẻ cho nhớ rồi làm trắc nghiệm để tự kiểm tra." title="Từ vựng"><Tabs /></PageHeader>
      {error && <ErrorNote message={error} onRetry={retry} />}
      {!error && !lessons && <SkeletonRows />}
      {lessons?.length === 0 && (
        <StateNote action={guest && <TryInstead />} title="Chưa có chủ đề nào">Bộ từ đầu tiên đang được soạn. Bạn quay lại sau nhé.</StateNote>
      )}
      {lessons?.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lessons.map((lesson, index) => {
            const id = getVideoId(lesson)
            const title = getVideoTitle(lesson)
            const locked = guest && lesson.accessible !== true
            const count = getWordCount(lesson)
            const content = (
              <>
                <Bubble className={locked ? 'text-ice-muted' : ''} on={locked ? undefined : 'gold'} size="3rem">
                  {locked ? <Icon name="lock" size="1.25rem" /> : index + 1}
                </Bubble>
                <span className="min-w-0 flex-1">
                  <span className={`block break-words text-lg font-bold leading-snug ${locked ? 'text-ice-muted' : 'text-ice-navy'}`}>{title}</span>
                  <span className="text-ice-muted">{[count && `${count} từ`, locked && 'dành cho học viên'].filter(Boolean).join(', ')}</span>
                </span>
                <Icon className={locked ? 'text-ice-muted' : 'text-ice-navy'} name="arrowRight" />
              </>
            )
            return (
              <li key={id || title}>
                {locked
                  ? <button className={`${rowClass} bg-white/60 hover:bg-white`} onClick={() => inviteToCourse(title)} type="button">{content}</button>
                  : <Link className={`${rowClass} bg-white shadow-panel transition-transform hover:-translate-y-1`} to={`/tu-vung?bai=${encodeURIComponent(id)}`}>{content}</Link>}
              </li>
            )
          })}
        </ul>
      )}
      {guest && lessons && <CourseStrip title="Thuộc từ rồi, giờ học cách dùng trong bài đọc." />}
    </div>
  )
}

function LessonWords({ lessonId, guest }) {
  const inviteToCourse = useConsultationInvite()
  const { lessons } = useLessons(guest)
  const [state, setState] = useState({ words: null, error: '', locked: false })
  const [attempt, setAttempt] = useState(0)
  const { saveWord, saving, toast, error: saveError } = useFavoriteWords(guest)

  useEffect(() => {
    let active = true
    ;(guest ? getGuestVideoVocabularies(lessonId) : getVideoVocabularies(lessonId))
      .then((items) => { if (active) setState({ words: normalizeVideoVocabularies(items), error: '', locked: false }) })
      .catch((error) => {
        if (active) {
          setState({ words: null, locked: guest && error.response?.status === 403, error: getApiErrorMessage(error, 'Không thể tải từ vựng của bài học.') })
        }
      })
    return () => { active = false }
  }, [attempt, guest, lessonId])

  const position = lessons?.findIndex((lesson) => String(getVideoId(lesson)) === String(lessonId)) ?? -1
  const title = position >= 0 ? getVideoTitle(lessons[position]) : 'Từ vựng'
  const next = position >= 0 ? lessons.slice(position + 1).find((lesson) => !guest || lesson.accessible === true) : null
  const { words, error, locked } = state

  return (
    <div className="shell pb-16">
      <FavoriteToast notification={toast} />
      <div className="pt-4 sm:pt-6"><BackLink to="/tu-vung">Tất cả chủ đề</BackLink></div>
      <h1 className="display-3 mx-auto mb-6 mt-2 max-w-3xl">{title}</h1>
      {locked ? (
        <StateNote action={<Button onClick={() => inviteToCourse(title)}>Xem cách mở</Button>} pose="chitay" title="Chủ đề này dành cho học viên">
          Bạn vẫn học miễn phí được các chủ đề đang mở.
        </StateNote>
      ) : error ? (
        <ErrorNote message={error} onRetry={() => { setState({ words: null, error: '', locked: false }); setAttempt((value) => value + 1) }} />
      ) : !words ? (
        <div className="mx-auto max-w-3xl"><SkeletonRows className="h-96" rows={1} /></div>
      ) : words.length ? (
        <WordDeck
          nextAction={next && <Button to={`/tu-vung?bai=${encodeURIComponent(getVideoId(next))}`} variant="navy">Học {getVideoTitle(next)}</Button>}
          onSave={saveWord}
          saveError={saveError}
          saving={saving}
          words={words}
        />
      ) : (
        <StateNote title="Bài học này chưa có từ vựng" />
      )}
    </div>
  )
}

function MyWords({ guest }) {
  const inviteToCourse = useConsultationInvite()
  const [deck, setDeck] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [query, setQuery] = useState('')
  const [practicing, setPracticing] = useState(false)
  const { saveWord, saving, toast, notify, error, setError } = useFavoriteWords(guest)

  useEffect(() => {
    if (guest) return undefined
    let active = true
    getFavoriteVocabularyDeck()
      .then((result) => { if (active) { setDeck(result); setLoadError('') } })
      .catch((requestError) => { if (active) setLoadError(getApiErrorMessage(requestError, 'Không thể tải danh sách từ của bạn.')) })
    return () => { active = false }
  }, [attempt, guest])

  const favorites = deck?.favorites
  const shown = useMemo(() => {
    const keyword = query.trim().toLocaleLowerCase('vi-VN')
    return (favorites ?? []).filter((item) => !keyword || `${item.word} ${item.meaning}`.toLocaleLowerCase('vi-VN').includes(keyword))
  }, [favorites, query])

  async function addWord(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const created = await saveWord({ word: values.get('word').trim(), meaning: values.get('meaning').trim() })
    if (!created) return
    form.reset()
    form.elements.namedItem('word').focus()
    setAttempt((value) => value + 1)
  }

  async function removeWord(item) {
    setError('')
    try {
      await removeFavoriteVocabulary(item.id)
      setDeck((current) => ({ ...current, favorites: current.favorites.filter(({ id }) => id !== item.id) }))
      notify(item.word, 'removed')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Không thể xóa từ này. Vui lòng thử lại.'))
    }
  }

  if (practicing && favorites?.length) {
    return (
      <div className="shell pb-16">
        <div className="pt-4 sm:pt-6">
          <button className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 font-semibold text-ice-navy hover:text-ice-blue" onClick={() => setPracticing(false)} type="button">
            <Icon name="arrowLeft" /> Danh sách từ của tôi
          </button>
        </div>
        <h1 className="display-3 mx-auto mb-6 mt-2 max-w-3xl">Ôn từ của tôi</h1>
        <WordDeck quizOptions={deck.quizOptions.length > 1 ? deck.quizOptions : favorites} words={favorites} />
      </div>
    )
  }

  return (
    <div className="shell pb-16">
      <FavoriteToast notification={toast} />
      <PageHeader description="Gặp từ lạ ở đâu cũng lưu về đây, rảnh vài phút là mở ra ôn." title="Từ của tôi"><Tabs mine /></PageHeader>
      {guest ? (
        <StateNote
          action={<><Button onClick={() => inviteToCourse('Từ của tôi')}>Xem cách mở</Button><Button to="/tu-vung" variant="white">Học theo chủ đề</Button></>}
          pose="chitay"
          title="Danh sách từ riêng dành cho học viên"
        >
          Học viên lưu được từ trong mọi bài học, bài đọc và tự thêm từ của mình.
        </StateNote>
      ) : (
        <div className="grid items-start gap-6 *:min-w-0 lg:grid-cols-[20rem_1fr] lg:gap-10">
          <form className="panel p-5 sm:p-6 lg:sticky lg:top-24" onSubmit={addWord}>
            <h2 className="text-xl font-bold">Thêm từ mới</h2>
            <label className="mt-4 block">
              <span className="mb-2 block font-bold text-ice-navy">Từ tiếng Anh</span>
              <input autoCapitalize="none" autoComplete="off" className="field" maxLength={100} name="word" required spellCheck="false" />
            </label>
            <label className="mt-4 block">
              <span className="mb-2 block font-bold text-ice-navy">Nghĩa tiếng Việt</span>
              <input autoComplete="off" className="field" name="meaning" required />
            </label>
            {error && <p className="mt-4 rounded-xl bg-ice-wrong-soft px-4 py-3 font-medium text-ice-wrong" role="alert">{error}</p>}
            <Button className="mt-5 w-full" disabled={saving} type="submit"><Icon name="plus" /> {saving ? 'Đang lưu...' : 'Thêm vào danh sách'}</Button>
          </form>
          <div aria-live="polite">
            {loadError && <ErrorNote message={loadError} onRetry={() => { setLoadError(''); setAttempt((value) => value + 1) }} />}
            {!loadError && !favorites && <SkeletonRows rows={4} />}
            {favorites?.length === 0 && (
              <StateNote title="Danh sách đang trống">Thêm từ ở đây, hoặc bấm “Lưu từ” khi đang học một chủ đề.</StateNote>
            )}
            {favorites?.length > 0 && (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <SearchField className="min-w-52 flex-1" label="Tìm trong từ của tôi" onChange={setQuery} placeholder="Tìm từ hoặc nghĩa" value={query} />
                  <Button onClick={() => setPracticing(true)}>Ôn {favorites.length} từ này</Button>
                </div>
                <ul className="mt-4 grid gap-px overflow-hidden rounded-2xl bg-ice-line shadow-panel">
                  {shown.map((item) => (
                    <li className="flex items-center gap-3 bg-white py-3 pl-5 pr-3" key={item.id}>
                      <p className="min-w-0 flex-1 break-words"><strong className="text-ice-navy" lang="en">{item.word}</strong><br />{item.meaning}</p>
                      <button aria-label={`Xóa ${item.word}`} className="grid size-11 shrink-0 place-items-center rounded-full text-ice-muted hover:bg-ice-wrong-soft hover:text-ice-wrong" onClick={() => removeWord(item)} type="button">
                        <Icon name="close" />
                      </button>
                    </li>
                  ))}
                </ul>
                {!shown.length && <p className="mt-4 text-ice-muted">Không có từ nào khớp với “{query}”.</p>}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export function VocabularyPage() {
  const guest = useGuestMode()
  const location = useLocation()
  const [params] = useSearchParams()
  const lessonId = params.get('bai') || location.state?.videoId

  if (params.get('muc') === MY_WORDS) return <MyWords guest={guest} key={String(guest)} />
  if (lessonId) return <LessonWords guest={guest} key={`${guest}:${lessonId}`} lessonId={lessonId} />
  return <TopicList guest={guest} key={String(guest)} />
}
