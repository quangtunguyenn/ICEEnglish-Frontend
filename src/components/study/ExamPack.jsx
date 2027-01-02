import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatScore } from '../../config/site'
import { useStudy } from '../../hooks/useStudy'
import { loadBank } from '../../study/bank'
import { getExamWords, getFocus, getMistakes, toAttempt } from '../../study/pack'
import { isReadingSkill, SKILLS } from '../../study/skills'
import { recordExam, removeWord, saveExamMistakes, saveWords, wordKey } from '../../study/store'
import { speak } from '../../utils/speech'
import { Icon } from '../Icon'
import { Bubble, Button } from '../ui'
import { KeepProgress } from './StudyBits'

const FIRST_WORDS = 8
const POSITIONS = ['Ôn trước tiên', 'Rồi tới', 'Sau đó']

function FocusCard({ focus, position }) {
  const { strategy, missed, total, points, skills } = focus
  const [open, setOpen] = useState(position === 0)
  const tips = skills.filter(({ id }) => SKILLS[id]).slice(0, 2)
  return (
    <li className="panel flex flex-col p-5 sm:p-6">
      <p className="font-semibold text-ice-gold-700">{POSITIONS[position]}</p>
      <h3 className="mt-1 text-xl font-bold leading-snug">{strategy.title}</h3>
      <p className="mt-1">Chưa đúng <strong className="text-ice-navy">{missed}/{total}</strong> câu, sửa được là thêm tới <strong className="text-ice-navy">{formatScore(points)} điểm</strong>.</p>
      <ul className="mt-4 grid gap-3">
        {tips.map(({ id, count }) => (
          <li className="border-l-4 border-ice-gold pl-3 leading-relaxed" key={id}>
            <strong className="text-ice-navy">{SKILLS[id].label}{skills.length > 1 && ` (${count} câu)`}:</strong> {SKILLS[id].tip}{' '}
            {SKILLS[id].topic && <Link className="link whitespace-nowrap" to={`/tu-vung/${SKILLS[id].topic}`}>Học bộ từ này</Link>}
            {isReadingSkill(id) && <Link className="link whitespace-nowrap" to="/doc-hieu">Luyện đọc hiểu</Link>}
          </li>
        ))}
      </ul>
      <details className="group mt-3" onToggle={(event) => setOpen(event.currentTarget.open)} open={open}>
        <summary className="flex min-h-11 list-none items-center gap-2 font-bold text-ice-blue [&::-webkit-details-marker]:hidden">
          Cách làm từng bước <Icon className="transition-transform group-open:rotate-180" name="chevronDown" />
        </summary>
        <ol className="mt-1 grid gap-2.5">
          {strategy.steps.map((step, index) => (
            <li className="flex gap-3 leading-relaxed" key={step}><Bubble size="1.7rem">{index + 1}</Bubble><span className="min-w-0 flex-1">{step}</span></li>
          ))}
        </ol>
        <Link className="link mt-3 inline-flex min-h-11 items-center" to={`/cach-lam-bai#${strategy.id}`}>Xem ví dụ và bẫy hay gặp</Link>
      </details>
    </li>
  )
}

function WordRow({ word, saved, onToggle }) {
  return (
    <li className="flex items-start gap-2 border-b border-ice-line py-3 last:border-0 sm:gap-3">
      <button aria-label={`Nghe phát âm từ ${word.word}`} className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-ice-blue hover:bg-ice-sky" onClick={() => speak(word.word)} type="button">
        <Icon name="sound" />
      </button>
      <div className="min-w-0 flex-1 pt-0.5">
        <p><strong className="text-lg text-ice-navy" lang="en">{word.word}</strong> <span className="text-ice-muted">{word.phonetic}</span></p>
        <p>{word.meaning}</p>
        {word.context && <p className="mt-0.5 text-sm leading-relaxed text-ice-muted" lang="en">{word.context}</p>}
      </div>
      <button
        aria-label={saved ? `Bỏ lưu từ ${word.word}` : `Lưu từ ${word.word}`}
        aria-pressed={saved}
        className={`grid size-11 shrink-0 place-items-center rounded-full ${saved ? 'bg-ice-gold text-ice-navy' : 'bg-ice-sky text-ice-navy hover:bg-ice-gold-200'}`}
        onClick={onToggle}
        type="button"
      >
        <Icon name={saved ? 'check' : 'plus'} strokeWidth={saved ? 3 : 2} />
      </button>
    </li>
  )
}

