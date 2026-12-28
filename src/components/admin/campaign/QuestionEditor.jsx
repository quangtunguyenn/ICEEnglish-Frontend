import { useState } from 'react'
import { getPartLabel } from '../../../utils/examList'
import { Icon } from '../../Icon'
import { Badge, Btn, IconBtn, inputClass, SelectField, TextField } from './bits'
import { emptyQuestion, getOrphanBlanks, getQuestionIssues, LETTERS, MAX_QUESTIONS, moveQuestion, removeQuestion, shorten } from './logic'

const TYPES = ['GRAMMAR', 'CLOZE_TEST', 'ARRANGEMENT', 'READING_8', 'READING_10', 'FILLIN_CLOZE']

function PassageField({ form, question, index, setForm }) {
  const keys = Object.keys(form.passages)
  const users = form.questions.flatMap((item, at) => (item.passage && item.passage === question.passage && at !== index ? [at + 1] : []))
  const orphans = question.passage ? getOrphanBlanks(form, question.passage) : []

  function choose(value) {
    let key = value
    let passages = form.passages
    if (value === '+') {
      let number = keys.length + 1
      while (passages[`bai-doc-${number}`] !== undefined) number += 1
      key = `bai-doc-${number}`
      passages = { ...passages, [key]: '' }
    }
    setForm({ ...form, passages, questions: form.questions.map((item) => (item.id === question.id ? { ...item, passage: key } : item)) })
  }

  return (
    <div className="grid grid-cols-1 gap-3">
      <SelectField label="Bài đọc đi kèm" onChange={choose} value={question.passage}>
        <option value="">Không có</option>
        {keys.map((key, at) => <option key={key} value={key}>{`Bài đọc ${at + 1}: ${shorten(form.passages[key], 40) || 'đang trống'}`}</option>)}
        <option value="+">Thêm bài đọc mới</option>
      </SelectField>
      {question.passage && (
        <TextField
          hint={`${users.length ? `Dùng chung với câu ${users.join(', ')}. ` : ''}Chỗ trống ghi dạng (${index + 1}) ______, số trùng với số câu.`}
          label="Nội dung bài đọc"
          multiline
          onChange={(value) => setForm({ ...form, passages: { ...form.passages, [question.passage]: value } })}
          rows={8}
          value={form.passages[question.passage] ?? ''}
        />
      )}
      {orphans.length > 0 && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Bài đọc còn chỗ trống ({orphans.join('), (')}) mà không có câu mang số đó.</p>}
    </div>
  )
}

function QuestionFields({ form, question, index, setForm }) {
  const change = (patch) => setForm({ ...form, questions: form.questions.map((item) => (item.id === question.id ? { ...item, ...patch } : item)) })
  return (
    <div className="grid grid-cols-1 gap-4 border-t border-slate-200 p-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SelectField label="Dạng bài" onChange={(type) => change({ type })} value={question.type}>
          <option value="">Không ghi</option>
          {TYPES.map((type) => <option key={type} value={type}>{getPartLabel(type)}</option>)}
          {question.type && !TYPES.includes(question.type) && <option value={question.type}>{question.type}</option>}
        </SelectField>
        <PassageField form={form} index={index} question={question} setForm={setForm} />
      </div>
      <TextField hint="Chữ đậm: **chữ**. Gạch chân: <u>chữ</u>. Không cần ghi số câu." label="Đề bài" multiline onChange={(text) => change({ text })} value={question.text} />
      <fieldset className="min-w-0">
        <legend className="mb-1.5 text-sm font-semibold text-slate-700">Bốn lựa chọn, chấm vào đáp án đúng</legend>
        <div className="grid grid-cols-1 gap-2">
          {LETTERS.map((letter, at) => (
            <div className="flex items-center gap-1" key={letter}>
              <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2 pr-2 font-bold">
                <input
                  aria-label={`${letter} là đáp án đúng của câu ${index + 1}`}
                  checked={question.answer === letter}
                  className="size-5 accent-ice-navy"
                  name={`answer-${question.id}`}
                  onChange={() => change({ answer: letter })}
                  type="radio"
                />
                {letter}
              </label>
              <input
                aria-label={`Lựa chọn ${letter}`}
                className={inputClass}
                onChange={(event) => change({ options: question.options.map((option, position) => (position === at ? event.target.value : option)) })}
                value={question.options[at]}
              />
            </div>
          ))}
        </div>
      </fieldset>
      <TextField label="Lời giải" multiline onChange={(explanation) => change({ explanation })} value={question.explanation} />
    </div>
  )
}

