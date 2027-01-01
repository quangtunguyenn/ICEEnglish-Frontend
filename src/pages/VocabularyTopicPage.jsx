import { use, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { CourseStrip } from '../components/CourseStrip'
import { FavoriteToast } from '../components/FavoriteToast'
import { Icon } from '../components/Icon'
import { Example } from '../components/study/ReviewSession'
import { KeepProgress } from '../components/study/StudyBits'
import { BackLink, Button } from '../components/ui'
import { WordDeck } from '../components/vocabulary/WordDeck'
import { getTopic, loadTopic, TOPICS } from '../content/vocabulary'
import { useGuestMode } from '../hooks/useGuestMode'
import { useSaveWords } from '../hooks/useSaveWords'
import { speak } from '../utils/speech'

// Chủ đề lớn có hơn hai trăm từ, vẽ hết một lượt thì điện thoại yếu bị khựng.
const PAGE = 50

/** Nạp trước từ của chủ đề để HTML dựng sẵn không bị nháy lúc gắn sự kiện. */
export const preloadTopic = (id) => (getTopic(id) ? loadTopic(id) : null)

function WordTable({ words, isSaved, onToggle }) {
  return (
    <ul className="mt-5 grid gap-px overflow-hidden rounded-2xl bg-ice-line shadow-panel">
      {words.map((word) => (
        <li className="grid grid-cols-[auto_1fr_auto] items-start gap-x-2 bg-white px-3 py-4 sm:gap-x-4 sm:px-5" key={word.id}>
          <button aria-label={`Nghe phát âm từ ${word.word}`} className="grid size-11 place-items-center rounded-full text-ice-blue hover:bg-ice-sky" onClick={() => speak(word.word)} type="button"><Icon name="sound" /></button>
          <div className="min-w-0 pt-1 lg:grid lg:grid-cols-[1fr_1.35fr] lg:gap-x-8">
            <div>
              <h3 className="text-lg font-bold leading-snug"><span lang="en">{word.word}</span> <span className="font-medium text-ice-muted">({word.pos})</span></h3>
              <p className="text-ice-gold-700">{word.phonetic}</p>
              <p className="font-semibold text-ice-navy">{word.meaning}</p>
            </div>
            <div className="max-lg:mt-1.5">
              <Example card={word} />
              {word.extra && <p className="mt-1.5 text-sm leading-relaxed text-ice-muted">Đi kèm: {word.extra}</p>}
            </div>
          </div>
          <button
            aria-label={isSaved(word) ? `Bỏ lưu từ ${word.word}` : `Lưu từ ${word.word}`}
            aria-pressed={isSaved(word)}
            className={`grid size-11 place-items-center rounded-full ${isSaved(word) ? 'bg-ice-gold text-ice-navy' : 'bg-ice-sky text-ice-navy hover:bg-ice-gold-200'}`}
            onClick={() => onToggle(word)}
            type="button"
          >
            <Icon name={isSaved(word) ? 'check' : 'plus'} strokeWidth={isSaved(word) ? 3 : 2} />
          </button>
        </li>
      ))}
    </ul>
  )
}

function Topic({ topic }) {
  const guest = useGuestMode()
  const words = use(loadTopic(topic.id))
  const { toast, isSaved, toggle, saveAll } = useSaveWords(topic.id)
  const [shown, setShown] = useState(PAGE)
  const unsaved = words.filter((word) => !isSaved(word))
  const saved = words.length - unsaved.length
  const next = TOPICS[(TOPICS.indexOf(topic) + 1) % TOPICS.length]

  return (
    <div className="shell pb-16">
      <FavoriteToast notification={toast} />
      <div className="pt-4 sm:pt-6"><BackLink to="/tu-vung/chu-de">Tất cả chủ đề</BackLink></div>
      <header className="mt-2 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div className="max-w-2xl">
          <h1 className="display-3">Từ vựng chủ đề {topic.title}</h1>
          <p className="mt-2 leading-relaxed text-ice-muted"><span lang="en">{topic.english}</span>: {words.length} từ và cụm từ có phiên âm, nghĩa và câu ví dụ.</p>
        </div>
        {unsaved.length > 0
          ? <Button onClick={() => saveAll(unsaved)}><Icon name="plus" /> Lưu {saved ? `${unsaved.length} từ còn lại` : 'cả bộ để ôn theo lịch'}</Button>
          : <Button to="/on-tap">Đã lưu đủ, vào ôn tập</Button>}
      </header>
      {saved > 0 && (
        <div className="mt-5 flex items-center gap-4">
          <div aria-hidden="true" className="h-2.5 flex-1 overflow-hidden rounded-full bg-ice-sky"><div className="h-full rounded-full bg-ice-gold transition-[width] duration-500" style={{ width: `${(saved / words.length) * 100}%` }} /></div>
          <p className="font-semibold tabular-nums text-ice-navy">Đã lưu {saved}/{words.length}</p>
        </div>
      )}
      <div className="mt-8">
        <WordDeck
          isSaved={isSaved}
          nextAction={<Button to={`/tu-vung/${next.id}`} variant="navy">Học {next.title}</Button>}
          onSave={toggle}
          showList={false}
          words={words}
        />
      </div>
      {saved >= 5 && <div className="mt-8"><KeepProgress title={`Em đã lưu ${saved} từ`} /></div>}
      <section aria-labelledby="word-list-title" className="mt-14">
        <h2 className="display-3" id="word-list-title">Danh sách {words.length} từ</h2>
        <p className="mt-1 text-ice-muted">Bấm loa để nghe, bấm dấu cộng để lưu vào lịch ôn.</p>
        <WordTable isSaved={isSaved} onToggle={toggle} words={words.slice(0, shown)} />
        {words.length > shown && <button className="btn btn-white mt-4" onClick={() => setShown(words.length)} type="button">Xem hết {words.length} từ</button>}
      </section>
      {guest && <CourseStrip title="Thuộc từ rồi, giờ học cách dùng trong bài thi." />}
    </div>
  )
}

export function VocabularyTopicPage() {
  const { topicId } = useParams()
  const topic = getTopic(topicId)
  return topic ? <Topic key={topic.id} topic={topic} /> : <Navigate replace to="/tu-vung/chu-de" />
}
