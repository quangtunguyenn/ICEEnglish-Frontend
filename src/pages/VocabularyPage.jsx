import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useConsultationInvite } from '../components/ConsultationInvite'
import { ClimbHome } from '../components/climb/ClimbHome'
import { CourseStrip } from '../components/CourseStrip'
import { FavoriteToast } from '../components/FavoriteToast'
import { Icon } from '../components/Icon'
import { KeepProgress } from '../components/study/StudyBits'
import { BackLink, Bubble, Button, ErrorNote, PageHeader, SearchField, SkeletonRows, StateNote } from '../components/ui'
import { WordDeck } from '../components/vocabulary/WordDeck'
import { TOPIC_GROUPS, TOTAL_WORDS } from '../content/vocabulary/topics'
import { useGuestMode } from '../hooks/useGuestMode'
import { useSaveWords } from '../hooks/useSaveWords'
import { useStudy } from '../hooks/useStudy'
import {
  getApiErrorMessage,
  getGuestVideos,
  getGuestVideoVocabularies,
  getVideoTitles,
  getVideoVocabularies,
} from '../services/api'
import { fillBook } from '../study/book'
import { getStats, KNOWN_STAGE, liveEntries } from '../study/srs'
import { getItemTopic } from '../study/topicNumbers'
import { freeFirst } from '../utils/freeFirst'
import { speak } from '../utils/speech'
import { getVideoId, getVideoTitle, sortVideoTitles } from '../utils/videoTitles'
import { normalizeVideoVocabularies } from '../utils/videoVocabulary'

const MY_WORDS = 'cua-toi'
const TOPICS_PATH = '/tu-vung/chu-de'
const getWordCount = (lesson) => lesson?.vocabulary_count ?? lesson?.vocabularyCount

/** Bài học có từ vựng; API cũ chưa trả số từ thì chỉ đoán được theo loại bài. */
function hasWords(lesson) {
  const count = getWordCount(lesson)
  if (count != null) return count > 0
  const type = lesson?.type ?? lesson?.videoType ?? lesson?.video_type
  return !type || String(type).toLowerCase() === 'lecture'
}

function useLessons(guest) {
  const [lessons, setLessons] = useState(null)
  useEffect(() => {
    let active = true
    ;(guest ? getGuestVideos() : getVideoTitles())
      .then((items) => { if (active) setLessons(freeFirst(sortVideoTitles(items.filter(hasWords)), guest)) })
      .catch(() => { /* Kho từ theo chủ đề vẫn học được, nên thiếu danh sách bài học thì thôi. */ })
    return () => { active = false }
  }, [guest])
  return lessons
}