/** Danh sách câu của tập. `locked`: đã có bạn làm bài nên chỉ được sửa chữ, giữ nguyên số câu và thứ tự. */
export function QuestionEditor({ form, setForm, locked, onPickFromExam, onImport }) {
  const [openId, setOpenId] = useState('')
  const [announcement, setAnnouncement] = useState('')
  const count = form.questions.length

  function move(index, to) {
    const { id } = form.questions[index]
    setForm(moveQuestion(form, index, to))
    setAnnouncement(`Đã chuyển câu ${index + 1} thành câu ${to + 1}.`)
    // Đổi chỗ xong thì thẻ có thể mất tiêu điểm, trả lại để bấm tiếp bằng bàn phím.
    requestAnimationFrame(() => document.getElementById(`cau-${id}`)?.focus())
  }

  function remove(index) {
    setForm(removeQuestion(form, index))
    setAnnouncement(`Đã xóa câu ${index + 1}.`)
  }

  function add() {
    const question = emptyQuestion()
    setForm({ ...form, questions: [...form.questions, question] })
    setOpenId(question.id)
    requestAnimationFrame(() => document.getElementById(`cau-${question.id}`)?.focus())
  }

  return (
    <div className="grid grid-cols-1 gap-3">
      <p className="rounded-xl bg-ice-sky px-4 py-3 text-sm font-medium leading-6 text-ice-navy">Câu 1 luôn là câu trong video. Bạn nào bấm từ video vào sẽ gặp câu này đầu tiên.</p>
      <p aria-live="polite" className="sr-only">{announcement}</p>
      <ol className="grid grid-cols-1 gap-2">
        {form.questions.map((question, index) => {
          const open = openId === question.id
          const issues = getQuestionIssues(question, form.passages)
          return (
            <li className="rounded-xl border border-slate-200 bg-white" key={question.id}>
              <div className="flex flex-wrap items-center gap-x-1 p-1.5">
                <button
                  aria-expanded={open}
                  className="flex min-h-12 min-w-0 flex-1 basis-64 items-center gap-3 rounded-lg px-2 py-1 text-left hover:bg-slate-50"
                  id={`cau-${question.id}`}
                  onClick={() => setOpenId(open ? '' : question.id)}
                  type="button"
                >
                  <Icon className={`text-slate-500 transition-transform ${open ? 'rotate-90' : ''}`} name="chevronRight" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <strong className="text-sm text-ice-navy">Câu {index + 1}</strong>
                      {index === 0 && <Badge tone="info">Câu trong video</Badge>}
                      {question.answer && <Badge>Đáp án {question.answer}</Badge>}
                      {issues.length > 0 && <Badge tone="wait">{issues.join(', ')}</Badge>}
                    </span>
                    <span className="block truncate text-sm text-slate-600">{shorten(question.text) || 'Chưa có đề bài'}</span>
                  </span>
                </button>
                {!locked && (
                  <div className="ml-auto flex">
                    <IconBtn disabled={index === 0} icon="arrowUp" label={`Đưa câu ${index + 1} lên`} onClick={() => move(index, index - 1)} />
                    <IconBtn disabled={index === count - 1} icon="arrowDown" label={`Đưa câu ${index + 1} xuống`} onClick={() => move(index, index + 1)} />
                    <IconBtn className="hover:bg-red-50 hover:text-red-700" icon="trash" label={`Xóa câu ${index + 1}`} onClick={() => remove(index)} />
                  </div>
                )}
              </div>
              {open && (
                <>
                  <QuestionFields form={form} index={index} question={question} setForm={setForm} />
                  {!locked && index > 0 && <div className="px-4 pb-4"><Btn icon="arrowUp" onClick={() => move(index, 0)}>Dùng làm câu trong video</Btn></div>}
                </>
              )}
            </li>
          )
        })}
      </ol>
      {!count && <p className="py-3 text-center text-sm text-slate-600">Chưa có câu nào. Một tập có thể vài câu, vài chục câu, hoặc trọn đề 40 câu.</p>}
      {!locked && (
        <div className="flex flex-wrap gap-2">
          <Btn disabled={count >= MAX_QUESTIONS} icon="paper" onClick={onPickFromExam} variant="primary">Lấy câu từ đề có sẵn</Btn>
          <Btn icon="plus" onClick={onImport}>Thêm câu từ tệp</Btn>
          <Btn disabled={count >= MAX_QUESTIONS} icon="plus" onClick={add}>Thêm câu bằng tay</Btn>
        </div>
      )}
    </div>
  )
}