/** Từ của kho xuất hiện trong đề vừa làm, câu ví dụ lấy ngay từ đề. */
function ExamWords({ parts, examTitle }) {
  const { words: savedWords } = useStudy()
  const [bank, setBank] = useState(null)
  const [all, setAll] = useState(false)

  useEffect(() => {
    let active = true
    loadBank().then((loaded) => { if (active) setBank(loaded) }).catch(() => { /* Không tải được kho từ thì bỏ qua mục này. */ })
    return () => { active = false }
  }, [])

  const words = useMemo(() => (bank ? getExamWords(parts, bank) : []), [bank, parts])
  if (bank && !words.length) return null

  const isSaved = (word) => Boolean(savedWords[wordKey(word.word)] && !savedWords[wordKey(word.word)].del)
  const shown = all ? words : words.slice(0, FIRST_WORDS)
  const unsaved = shown.filter((word) => !isSaved(word))
  const toStored = (word) => (word.context ? { ...word, exampleSentence: word.context, exampleSentenceTranslate: '' } : word)

  return (
    <section aria-labelledby="exam-words-title" className="panel p-5 sm:p-7">
      <h3 className="text-xl font-bold" id="exam-words-title">Từ nên học trong đề này</h3>
      <p className="mt-1 leading-relaxed">Từ nằm ở câu em sai xếp trước. Lưu lại, ICE sẽ nhắc em ôn đúng lúc sắp quên.</p>
      {!bank ? <div className="skeleton mt-4 h-64" role="status"><span className="sr-only">Đang tìm từ trong đề</span></div> : (
        <>
          <ul className="mt-3">
            {shown.map((word) => (
              <WordRow
                key={word.id}
                onToggle={() => (isSaved(word) ? removeWord(wordKey(word.word)) : saveWords([toStored(word)], examTitle))}
                saved={isSaved(word)}
                word={word}
              />
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {unsaved.length > 0
              ? <Button onClick={() => saveWords(unsaved.map(toStored), examTitle)}><Icon name="plus" /> Lưu {unsaved.length} từ này</Button>
              : <Button to="/on-tap">Ôn ngay {shown.length} từ này</Button>}
            {words.length > shown.length && <button className="link min-h-11" onClick={() => setAll(true)} type="button">Xem cả {words.length} từ</button>}
          </div>
        </>
      )}
    </section>
  )
}

/**
 * Gói ôn ngay sau khi nộp bài. Chẩn đoán bằng luật nên hiện tức thì; kết quả, câu sai tự vào sổ của học sinh
 * dù là khách hay đã có tài khoản.
 */
export function ExamPack({ attemptId, result, parts, mode, answersRevealed }) {
  const { progress } = useStudy()
  const examTitle = result.examTitle || 'đề vừa làm'
  const focus = useMemo(() => (answersRevealed ? getFocus(parts) : []), [answersRevealed, parts])
  const mistakes = useMemo(() => (answersRevealed ? getMistakes(parts, { examTitle }) : null), [answersRevealed, examTitle, parts])
  const attempts = Object.keys(progress.history).length

  useEffect(() => {
    if (!attemptId || !Number.isFinite(Number(result.score))) return
    recordExam(attemptId, toAttempt(result, parts, mode))
    if (mistakes) saveExamMistakes(attemptId, mistakes.mistakes, mistakes.passages)
  }, [attemptId, mistakes, mode, parts, result])

  const missed = mistakes?.mistakes.length ?? 0

  return (
    <section aria-labelledby="pack-title" className="mt-12">
      <h2 className="display-3" id="pack-title">Gói ôn của riêng em sau đề này</h2>
      <p className="mt-2 max-w-2xl leading-relaxed text-ice-muted">
        {focus.length ? 'ICE đọc từng câu em sai để chỉ ra nên ôn gì trước. Làm theo thứ tự này là nhanh lên điểm nhất.' : 'Lưu lại từ mới gặp trong đề để lần sau không vướng nữa.'}
      </p>
      {focus.length > 0 && (
        <ol className={`mt-5 grid items-start gap-5 ${focus.length > 1 ? 'lg:grid-cols-2' : ''} ${focus.length > 2 ? 'xl:grid-cols-3' : ''}`}>
          {focus.map((item, index) => <FocusCard focus={item} key={item.strategy.id} position={index} />)}
        </ol>
      )}
      <div className="mt-5 grid items-start gap-5 *:min-w-0 lg:grid-cols-[1.35fr_1fr]">
        <ExamWords examTitle={examTitle} parts={parts} />
        <div className="grid gap-5">
          {missed > 0 && (
            <section aria-labelledby="kept-title" className="panel p-5 sm:p-7">
              <h3 className="flex items-center gap-3 text-xl font-bold" id="kept-title"><Bubble on="right" size="2.2rem"><Icon name="check" size="1.1rem" strokeWidth={3} /></Bubble> {missed} câu sai đã vào sổ</h3>
              <p className="mt-3 leading-relaxed">Ngày mai ICE đưa các câu này ra hỏi lại, kèm bài đọc và lời giải. Đúng nhiều lần cách ngày mới tính là đã sửa.</p>
              <Button className="mt-5" to="/on-tap?loai=cau-sai" variant="navy">Làm lại ngay bây giờ</Button>
            </section>
          )}
          <section aria-labelledby="next-title" className="panel p-5 sm:p-7">
            <h3 className="text-xl font-bold" id="next-title">Lộ trình tới ngày thi</h3>
            <p className="mt-2 leading-relaxed">Từ điểm này, xem mỗi tuần nên học gì để kịp mục tiêu của em.</p>
            <Button className="mt-5" to="/lo-trinh" variant="white"><Icon name="flag" /> Lập lộ trình</Button>
          </section>
        </div>
      </div>
      {attempts > 0 && <div className="mt-5"><KeepProgress title="Giữ kết quả và gói ôn này" /></div>}
    </section>
  )
}
