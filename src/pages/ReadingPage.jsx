import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useConsultationInvite } from '../components/ConsultationInvite'
import { CourseStrip } from '../components/CourseStrip'
import { ExamPager } from '../components/ExamListControls'
import { FavoriteToast } from '../components/FavoriteToast'
import { Icon } from '../components/Icon'
import { ReadingCover } from '../components/ReadingCover'
import { TryInstead } from '../components/TryInstead'
import { BackLink, Bubble, Button, ErrorNote, PageHeader, SearchField, SkeletonRows, StateNote } from '../components/ui'
import { WordDeck } from '../components/vocabulary/WordDeck'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { useFavoriteWords } from '../hooks/useFavoriteWords'
import { useGuestMode } from '../hooks/useGuestMode'
import {
  answerReadingQuestion,
  getApiErrorMessage,
  getReadingBlog,
  getReadingBlogs,
  getReadingTopics,
  getReadingVocabularies,
} from '../services/api'
import { updatePageSeo } from '../utils/seo'
import { freeFirst } from '../utils/freeFirst'
import { normalizeVideoVocabularies } from '../utils/videoVocabulary'

const PAGE_SIZE = 12

const SKILLS = {
  SKIMMING: 'Tìm ý chính',
  SCANNING: 'Tìm thông tin',
  INFERENCE: 'Suy luận',
  VOCABULARY_IN_CONTEXT: 'Đoán nghĩa từ',
  REFERENCE: 'Từ thay thế',
}

const DIFFICULTIES = { EASY: 'Dễ', MEDIUM: 'Vừa', HARD: 'Khó' }

const CONTENT_TYPES = { ARTICLE: 'Bài báo', MAGAZINE: 'Tạp chí', STORY: 'Câu chuyện', PASSAGE: 'Bài đọc' }

const scrollBehavior = () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth')
const readingPath = (id, suffix = '') => `/doc-hieu/${encodeURIComponent(id)}${suffix}`

/* ───────────── Danh sách bài đọc ───────────── */

export function ReadingListPage() {
  const guest = useGuestMode()
  return <ReadingList guest={guest} key={String(guest)} />
}

function ReadingCard({ blog, locked, onLockedClick }) {
  const meta = [
    CONTENT_TYPES[blog.contentType],
    blog.estimatedReadingMinutes && `${blog.estimatedReadingMinutes} phút đọc`,
    DIFFICULTIES[blog.difficulty],
  ].filter(Boolean)
  const content = (
    <>
      <ReadingCover className="aspect-[16/9] w-full" url={blog.coverImageUrl} />
      <span className="flex flex-1 flex-col p-5 sm:p-6">
        {blog.topic?.name && <span className={`font-semibold ${locked ? 'text-ice-muted' : 'text-ice-blue'}`}>{blog.topic.name}</span>}
        <span className={`mt-1 block break-words text-xl font-bold leading-snug ${locked ? 'text-ice-muted' : 'text-ice-navy'}`}>{blog.title}</span>
        {blog.summary && <span className="mt-2 line-clamp-3 leading-relaxed">{blog.summary}</span>}
        <span className="mt-auto flex items-center justify-between gap-3 pt-5 text-ice-muted">
          <span>{locked ? 'Dành cho học viên' : meta.join(', ')}</span>
          <Icon className={locked ? '' : 'text-ice-navy'} name={locked ? 'lock' : 'arrowRight'} />
        </span>
      </span>
    </>
  )
  const className = 'flex h-full w-full flex-col overflow-hidden rounded-3xl text-left'
  return locked
    ? <button className={`${className} bg-white/60 hover:bg-white`} onClick={() => onLockedClick(blog.title)} type="button">{content}</button>
    : <Link className={`${className} bg-white shadow-panel transition-transform hover:-translate-y-1`} to={readingPath(blog.id)}>{content}</Link>
}

