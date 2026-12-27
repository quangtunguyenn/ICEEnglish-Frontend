import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useConsultationInvite } from '../components/ConsultationInvite'
import { Icon } from '../components/Icon'
import { Bubble, Button, ErrorNote, PageHeader, SkeletonRows, StateNote } from '../components/ui'
import { useGuestMode } from '../hooks/useGuestMode'
import {
  getApiErrorMessage,
  getGuestVideoLearningContent,
  getGuestVideos,
  getLatestHomeworkReview,
  getVideoHomeworkAnswerUrl,
  getVideoHomeworkAnswers,
  getVideoLearningContent,
  getVideoTitles,
} from '../services/api'
import { getSelectedVideo, getVideoId, getVideoTitle, sortVideoTitles } from '../utils/videoTitles'
import { normalizeVideoVocabularies } from '../utils/videoVocabulary'
import { getYoutubeEmbedUrl } from '../utils/youtube'

const lessonPath = (id) => `/bai-hoc?bai=${encodeURIComponent(id)}`

function LessonList({ lessons, activeId, guest, onPick }) {
  return (
    <ul className="grid gap-1">
      {lessons.map((lesson, index) => {
        const id = getVideoId(lesson)
        const active = String(id) === String(activeId)
        const locked = guest && lesson.accessible !== true
        return (
          <li key={id}>
            <button
              aria-current={active ? 'true' : undefined}
              className={`flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left font-semibold leading-snug ${active ? 'bg-ice-sky text-ice-navy' : 'hover:bg-ice-mist'} ${locked ? 'text-ice-muted' : ''}`}
              onClick={() => onPick(lesson, locked)}
              type="button"
            >
              <Bubble on={active ? 'navy' : undefined} size="2.3rem">
                {locked ? <Icon name="lock" size="1rem" /> : lesson.position || index + 1}
              </Bubble>
              <span className="min-w-0 break-words">{getVideoTitle(lesson)}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function Homework({ homework, lessonId, title, guest }) {
  const navigate = useNavigate()
  const examId = homework.examId || homework.exam_id || homework.id
  const questionCount = homework.questions?.length || homework.parts?.reduce((total, part) => total + (part.questions?.length ?? 0), 0)
  // HomeworkPage ghi "completed" hoặc link đáp án vào khóa này ngay sau khi nộp.
  const saved = sessionStorage.getItem(`video-homework-completed:${guest ? 'guest:' : ''}${lessonId}:${examId}`)
  const [review, setReview] = useState(null)
  const [answerUrl, setAnswerUrl] = useState(saved && saved !== 'completed' ? saved : '')
  const done = Boolean(review || saved)

  useEffect(() => {
    if (guest) return undefined
    let active = true
    getLatestHomeworkReview(examId)
      .then(async (result) => {
        if (!active || !(result?.submissionId || result?.submission_id)) return
        setReview(result)
        const url = getVideoHomeworkAnswerUrl(await getVideoHomeworkAnswers(examId))
        if (active && url) setAnswerUrl(url)
      })
      .catch(() => { /* Chưa nộp bài, hoặc bài không có file đáp án: chỉ là không có gì để xem lại. */ })
    return () => { active = false }
  }, [examId, guest])

  function openReview() {
    const submissionId = review.submissionId || review.submission_id
    const result = { ...review, examId: review.examId || examId, examTitle: review.examTitle || homework.title, resultMode: 'homework' }
    sessionStorage.setItem(`exam-result:${submissionId}`, JSON.stringify(result))
    navigate(`/ket-qua/${submissionId}`, { state: { result, returnTo: lessonPath(lessonId), hideVideos: true } })
  }

  return (
    <section className="panel p-5 sm:p-8">
      <div className="flex items-center gap-4">
        <Bubble on={done ? 'right' : 'gold'} size="3rem"><Icon name={done ? 'check' : 'paper'} size="1.4rem" strokeWidth={done ? 3 : 2} /></Bubble>
        <div>
          <h2 className="text-xl font-bold">Bài tập về nhà</h2>
          <p className="text-ice-muted">{[questionCount && `${questionCount} câu`, done ? 'đã nộp' : 'chưa làm'].filter(Boolean).join(', ')}</p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button state={{ homework, title }} to={`/bai-hoc/${encodeURIComponent(lessonId)}/bai-tap`} variant={done ? 'white' : 'gold'}>
          {done ? 'Làm lại' : 'Làm bài tập'}
        </Button>
        {review && <Button onClick={openReview} variant="navy">Xem lại bài đã nộp</Button>}
        {answerUrl && <Button href={answerUrl} rel="noreferrer" target="_blank" variant="white">File đáp án <Icon name="external" /></Button>}
      </div>
    </section>
  )
}

function Lesson({ lesson, guest, next, onPick }) {
  const id = getVideoId(lesson)
  const inviteToCourse = useConsultationInvite()
  const [state, setState] = useState({ content: null, error: null })
  const [attempt, setAttempt] = useState(0)
  const { content, error } = state
  const title = content?.title || getVideoTitle(lesson) || 'Bài học'
  const locked = (guest && lesson.accessible === false) || (guest && error?.response?.status === 403)

  useEffect(() => {
    if (guest && lesson.accessible === false) return undefined
    let active = true
    ;(guest ? getGuestVideoLearningContent(id) : getVideoLearningContent(id))
      .then((result) => { if (active) setState({ content: result, error: null }) })
      .catch((requestError) => { if (active) setState({ content: null, error: requestError }) })
    return () => { active = false }
  }, [attempt, guest, id, lesson.accessible])

  if (locked) {
    return (
      <StateNote action={<Button onClick={() => inviteToCourse(title)}>Xem cách mở</Button>} pose="chitay" title="Bài này dành cho học viên">
        {title}
      </StateNote>
    )
  }
  if (error) {
    return error.response?.status === 404
      ? <StateNote title="Bài học này không còn nữa">Bạn chọn một bài khác trong danh sách nhé.</StateNote>
      : <ErrorNote message={getApiErrorMessage(error, 'Không thể tải bài học.')} onRetry={() => { setState({ content: null, error: null }); setAttempt((value) => value + 1) }} />
  }
  if (!content) return <SkeletonRows className="h-44" rows={2} />

  const embedUrl = getYoutubeEmbedUrl(content.videoUrl || content.video_url)
  const documentUrl = content.documentUrl || content.document_url
  const words = normalizeVideoVocabularies(content.vocabularies)
  const empty = !embedUrl && !documentUrl && !words.length && !content.homework

  return (
    <article className="grid gap-5 *:min-w-0">
      <h2 className="display-3">{title}</h2>
      {embedUrl && (
        <iframe
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          className="aspect-video w-full rounded-2xl bg-ice-ink shadow-panel"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          src={embedUrl}
          title={title}
        />
      )}
      {content.homework && <Homework guest={guest} homework={content.homework} lessonId={id} title={title} />}
      {words.length > 0 && (
        <section className="panel p-5 sm:p-8">
          <h2 className="text-xl font-bold">{words.length} từ vựng của bài</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {words.slice(0, 12).map((word) => (
              <li className="rounded-xl bg-ice-mist px-3 py-1.5" key={word.id}><strong className="text-ice-navy" lang="en">{word.word}</strong> {word.meaning}</li>
            ))}
            {words.length > 12 && <li className="px-1 py-1.5 text-ice-muted">và {words.length - 12} từ nữa</li>}
          </ul>
          <Button className="mt-5" to={`/tu-vung?bai=${encodeURIComponent(id)}`} variant={content.homework ? 'navy' : 'gold'}>Học bằng thẻ lật</Button>
        </section>
      )}
      {documentUrl && (
        <section className="panel flex flex-wrap items-center justify-between gap-4 p-5 sm:p-8">
          <h2 className="text-xl font-bold">Tài liệu của bài</h2>
          <Button href={documentUrl} rel="noreferrer" target="_blank" variant="white">Mở tài liệu <Icon name="external" /></Button>
        </section>
      )}
      {empty && <StateNote title="Bài này đang được soạn">Nội dung sẽ có trước buổi học.</StateNote>}
      {next && (
        <p className="pt-2 text-right">
          <Button onClick={() => onPick(next)} variant="white">Bài tiếp theo: {getVideoTitle(next)} <Icon name="arrowRight" /></Button>
        </p>
      )}
    </article>
  )
}

function Lessons({ guest }) {
  const inviteToCourse = useConsultationInvite()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const [state, setState] = useState({ lessons: null, error: '' })
  const [attempt, setAttempt] = useState(0)
  const pickerRef = useRef(null)
  const { lessons, error } = state

  useEffect(() => {
    let active = true
    ;(guest ? getGuestVideos() : getVideoTitles())
      .then((items) => { if (active) setState({ lessons: sortVideoTitles(items).filter(getVideoId), error: '' }) })
      .catch((requestError) => { if (active) setState({ lessons: null, error: getApiErrorMessage(requestError, 'Không thể tải danh sách bài học.') }) })
    return () => { active = false }
  }, [attempt, guest])

  const requestedId = params.get('bai') || params.get('videoId') || location.state?.videoId || ''
  const requestedTitle = location.state?.selectedTitle || ''
  const active = !lessons ? null : requestedId || requestedTitle
    ? getSelectedVideo(lessons, requestedId, requestedTitle)
    : lessons.find((lesson) => !guest || lesson.accessible) ?? lessons[0]
  const activeId = getVideoId(active)
  const position = lessons?.findIndex((lesson) => String(getVideoId(lesson)) === String(activeId)) ?? -1
  const next = position < 0 ? null : lessons.slice(position + 1).find((lesson) => !guest || lesson.accessible)

  function pick(lesson, locked) {
    if (locked) {
      inviteToCourse(getVideoTitle(lesson))
      return
    }
    if (pickerRef.current) pickerRef.current.open = false
    navigate(lessonPath(getVideoId(lesson)))
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return (
    <div className="shell pb-16">
      <PageHeader description="Bài tập về nhà, từ vựng và tài liệu của từng buổi học nằm hết ở đây." title="Bài học" />
      {error && <ErrorNote message={error} onRetry={() => { setState({ lessons: null, error: '' }); setAttempt((value) => value + 1) }} />}
      {!error && !lessons && <SkeletonRows />}
      {lessons?.length === 0 && <StateNote title="Chưa có bài học nào">Bài đầu tiên sẽ hiện ở đây sau buổi học.</StateNote>}
      {active && (
        <div className="grid items-start gap-6 *:min-w-0 lg:grid-cols-[19rem_1fr] lg:gap-10">
          <details className="group panel p-2 lg:hidden" ref={pickerRef}>
            <summary className="flex min-h-14 list-none items-center justify-between gap-3 px-3 font-bold text-ice-navy [&::-webkit-details-marker]:hidden">
              <span>Chọn bài khác {position >= 0 && <span className="font-medium text-ice-muted">(đang ở bài {position + 1}/{lessons.length})</span>}</span>
              <Icon className="transition-transform group-open:rotate-180" name="chevronDown" />
            </summary>
            <LessonList activeId={activeId} guest={guest} lessons={lessons} onPick={pick} />
          </details>
          <nav aria-label="Danh sách bài học" className="panel max-h-[calc(100dvh-7.5rem)] overflow-y-auto p-3 max-lg:hidden lg:sticky lg:top-24">
            <LessonList activeId={activeId} guest={guest} lessons={lessons} onPick={pick} />
          </nav>
          <Lesson guest={guest} key={activeId} lesson={active} next={next} onPick={pick} />
        </div>
      )}
    </div>
  )
}

/** Bài học của lớp: bài tập về nhà, từ vựng, tài liệu, và video nếu giáo viên có gắn link YouTube. */
export function LessonsPage() {
  const guest = useGuestMode()
  return <Lessons guest={guest} key={String(guest)} />
}
