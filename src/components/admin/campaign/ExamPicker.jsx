import { useEffect, useMemo, useState } from 'react'
import { getApiErrorMessage, getExamPreview } from '../../../services/api'
import { getPartLabel } from '../../../utils/examList'
import { SkeletonRows } from '../../ui'
import { Badge, Btn, CheckField, ErrorLine, Modal, PassageView, QuestionView, SelectField } from './bits'
import { flattenExam, isAlreadyAdded, isCloze, MAX_QUESTIONS } from './logic'

const MODES = [['GENERAL_EXAM', 'Đề luyện'], ['MOCK', 'Đề thi thử'], ['HOMEWORK', 'Bài tập về nhà']]
const STATUS = { DRAFT: ' (bản nháp)', ARCHIVED: ' (đã gỡ)' }

/** Các lựa chọn đề trong thẻ select, xếp theo loại. */
export function ExamOptions({ exams }) {
  return MODES.map(([mode, label]) => {
    const group = exams.filter((exam) => exam.examType === mode)
    return group.length > 0 && (
      <optgroup key={mode} label={label}>
        {group.map((exam) => <option key={exam.id} value={exam.id}>{`${exam.title || 'Đề chưa có tên'}${STATUS[exam.status] ?? ''}`}</option>)}
      </optgroup>
    )
  })
}

function PartPicker({ part, form, picked, onToggle }) {
  const free = part.questions.filter((question) => !isAlreadyAdded(question, form))
  const all = free.length > 0 && free.every((question) => picked.has(question.id))
  const whole = isCloze(part.type)
  return (
    <section className="rounded-xl border border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-slate-200 bg-slate-50 px-4 py-1.5">
        <h3 className="flex min-w-0 flex-wrap items-center gap-2 font-bold">{part.name} <Badge>{getPartLabel(part.type)}</Badge></h3>
        <CheckField checked={all} disabled={!free.length} onChange={() => onToggle(free, !all)}>Lấy cả phần</CheckField>
      </div>
      <div className="grid grid-cols-1 gap-4 p-4">
        {whole && <p className="text-sm text-slate-600">Dạng này lấy cả phần, vì các câu nằm chung trong một bài.</p>}
        {part.passageText && (
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-ice-navy">Xem bài đọc</summary>
            <div className="max-h-80 overflow-y-auto rounded-lg bg-ice-paper p-4"><PassageView text={part.passageText} /></div>
          </details>
        )}
        {part.questions.map((question) => {
          const added = !free.includes(question)
          return (
            <div className="grid grid-cols-1 gap-1 border-t border-slate-100 pt-3 first:border-0" key={question.id}>
              {!whole && (
                <CheckField checked={added || picked.has(question.id)} disabled={added} onChange={(event) => onToggle([question], event.target.checked)}>
                  {added ? `Câu ${question.number}, đã có trong bài` : `Lấy câu ${question.number}`}
                </CheckField>
              )}
              <QuestionView number={question.number} question={question} showAnswer />
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function ExamPicker({ exams, form, onAdd, onClose }) {
  const [examId, setExamId] = useState('')
  const [loaded, setLoaded] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [picked, setPicked] = useState(() => new Set())

  useEffect(() => {
    if (!examId) return undefined
    let active = true
    getExamPreview(examId)
      .then((preview) => { if (active) { setLoaded({ examId, questions: flattenExam(preview) }); setError('') } })
      .catch((failure) => { if (active) setError(getApiErrorMessage(failure, 'Chưa mở được đề này.')) })
    return () => { active = false }
  }, [attempt, examId])

  const questions = loaded?.examId === examId ? loaded.questions : null
  const parts = useMemo(() => {
    const groups = new Map()
    for (const question of questions ?? []) {
      if (!groups.has(question.partId)) groups.set(question.partId, { id: question.partId, name: question.partName, type: question.type, passageText: question.passageText, questions: [] })
      groups.get(question.partId).questions.push(question)
    }
    return [...groups.values()]
  }, [questions])
  const room = MAX_QUESTIONS - form.questions.length

  function toggle(items, on) {
    setPicked((current) => {
      const next = new Set(current)
      items.forEach((item) => (on ? next.add(item.id) : next.delete(item.id)))
      return next
    })
  }

  return (
    <Modal
      footer={<>
        <p aria-live="polite" className="mr-auto self-center text-sm font-medium text-slate-700">
          {picked.size > room ? `Bài chỉ còn chỗ cho ${room} câu.` : `Đã chọn ${picked.size} câu.`}
        </p>
        <Btn disabled={!picked.size || picked.size > room} onClick={() => onAdd(questions.filter((question) => picked.has(question.id)))} variant="primary">Thêm vào bài</Btn>
      </>}
      onClose={onClose}
      title="Lấy câu từ đề có sẵn"
      wide
    >
      <div className="grid grid-cols-1 gap-4">
        <SelectField
          hint="Câu được chép nguyên văn kèm đáp án, lời giải và bài đọc. Số câu được đánh lại theo bài của tuần."
          label="Chọn đề"
          onChange={(value) => { setExamId(value); setPicked(new Set()); setError('') }}
          value={examId}
        >
          <option value="">Chọn một đề</option>
          <ExamOptions exams={exams} />
        </SelectField>
        <ErrorLine onRetry={() => { setError(''); setAttempt((value) => value + 1) }}>{error}</ErrorLine>
        {examId && !questions && !error && <SkeletonRows rows={3} />}
        {questions && !questions.length && <p className="text-slate-600">Đề này không có câu nào lấy được.</p>}
        {parts.map((part) => <PartPicker form={form} key={part.id} onToggle={toggle} part={part} picked={picked} />)}
      </div>
    </Modal>
  )
}