function Tabs({ active = 'leo' }) {
  return (
    <nav aria-label="Loại từ vựng" className="flex gap-1 self-start rounded-xl bg-ice-sky p-1 lg:self-auto">
      {[['/tu-vung', 'Leo núi', 'leo'], [TOPICS_PATH, 'Chủ đề', 'chu-de'], [`/tu-vung?muc=${MY_WORDS}`, 'Từ của em', 'cua-toi']].map(([to, label, id]) => (
        <Link
          aria-current={active === id ? 'page' : undefined}
          className={`inline-flex min-h-11 items-center justify-center rounded-lg px-4 font-bold max-sm:px-3.5 ${active === id ? 'bg-white text-ice-navy shadow-sm' : 'text-ice-muted hover:text-ice-navy'}`}
          key={to}
          to={to}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}

/** Có từ tới hạn thì nhắc ngay đầu trang. */
function DueStrip({ words }) {
  const { due } = getStats(words)
  if (!due) return null
  return (
    <Link className="mb-8 flex items-center gap-4 rounded-2xl bg-ice-gold p-4 text-ice-navy transition-transform hover:-translate-y-0.5 sm:px-6" to="/on-tap">
      <Icon name="refresh" size="1.6rem" />
      <span className="min-w-0 flex-1"><strong className="text-lg">{due} từ đang chờ em ôn</strong><span className="block leading-snug">Ôn bây giờ là đúng lúc nhất để nhớ lâu.</span></span>
      <Icon name="arrowRight" />
    </Link>
  )
}

function TopicCard({ topic, saved }) {
  return (
    <Link className="panel group flex h-full flex-col p-5 transition-transform hover:-translate-y-1" to={`/tu-vung/${topic.id}`}>
      <span className="flex items-start justify-between gap-3">
        <span className="text-lg font-bold leading-snug text-ice-navy">{topic.title}</span>
        <span className="shrink-0 rounded-lg bg-ice-sky px-2 py-0.5 text-sm font-bold tabular-nums text-ice-navy">{topic.count} từ</span>
      </span>
      <span className="mt-0.5 text-sm text-ice-muted" lang="en">{topic.english}</span>
      <span className="mt-3 leading-snug" lang="en">{topic.sample}</span>
      {saved > 0 && (
        <span className="mt-auto block pt-4">
          <span aria-hidden="true" className="block h-2 overflow-hidden rounded-full bg-ice-sky"><span className="block h-full rounded-full bg-ice-gold" style={{ width: `${Math.min(100, (saved / topic.count) * 100)}%` }} /></span>
          <span className="mt-1.5 block text-sm font-semibold text-ice-muted">Đã lưu {saved}/{topic.count}</span>
        </span>
      )}
    </Link>
  )
}

function LessonLists({ guest }) {
  const inviteToCourse = useConsultationInvite()
  const lessons = useLessons(guest)
  if (!lessons?.length) return null
  const rowClass = 'flex h-full w-full items-center gap-4 rounded-2xl p-4 text-left sm:p-5'
  return (
    <section aria-labelledby="lesson-words-title" className="mt-12">
      <h2 className="display-3" id="lesson-words-title">Từ vựng theo bài học của lớp</h2>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {lessons.map((lesson) => {
          const id = getVideoId(lesson)
          const title = getVideoTitle(lesson)
          const locked = guest && lesson.accessible !== true
          const count = getWordCount(lesson)
          const content = (
            <>
              <Bubble className={locked ? 'text-ice-muted' : ''} on={locked ? undefined : 'gold'} size="3rem"><Icon name={locked ? 'lock' : 'cards'} size="1.25rem" /></Bubble>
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
    </section>
  )
}

/** Kho từ xếp theo chủ đề, cho em nào muốn học đúng bài trên lớp. */
export function TopicListPage() {
  const guest = useGuestMode()
  const { words } = useStudy()
  const savedByTopic = useMemo(() => {
    const counts = {}
    for (const [, item] of liveEntries(words)) counts[getItemTopic(item)] = (counts[getItemTopic(item)] ?? 0) + 1
    return counts
  }, [words])

  return (
    <div className="shell pb-16">
      <PageHeader
        description={`${TOTAL_WORDS.toLocaleString('vi-VN')} từ và cụm từ hay gặp trong đề, có phát âm, ví dụ và lịch nhắc ôn. Miễn phí toàn bộ.`}
        title="Từ vựng theo chủ đề"
      >
        <Tabs active="chu-de" />
      </PageHeader>
      <DueStrip words={words} />
      {TOPIC_GROUPS.map((group, index) => (
        <section aria-labelledby={`topic-group-${index}`} className={index ? 'mt-12' : ''} key={group.title}>
          <h2 className="display-3" id={`topic-group-${index}`}>{group.title}</h2>
          <p className="mt-1 max-w-2xl leading-relaxed text-ice-muted">{group.description}</p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {group.topics.map((topic) => <li key={topic.id}><TopicCard saved={savedByTopic[topic.id] ?? 0} topic={topic} /></li>)}
          </ul>
        </section>
      ))}
      <LessonLists guest={guest} key={String(guest)} />
      {guest && <CourseStrip title="Thuộc từ rồi, giờ học cách dùng trong bài thi." />}
    </div>
  )
}

function LessonWords({ lessonId, guest }) {
  const inviteToCourse = useConsultationInvite()
  const lessons = useLessons(guest)
  const [state, setState] = useState({ words: null, error: '', locked: false })
  const [attempt, setAttempt] = useState(0)
  const position = lessons?.findIndex((lesson) => String(getVideoId(lesson)) === String(lessonId)) ?? -1
  const title = position >= 0 ? getVideoTitle(lessons[position]) : 'Từ vựng'
  const { toast, isSaved, toggle } = useSaveWords(title)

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

  const next = position >= 0 ? lessons.slice(position + 1).find((lesson) => !guest || lesson.accessible === true) : null
  const { words, error, locked } = state

  return (
    <div className="shell pb-16">
      <FavoriteToast notification={toast} />
      <div className="pt-4 sm:pt-6"><BackLink to={TOPICS_PATH}>Tất cả chủ đề</BackLink></div>
      <h1 className="display-3 mx-auto mb-6 mt-2 max-w-3xl">{title}</h1>
      {locked ? (
        <StateNote action={<Button onClick={() => inviteToCourse(title)}>Xem cách mở</Button>} pose="chitay" title="Chủ đề này dành cho học viên">
          Kho từ vựng theo chủ đề vẫn mở miễn phí cho em.
        </StateNote>
      ) : error ? (
        <ErrorNote message={error} onRetry={() => { setState({ words: null, error: '', locked: false }); setAttempt((value) => value + 1) }} />
      ) : !words ? (
        <div className="mx-auto max-w-3xl"><SkeletonRows className="h-96" rows={1} /></div>
      ) : words.length ? (
        <WordDeck
          isSaved={isSaved}
          nextAction={next && <Button to={`/tu-vung?bai=${encodeURIComponent(getVideoId(next))}`} variant="navy">Học {getVideoTitle(next)}</Button>}
          onSave={toggle}
          words={words}
        />
      ) : (
        <StateNote title="Bài học này chưa có từ vựng" />
      )}
    </div>
  )
}

const FILTERS = [
  ['all', 'Tất cả', () => true],
  ['learning', 'Đang học', (item) => (item.s ?? 0) < KNOWN_STAGE],
  ['known', 'Đã nhớ chắc', (item) => (item.s ?? 0) >= KNOWN_STAGE],
]

/** Mức nhớ của một từ: càng nhiều vạch vàng càng nhớ lâu. */
function StageBar({ stage }) {
  return (
    <span className="flex gap-0.5" title={`Mức nhớ ${stage}/6`}>
      {Array.from({ length: 6 }, (_, index) => <span aria-hidden="true" className={`h-3.5 w-1.5 rounded-full ${index < stage ? 'bg-ice-gold' : 'bg-ice-line'}`} key={index} />)}
      <span className="sr-only">Mức nhớ {stage} trên 6</span>
    </span>
  )
}

/** Sổ từ có đủ chữ. Từ học khi leo núi chỉ lưu lịch ôn nên cần tải thêm nghĩa. */
function useFullBook(stored) {
  const [full, setFull] = useState({})
  useEffect(() => {
    let active = true
    fillBook(stored).then((items) => { if (active) setFull(items) }).catch(() => { /* Mất mạng thì hiện những từ đã có chữ. */ })
    return () => { active = false }
  }, [stored])
  return useMemo(() => Object.fromEntries(liveEntries(stored).flatMap(([key, item]) => {
    if (item.m) return [[key, item]]
    return full[key] ? [[key, { ...full[key], ...item }]] : []
  })), [full, stored])
}

function MyWords() {
  const { words: stored } = useStudy()
  const words = useFullBook(stored)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [limit, setLimit] = useState(60)
  const { toast, isSaved, toggle, saveAll } = useSaveWords('Tự thêm')
  const [message, setMessage] = useState('')
  const stats = getStats(stored)

  const shown = useMemo(() => {
    const keyword = query.trim().toLocaleLowerCase('vi-VN')
    const matches = FILTERS.find(([id]) => id === filter)[2]
    return liveEntries(words)
      .filter(([, item]) => matches(item) && (!keyword || `${item.w} ${item.m}`.toLocaleLowerCase('vi-VN').includes(keyword)))
      .sort(([, a], [, b]) => (b.add ?? 0) - (a.add ?? 0))
  }, [filter, query, words])

  function addWord(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const word = { word: values.get('word').trim(), meaning: values.get('meaning').trim() }
    if (!word.word || !word.meaning) return
    if (isSaved(word)) {
      setMessage(`“${word.word}” đã có trong sổ của em rồi.`)
      return
    }
    saveAll([word])
    setMessage('')
    form.reset()
    form.elements.namedItem('word').focus()
  }

  return (
    <div className="shell pb-16">
      <FavoriteToast notification={toast} />
      <PageHeader description="Từ em học khi leo núi, lưu ở bài đọc và sau mỗi đề đều nằm ở đây." title="Từ của em"><Tabs active="cua-toi" /></PageHeader>
      <div className="grid items-start gap-6 *:min-w-0 lg:grid-cols-[20rem_1fr] lg:gap-10">
        <form className="panel p-5 sm:p-6 lg:sticky lg:top-24" onSubmit={addWord}>
          <h2 className="text-xl font-bold">Thêm từ mới</h2>
          <label className="mt-4 block">
            <span className="mb-2 block font-bold text-ice-navy">Từ tiếng Anh</span>
            <input autoCapitalize="none" autoComplete="off" className="field" maxLength={100} name="word" required spellCheck="false" />
          </label>
          <label className="mt-4 block">
            <span className="mb-2 block font-bold text-ice-navy">Nghĩa tiếng Việt</span>
            <input autoComplete="off" className="field" maxLength={200} name="meaning" required />
          </label>
          {message && <p className="mt-4 rounded-xl bg-ice-gold-100 px-4 py-3 font-medium text-ice-gold-800" role="alert">{message}</p>}
          <Button className="mt-5 w-full" type="submit"><Icon name="plus" /> Thêm vào sổ</Button>
        </form>
        <div>
          {stats.total === 0 ? (
            <StateNote action={<><Button to="/tu-vung">Leo màn đầu tiên</Button><Button to={TOPICS_PATH} variant="white">Chọn chủ đề</Button></>} title="Sổ từ đang trống">Học một màn, lưu từ ở một chủ đề, hoặc tự thêm từ em gặp ở lớp.</StateNote>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <SearchField className="min-w-52 flex-1" label="Tìm trong từ của tôi" onChange={setQuery} placeholder="Tìm từ hoặc nghĩa" value={query} />
                <Button to="/on-tap">{stats.due ? `Ôn ${stats.due} từ` : 'Vào ôn tập'}</Button>
              </div>
              <div aria-label="Lọc theo mức nhớ" className="mt-4 flex flex-wrap gap-2" role="group">
                {FILTERS.map(([id, label, matches]) => (
                  <button aria-pressed={filter === id} className={`min-h-11 rounded-xl px-4 font-bold ${filter === id ? 'bg-ice-navy text-white' : 'bg-ice-sky text-ice-navy hover:bg-ice-line'}`} key={id} onClick={() => setFilter(id)} type="button">
                    {label} {liveEntries(words).filter(([, item]) => matches(item)).length}
                  </button>
                ))}
              </div>
              <ul className="mt-4 grid gap-px overflow-hidden rounded-2xl bg-ice-line shadow-panel">
                {shown.slice(0, limit).map(([key, item]) => (
                  <li className="flex items-center gap-2 bg-white py-3 pl-2 pr-3 sm:gap-3" key={key}>
                    <button aria-label={`Nghe phát âm từ ${item.w}`} className="grid size-11 shrink-0 place-items-center rounded-full text-ice-blue hover:bg-ice-sky" onClick={() => speak(item.w)} type="button"><Icon name="sound" /></button>
                    <p className="min-w-0 flex-1 break-words"><strong className="text-ice-navy" lang="en">{item.w}</strong> {item.p && <span className="text-ice-muted max-sm:hidden">{item.p}</span>}<br />{item.m}</p>
                    <StageBar stage={item.s ?? 0} />
                    <button aria-label={`Xóa ${item.w}`} className="grid size-11 shrink-0 place-items-center rounded-full text-ice-muted hover:bg-ice-wrong-soft hover:text-ice-wrong" onClick={() => toggle({ word: item.w })} type="button">
                      <Icon name="close" />
                    </button>
                  </li>
                ))}
              </ul>
              {!shown.length && <p className="mt-4 text-ice-muted">Không có từ nào khớp.</p>}
              {shown.length > limit && <button className="link mt-3 min-h-11" onClick={() => setLimit(limit + 100)} type="button">Xem thêm {shown.length - limit} từ</button>}
              <div className="mt-6"><KeepProgress title={`Giữ ${stats.total} từ này`} /></div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export function VocabularyPage() {
  const guest = useGuestMode()
  const location = useLocation()
  const [params] = useSearchParams()
  const lessonId = params.get('bai') || location.state?.videoId

  if (params.get('muc') === MY_WORDS) return <MyWords />
  if (lessonId) return <LessonWords guest={guest} key={`${guest}:${lessonId}`} lessonId={lessonId} />
  return (
    <div className="shell pb-16">
      <div className="flex flex-wrap justify-end pb-4 pt-5 sm:pt-7"><Tabs /></div>
      <ClimbHome />
      {guest && <div className="mt-12"><CourseStrip title="Thuộc từ rồi, giờ học cách dùng trong bài thi." /></div>}
    </div>
  )
}
