import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSaveWords } from '../../hooks/useSaveWords'
import { answerReadingQuestion, getApiErrorMessage, getReadingBlog, getReadingBlogs, getReadingVocabularies } from '../../services/api'
import { freeFirst } from '../../utils/freeFirst'
import { updatePageSeo } from '../../utils/seo'
import { normalizeVideoVocabularies } from '../../utils/videoVocabulary'
import { useConsultationInvite } from '../ConsultationInvite'
import { FavoriteToast } from '../FavoriteToast'
import { Icon } from '../Icon'
import { ReadingCover } from '../ReadingCover'
import { BackLink, Bubble, Button, ErrorNote, SkeletonRows, StateNote } from '../ui'
import { WordDeck } from '../vocabulary/WordDeck'

// Bài ICE đăng từ trang quản trị. Đáp án nằm trên máy chủ nên chấm từng câu qua mạng, khác kho bài có sẵn.
const SKILLS = {
  SKIMMING: 'Tìm ý chính',
  SCANNING: 'Tìm thông tin',
  INFERENCE: 'Suy luận',
  VOCABULARY_IN_CONTEXT: 'Đoán nghĩa từ',
  REFERENCE: 'Từ thay thế',
}
const DIFFICULTIES = { EASY: 'Dễ', MEDIUM: 'Vừa', HARD: 'Khó' }
const CONTENT_TYPES = { ARTICLE: 'Bài báo', MAGAZINE: 'Tạp chí', STORY: 'Câu chuyện', PASSAGE: 'Bài đọc' }
const readingPath = (id, suffix = '') => `/doc-hieu/${encodeURIComponent(id)}${suffix}`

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

/** Nằm cuối trang đọc hiểu. Máy chủ ngủ hoặc chưa có bài thì không hiện gì, kho bài chính vẫn đủ dùng. */
export function TeacherReadings({ guest }) {
  const inviteToCourse = useConsultationInvite()
  const [items, setItems] = useState([])
  useEffect(() => {
    let active = true
    getReadingBlogs(guest, { page: 0, size: 12 })
      .then((data) => { if (active && Array.isArray(data?.items)) setItems(freeFirst(data.items, guest)) })
      .catch(() => { /* Phần thêm, thiếu cũng không sao. */ })
    return () => { active = false }
  }, [guest])
  if (!items.length) return null
  return (
    <section aria-labelledby="teacher-title" className="mt-14">
      <h2 className="display-3" id="teacher-title">Bài ICE đăng thêm</h2>
      <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((blog) => <li key={blog.id}><ReadingCard blog={blog} locked={guest && !blog.accessible} onLockedClick={inviteToCourse} /></li>)}
      </ul>
    </section>
  )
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
            <p className={`font-bold ${result.isCorrect ? 'text-ice-right' : 'text-ice-wrong'}`}>{result.isCorrect ? 'Chính xác!' : 'Chưa đúng. Đọc lời giải rồi chọn lại nhé.'}</p>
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

export function TeacherReading({ blogId, guest }) {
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
        if (active) setError(getApiErrorMessage(requestError, 'Không thể tải bài đọc. Bài có thể không còn mở cho em.'))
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
        setError('Bài đọc vừa được cập nhật. Em tải lại để làm tiếp nhé.')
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
    element.scrollIntoView({ behavior: 'smooth', block: 'center' })
    element.focus({ preventScroll: true })
    setHighlightId(blockId)
    setReturnTo(question)
    clearTimeout(highlightTimer.current)
    highlightTimer.current = setTimeout(() => setHighlightId(''), 3200)
  }

  function scrollToQuestion(id) {
    document.getElementById(`question-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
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

export function TeacherReadingWords({ blogId, guest }) {
  const [words, setWords] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const { toast, isSaved, toggle } = useSaveWords('Bài đọc')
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
      {words?.length > 0 && <WordDeck nextAction={back} isSaved={isSaved} onSave={toggle} words={words} />}
    </div>
  )
}