function ReadingList({ guest }) {
  const inviteToCourse = useConsultationInvite()
  const [keyword, setKeyword] = useState('')
  const [topic, setTopic] = useState('')
  const [contentType, setContentType] = useState('')
  const [page, setPage] = useState(0)
  const [topics, setTopics] = useState([])
  const [state, setState] = useState({ key: '', result: null, error: '' })
  const [attempt, setAttempt] = useState(0)
  const search = useDebouncedValue(keyword.trim(), 350)
  const requestKey = JSON.stringify([search, topic, contentType, page, attempt])
  const loading = state.key !== requestKey
  const { result, error } = state
  const filtered = Boolean(search || topic || contentType)

  useEffect(() => {
    let active = true
    getReadingTopics(guest)
      .then((items) => { if (active && Array.isArray(items)) setTopics(items) })
      .catch(() => { /* Không có chủ đề thì chỉ ẩn bộ lọc, danh sách vẫn dùng được. */ })
    return () => { active = false }
  }, [guest])

  useEffect(() => {
    let active = true
    const query = { page, size: PAGE_SIZE }
    if (search) query.keyword = search
    if (topic) query.topic = topic
    if (contentType) query.contentType = contentType
    getReadingBlogs(guest, query)
      .then((data) => {
        if (!Array.isArray(data?.items)) throw new Error('Không thể tải thư viện đọc hiểu lúc này. Vui lòng thử lại.')
        if (active) setState({ key: requestKey, result: { ...data, items: freeFirst(data.items, guest) }, error: '' })
      })
      .catch((requestError) => {
        if (active) setState({ key: requestKey, result: null, error: getApiErrorMessage(requestError, 'Không thể tải thư viện đọc hiểu.') })
      })
    return () => { active = false }
  }, [contentType, guest, page, requestKey, search, topic])

  const change = (setter) => (value) => { setter(value); setPage(0) }
  const clearFilters = () => { setKeyword(''); setTopic(''); setContentType(''); setPage(0) }

  return (
    <div className="shell pb-16">
      <PageHeader description="Đọc một bài ngắn, trả lời câu hỏi và biết ngay vì sao đúng, vì sao sai." title="Đọc hiểu" />
      {(filtered || keyword || (result?.totalElements ?? 0) > 4) && (
        <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <SearchField label="Tìm bài đọc" onChange={change(setKeyword)} placeholder="Tìm theo tên bài" value={keyword} />
          {topics.length > 1 && (
            <select aria-label="Chủ đề" className="field sm:w-56" onChange={(event) => change(setTopic)(event.target.value)} value={topic}>
              <option value="">Mọi chủ đề</option>
              {topics.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
            </select>
          )}
          <select aria-label="Loại bài" className="field sm:w-44" onChange={(event) => change(setContentType)(event.target.value)} value={contentType}>
            <option value="">Mọi loại bài</option>
            {Object.entries(CONTENT_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      )}
      <div aria-busy={loading}>
        {error && <ErrorNote message={error} onRetry={() => setAttempt((value) => value + 1)} />}
        {!error && !result && <SkeletonRows className="h-40" rows={3} />}
        {!error && result?.items.length === 0 && (
          filtered
            ? <StateNote action={<Button onClick={clearFilters} variant="navy">Xóa bộ lọc</Button>} title="Không có bài nào khớp" />
            : <StateNote action={guest && <TryInstead />} title="Chưa có bài đọc nào">Bài đầu tiên đang được soạn. Bạn quay lại sau nhé.</StateNote>
        )}
        {!error && result?.items.length > 0 && (
          <ul className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 ${loading ? 'pointer-events-none opacity-50' : ''}`}>
            {result.items.map((blog) => (
              <li key={blog.id}><ReadingCard blog={blog} locked={guest && !blog.accessible} onLockedClick={inviteToCourse} /></li>
            ))}
          </ul>
        )}
      </div>
      {result && (
        <ExamPager
          loading={loading}
          onPageChange={(next) => { setPage(next); window.scrollTo({ top: 0, behavior: 'instant' }) }}
          page={page}
          totalPages={result.totalPages}
        />
      )}
      {guest && result && <CourseStrip title="Đọc hiểu chiếm gần nửa đề. Học cách đọc, đừng đọc hú họa." />}
    </div>
  )
}

/* ───────────── Một bài đọc kèm câu hỏi ───────────── */

export function ReadingDetailPage() {
  const { blogId } = useParams()
  const guest = useGuestMode()
  return <ReadingDetail blogId={blogId} guest={guest} key={`${guest}-${blogId}`} />
}

function Passage({ blocks, highlightId, sourceName }) {
  const [translated, setTranslated] = useState({})
  return (
    <article aria-label="Bài đọc" className="sheet px-5 py-6 sm:px-9 sm:py-9 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7.5rem)] lg:overflow-y-auto">
      {blocks.map((block, index) => (
        <section
          className={`-mx-3 scroll-mt-24 rounded-xl px-3 py-2 outline-none transition-colors duration-500 ${highlightId === block.id ? 'bg-ice-gold-200' : ''}`}
          id={`passage-${block.id}`}
          key={block.id}
          tabIndex={-1}
        >
          <p className="whitespace-pre-wrap font-paper text-[1.15rem] leading-[1.8] text-[#17171c]" lang="en">
            <span className="mr-2 select-none text-ice-muted">[{index + 1}]</span>{block.text}
          </p>
          {block.translation && (
            <>
              <button
                aria-expanded={Boolean(translated[block.id])}
                className="link min-h-11 text-[0.95rem]"
                onClick={() => setTranslated((current) => ({ ...current, [block.id]: !current[block.id] }))}
                type="button"
              >
                {translated[block.id] ? 'Ẩn bản dịch' : 'Xem bản dịch'}
              </button>
              {translated[block.id] && <p className="animate-fade mb-3 whitespace-pre-wrap rounded-xl bg-ice-sky px-4 py-3 leading-relaxed text-ice-text">{block.translation}</p>}
            </>
          )}
        </section>
      ))}
      {sourceName && <p className="mt-4 border-t border-ice-line pt-4 text-ice-muted">Nguồn: {sourceName}</p>}
    </article>
  )
}

function ReadingQuestion({ question, number, result, pending, error, disabled, blocks, onAnswer, onShowEvidence }) {
  return (
    <section className="panel scroll-mt-24 p-5 sm:p-7" id={`question-${question.id}`}>
      <p className="font-semibold text-ice-blue">{SKILLS[question.skillType] || question.skillType}</p>
      <h3 className="mt-1 text-lg font-bold leading-relaxed">Câu {number}. {question.content}</h3>
      <div className="mt-3 grid gap-1">
        {question.answers.map((option) => {
          const picked = result?.selectedOption === option.optionKey
          const tone = picked ? (result.isCorrect ? 'right' : 'wrong') : undefined
          return (
            <button
              aria-pressed={picked}
              className={`flex items-start gap-3.5 rounded-xl px-2 py-2 text-left leading-relaxed transition-colors disabled:opacity-60 ${
                { right: 'bg-ice-right-soft', wrong: 'bg-ice-wrong-soft' }[tone] ?? 'hover:bg-ice-gold-100'
              }`}
              disabled={disabled || pending}
              key={option.id}
              onClick={() => onAnswer(option.optionKey)}
              type="button"
            >
              <Bubble on={tone} size="2.1rem">{option.optionKey}</Bubble>
              <span className="min-w-0 pt-1">{option.content}</span>
            </button>
          )
        })}
      </div>
      <div aria-live="polite">
        {pending && <p className="mt-3 text-ice-muted">Đang chấm...</p>}
        {error && <p className="mt-3 font-medium text-ice-wrong" role="alert">{error}</p>}
        {result && !pending && (
          <div className="animate-fade mt-4 rounded-2xl bg-ice-mist p-4 leading-relaxed sm:p-5">
            <p className={`font-bold ${result.isCorrect ? 'text-ice-right' : 'text-ice-wrong'}`}>{result.isCorrect ? 'Chính xác!' : 'Chưa đúng, bạn chọn lại nhé.'}</p>
            {result.optionExplanation && <p className="mt-1.5">{result.optionExplanation}</p>}
            {result.questionExplanation && <p className="mt-1.5">{result.questionExplanation}</p>}
            {result.evidenceBlockIds?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {result.evidenceBlockIds.map((id) => {
                  const position = blocks.findIndex((block) => block.id === id)
                  if (position < 0) return null
                  return <Button key={id} onClick={() => onShowEvidence(id)} size="sm" variant="white">Xem đoạn [{position + 1}]</Button>
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

function ReadingDetail({ blogId, guest }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [feedback, setFeedback] = useState({})
  const [pending, setPending] = useState({})
  const [questionErrors, setQuestionErrors] = useState({})
  const [highlightId, setHighlightId] = useState('')
  const [returnTo, setReturnTo] = useState(null)
  const generation = useRef(0)
  const highlightTimer = useRef(0)

  useEffect(() => {
    if (!data?.blog) return
    updatePageSeo(readingPath(blogId), {
      title: `${data.blog.title} | ICE English`,
      description: data.blog.summary || `Đọc bài ${data.blog.title} và luyện đọc hiểu tiếng Anh cùng ICE English.`,
      indexable: guest,
      type: 'article',
    })
  }, [blogId, data, guest])

  useEffect(() => {
    let active = true
    getReadingBlog(guest, blogId)
      .then((result) => {
        if (!result?.blog || !Array.isArray(result.passageBlocks) || !Array.isArray(result.questions)) {
          throw new Error('Không thể mở bài đọc này lúc này. Vui lòng thử lại.')
        }
        if (active) setData(result)
      })
      .catch((requestError) => {
        if (active) setError(getApiErrorMessage(requestError, 'Không thể tải bài đọc. Bài có thể không còn mở cho bạn.'))
      })
    return () => { active = false; generation.current += 1 }
  }, [guest, blogId, reload])

  useEffect(() => () => clearTimeout(highlightTimer.current), [])

  async function answer(questionId, option) {
    const requestGeneration = generation.current
    setPending((current) => ({ ...current, [questionId]: true }))
    setQuestionErrors((current) => ({ ...current, [questionId]: '' }))
    try {
      const result = await answerReadingQuestion(guest, blogId, questionId, { revision: data.revision, selectedOption: option })
      if (requestGeneration !== generation.current) return
      setFeedback((current) => ({ ...current, [questionId]: result }))
    } catch (requestError) {
      if (requestGeneration !== generation.current) return
      if (requestError.response?.status === 409) {
        generation.current += 1
        setPending({})
        setError('Bài đọc vừa được cập nhật. Bạn tải lại để làm tiếp nhé.')
      } else {
        setQuestionErrors((current) => ({ ...current, [questionId]: getApiErrorMessage(requestError, 'Không thể kiểm tra đáp án. Vui lòng thử lại.') }))
      }
    } finally {
      if (requestGeneration === generation.current) setPending((current) => ({ ...current, [questionId]: false }))
    }
  }

  function reloadArticle() {
    generation.current += 1
    setData(null)
    setError('')
    setFeedback({})
    setPending({})
    setQuestionErrors({})
    setReturnTo(null)
    setReload((value) => value + 1)
  }

  function showEvidence(blockId, question) {
    const element = document.getElementById(`passage-${blockId}`)
    if (!element) return
    element.scrollIntoView({ behavior: scrollBehavior(), block: 'center' })
    element.focus({ preventScroll: true })
    setHighlightId(blockId)
    setReturnTo(question)
    clearTimeout(highlightTimer.current)
    highlightTimer.current = setTimeout(() => setHighlightId(''), 3200)
  }

  function scrollToQuestion(id) {
    document.getElementById(`question-${id}`)?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
    setReturnTo(null)
  }

  const questions = data?.questions ?? []
  const correct = Object.values(feedback).filter((item) => item.isCorrect).length
  const done = questions.length > 0 && correct === questions.length

  return (
    <div className="shell pb-16">
      <div className="pt-4 sm:pt-6"><BackLink to="/doc-hieu">Tất cả bài đọc</BackLink></div>
      {error && <div className="mt-4"><ErrorNote message={error} onRetry={reloadArticle} /></div>}
      {!data && !error && <div className="mt-6"><SkeletonRows className="h-64" rows={2} /></div>}
      {data && (
        <>
          <header className="mb-6 mt-2 max-w-3xl">
            <h1 className="display-3">{data.blog.title}</h1>
            <p className="mt-2 text-ice-muted">
              {[data.blog.topic?.name, data.blog.estimatedReadingMinutes && `${data.blog.estimatedReadingMinutes} phút đọc`, questions.length && `${questions.length} câu hỏi`].filter(Boolean).join(', ')}
            </p>
          </header>
          <div className="grid items-start gap-6 *:min-w-0 lg:grid-cols-[1.08fr_1fr] lg:gap-10">
            <div className="contents">
              <Passage blocks={data.passageBlocks} highlightId={highlightId} sourceName={data.sourceName} />
            </div>
            <div className="grid gap-5 *:min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-xl font-bold">Trả lời câu hỏi</h2>
                <div className="flex gap-2">
                  {questions.map((question, index) => (
                    <button
                      aria-label={`Tới câu ${index + 1}${feedback[question.id] ? (feedback[question.id].isCorrect ? ', đã đúng' : ', chưa đúng') : ', chưa làm'}`}
                      className="bubble"
                      data-on={feedback[question.id] ? (feedback[question.id].isCorrect ? 'right' : 'wrong') : undefined}
                      key={question.id}
                      onClick={() => scrollToQuestion(question.id)}
                      style={{ '--bubble': '2.35rem' }}
                      type="button"
                    >
                      {index + 1}
                    </button>
                  ))}
                </div>
              </div>
              {questions.map((question, index) => (
                <ReadingQuestion
                  blocks={data.passageBlocks}
                  disabled={Boolean(error)}
                  error={questionErrors[question.id]}
                  key={question.id}
                  number={index + 1}
                  onAnswer={(option) => answer(question.id, option)}
                  onShowEvidence={(blockId) => showEvidence(blockId, { id: question.id, number: index + 1 })}
                  pending={Boolean(pending[question.id])}
                  question={question}
                  result={feedback[question.id]}
                />
              ))}
              <div className="rounded-3xl bg-ice-sky p-5 sm:p-7">
                <p className="text-xl font-bold text-ice-navy">{done ? 'Đúng hết rồi! Học thêm từ mới trong bài nhé.' : 'Gặp từ lạ trong bài?'}</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Button to={readingPath(blogId, '/tu-vung')} variant={done ? 'gold' : 'navy'}>Học từ vựng của bài</Button>
                  <Button to="/doc-hieu" variant="white">Bài đọc khác</Button>
                </div>
              </div>
            </div>
          </div>
          {returnTo && (
            <Button className="animate-rise fixed! bottom-24 left-1/2 z-40 -translate-x-1/2 lg:hidden" onClick={() => scrollToQuestion(returnTo.id)} variant="navy">
              Về câu {returnTo.number} <Icon name="arrowDown" />
            </Button>
          )}
        </>
      )}
    </div>
  )
}

/* ───────────── Từ vựng của bài đọc ───────────── */

export function ReadingVocabularyPage() {
  const { blogId } = useParams()
  const guest = useGuestMode()
  return <ReadingVocabulary blogId={blogId} guest={guest} key={`${guest}-${blogId}`} />
}

function ReadingVocabulary({ blogId, guest }) {
  const [words, setWords] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const { saveWord, saving, toast, error: saveError } = useFavoriteWords(guest)
  const back = <Button to={readingPath(blogId)} variant="navy">Quay lại bài đọc</Button>

  useEffect(() => {
    let active = true
    getReadingVocabularies(guest, blogId)
      .then((items) => {
        if (!Array.isArray(items)) throw new Error('Không thể tải từ vựng của bài đọc lúc này. Vui lòng thử lại.')
        if (active) {
          setWords(normalizeVideoVocabularies(items.map((item) => ({
            ...item,
            exampleSentenceTranslate: item.exampleSentenceTranslate || item.exampleTranslation,
          }))))
        }
      })
      .catch((requestError) => { if (active) setError(getApiErrorMessage(requestError, 'Không thể tải từ vựng bài đọc.')) })
    return () => { active = false }
  }, [guest, blogId, attempt])

  return (
    <div className="shell pb-16">
      <FavoriteToast notification={toast} />
      <div className="pt-4 sm:pt-6"><BackLink to={readingPath(blogId)}>Quay lại bài đọc</BackLink></div>
      <h1 className="display-3 mx-auto mb-6 mt-2 max-w-3xl">Từ vựng trong bài</h1>
      {error && <ErrorNote message={error} onRetry={() => { setError(''); setWords(null); setAttempt((value) => value + 1) }} />}
      {!words && !error && <div className="mx-auto max-w-3xl"><SkeletonRows className="h-96" rows={1} /></div>}
      {words?.length === 0 && <StateNote action={back} title="Bài đọc này chưa có từ vựng" />}
      {words?.length > 0 && <WordDeck nextAction={back} onSave={saveWord} saveError={saveError} saving={saving} words={words} />}
    </div>
  )
}
