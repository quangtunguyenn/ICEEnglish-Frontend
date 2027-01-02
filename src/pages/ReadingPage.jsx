import { use, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { CourseStrip } from '../components/CourseStrip'
import { FavoriteToast } from '../components/FavoriteToast'
import { ReadingHome } from '../components/reading/ReadingHome'
import { ReadingPlayer } from '../components/reading/ReadingPlayer'
import { TeacherReading, TeacherReadings, TeacherReadingWords } from '../components/reading/TeacherReading'
import { BackLink, Button } from '../components/ui'
import { WordDeck } from '../components/vocabulary/WordDeck'
import { getReading, loadReading } from '../content/reading'
import { useGuestMode } from '../hooks/useGuestMode'
import { useSaveWords } from '../hooks/useSaveWords'
import { getWords, readingPath } from '../study/reading'
import { getReadingSeo, updatePageSeo } from '../utils/seo'

/** Nạp trước bài đọc để HTML dựng sẵn không bị nháy lúc gắn sự kiện. */
export const preloadReading = (id) => (getReading(id) ? loadReading(id) : null)

export function ReadingListPage() {
  const guest = useGuestMode()
  return (
    <div className="shell pb-16 pt-4 sm:pt-6">
      <ReadingHome><TeacherReadings guest={guest} key={String(guest)} /></ReadingHome>
      {guest && <CourseStrip title="Đọc hiểu chiếm gần nửa đề. Học cách đọc, đừng đọc hú họa." />}
    </div>
  )
}

function BankReading({ id }) {
  const reading = use(loadReading(id))
  useEffect(() => { updatePageSeo(readingPath(id), getReadingSeo(reading)) }, [id, reading])
  return <ReadingPlayer reading={reading} />
}

export function ReadingDetailPage() {
  const { blogId } = useParams()
  const guest = useGuestMode()
  return getReading(blogId) ? <BankReading id={blogId} key={blogId} /> : <TeacherReading blogId={blogId} guest={guest} key={`${guest}-${blogId}`} />
}

function BankWords({ id }) {
  const reading = use(loadReading(id))
  const { toast, isSaved, toggle } = useSaveWords(`Bài đọc: ${reading.title}`)
  return (
    <div className="shell pb-16">
      <FavoriteToast notification={toast} />
      <div className="pt-4 sm:pt-6"><BackLink to={readingPath(id)}>Quay lại bài đọc</BackLink></div>
      <h1 className="display-3 mx-auto mb-6 mt-2 max-w-3xl">Từ trong bài <span lang="en">{reading.title}</span></h1>
      <WordDeck isSaved={isSaved} nextAction={<Button to={readingPath(id)} variant="navy">Quay lại bài đọc</Button>} onSave={toggle} words={getWords(reading)} />
    </div>
  )
}

export function ReadingVocabularyPage() {
  const { blogId } = useParams()
  const guest = useGuestMode()
  return getReading(blogId) ? <BankWords id={blogId} key={blogId} /> : <TeacherReadingWords blogId={blogId} guest={guest} key={`${guest}-${blogId}`} />
}
