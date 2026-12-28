import { useConsultationInvite } from './ConsultationInvite'
import { CourseStrip } from './CourseStrip'
import { ExamPager } from './ExamListControls'
import { Icon } from './Icon'
import { TryInstead } from './TryInstead'
import { Bubble, Button, ErrorNote, PageHeader, SearchField, SkeletonRows, StateNote } from './ui'
import { formatScore } from '../config/site'
import { useGuestMode } from '../hooks/useGuestMode'
import { PAGE_SIZE, useExamPagination } from '../hooks/useExamPagination'
import { getDuration, getQuestionCount, parseScore } from '../utils/examList'
import { freeFirst } from '../utils/freeFirst'
import { getScoreTone } from '../utils/scoreTone'

function ExamFacts({ exam, defaultMinutes }) {
  const questions = getQuestionCount(exam)
  const minutes = getDuration(exam) ?? defaultMinutes
  return (
    <>
      {questions && <span>{questions} câu</span>}
      {minutes && <span>{minutes} phút</span>}
    </>
  )
}

function LockedRow({ exam, title, defaultMinutes }) {
  const inviteToCourse = useConsultationInvite()
  return (
    <li>
      <button
        className="flex w-full items-center gap-4 rounded-2xl bg-white/60 p-4 text-left transition-colors hover:bg-white sm:gap-5 sm:px-6"
        onClick={() => inviteToCourse(title)}
        type="button"
      >
        <Bubble className="text-ice-muted" size="2.75rem"><Icon name="lock" size="1.2rem" /></Bubble>
        <span className="min-w-0 flex-1">
          <span className="block break-words text-lg font-bold leading-snug text-ice-muted">{title}</span>
          <span className="mt-0.5 flex flex-wrap gap-x-3 text-ice-muted">
            <span>Dành cho học viên</span>
            <ExamFacts defaultMinutes={defaultMinutes} exam={exam} />
          </span>
        </span>
        <Icon className="text-ice-muted" name="chevronRight" />
      </button>
    </li>
  )
}

function ExamRow({ exam, title, order, guest, defaultMinutes, renderActions }) {
  const score = guest ? null : parseScore(exam.latestScore)
  // Đã vào làm nhưng chưa nộp lần nào.
  const expired = !guest && score === null && exam.expired === true
  const unfinished = !guest && score === null && exam.attempted === true && !expired
  const tone = score === null ? null : getScoreTone(score)

  return (
    <li className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-panel sm:flex-row sm:items-center sm:gap-5 sm:px-6 sm:py-5">
      <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-5">
        <Bubble on={unfinished ? 'gold' : tone?.bubble} size="3.5rem">
          <span className="text-xl font-extrabold tracking-tight">{score === null ? order : formatScore(score)}</span>
        </Bubble>
        <div className="min-w-0">
          <h2 className="break-words text-lg font-bold leading-snug sm:text-xl">{title}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-ice-muted">
            {guest && exam.accessible && <span className="sticker px-2 py-0.5 text-sm font-bold">Miễn phí</span>}
            {tone && <span className={`font-bold ${tone.text}`}>{tone.label}</span>}
            {unfinished && <span className="font-bold text-ice-gold-700">Chưa nộp</span>}
            {expired && <span className="font-bold text-ice-wrong">Hết giờ khi chưa nộp</span>}
            <ExamFacts defaultMinutes={defaultMinutes} exam={exam} />
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:justify-end">{renderActions({ exam, title, score, unfinished, expired })}</div>
    </li>
  )
}

/** Danh sách đề dùng chung cho Luyện đề và Thi thử. */
export function ExamListPage({ mode, title, description, fallbackTitle, defaultMinutes, errorMessage, renderActions, children }) {
  const guest = useGuestMode()
  const getTitle = getTitleFor[mode]
  const {
    exams, loading, error, retry, keyword, keywordInput, setKeywordInput,
    page, setPage, totalPages, totalElements,
  } = useExamPagination({ guest, mode, getTitle, errorMessage })
  const doneCount = exams.filter((exam) => parseScore(exam.latestScore) !== null).length
  const showSkeleton = loading && exams.length === 0

  function changePage(nextPage) {
    setPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return (
    <div className="shell pb-16">
      <PageHeader description={description} title={title}>
        {(totalElements > PAGE_SIZE || keyword) && (
          <SearchField className="w-full lg:w-80" label="Tìm theo tên đề" onChange={setKeywordInput} placeholder="Tìm theo tên đề" value={keywordInput} />
        )}
      </PageHeader>

      {children}

      <p aria-live="polite" className="sr-only" role="status">{loading ? 'Đang tải danh sách đề...' : ''}</p>
      {error && <ErrorNote message={error} onRetry={retry} title="Chưa tải được danh sách đề" />}
      {showSkeleton && <SkeletonRows className="h-24" rows={5} />}

      {!loading && !error && exams.length === 0 && (
        keyword ? (
          <StateNote
            action={<Button onClick={() => setKeywordInput('')} variant="white">Xóa từ khóa</Button>}
            title={`Không có đề nào tên “${keyword}”`}
          >
            Thử gõ ngắn hơn, ví dụ chỉ gõ số của đề.
          </StateNote>
        ) : (
          <StateNote
            action={guest && <TryInstead />}
            title="Đề đang được chuẩn bị"
          >
            {guest
              ? 'ICE sắp mở đề miễn phí tại đây. Trong lúc chờ, bạn thử sức với 5 câu có giải thích ở trang chủ nhé.'
              : 'ICE sẽ đăng đề tại đây. Trong lúc chờ, bạn ôn từ vựng hoặc đọc hiểu trước nhé.'}
          </StateNote>
        )
      )}

      {!error && exams.length > 0 && (
        <>
          <p className="mb-4 flex flex-wrap items-center justify-between gap-2 font-semibold text-ice-muted">
            <span>{totalElements} đề</span>
            {!guest && <span>Đã làm {doneCount}/{exams.length} đề {totalPages > 1 ? 'trong trang này' : ''}</span>}
          </p>
          <ul aria-busy={loading} aria-label={fallbackTitle} className={`grid gap-3 transition-opacity ${loading ? 'opacity-50' : ''}`}>
            {freeFirst(exams, guest).map((exam, index) => (guest && exam.accessible === false ? (
              <LockedRow defaultMinutes={defaultMinutes} exam={exam} key={exam.id} title={getTitle(exam)} />
            ) : (
              <ExamRow
                defaultMinutes={defaultMinutes}
                exam={exam}
                guest={guest}
                key={exam.id}
                order={page * PAGE_SIZE + index + 1}
                renderActions={renderActions}
                title={getTitle(exam)}
              />
            )))}
          </ul>
          <ExamPager loading={loading} onPageChange={changePage} page={page} totalPages={totalPages} />
          {guest && <CourseStrip />}
        </>
      )}
    </div>
  )
}

// Hàm cố định để useExamPagination không tính lại sau mỗi lần vẽ.
const getTitleFor = {
  GENERAL_EXAM: (exam) => exam.title || exam.name || 'Đề luyện tập',
  MOCK: (exam) => exam.title || exam.name || 'Đề thi thử',
}
