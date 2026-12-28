import { useMemo, useState } from 'react'
import { Btn, Modal } from './bits'
import { getQuestionIssues, isCloze, MAX_QUESTIONS, parseQuestions, shorten } from './logic'

/** Dán hoặc chọn tệp JSON của đề để thêm câu vào tập. Dán một đoạn cắt giữa chừng cũng đọc được. */
export function QuestionImport({ count, onAdd, onClose }) {
  const [text, setText] = useState('')
  const [replace, setReplace] = useState(false)
  const { questions, error } = useMemo(() => {
    if (!text.trim()) return { questions: [], error: '' }
    try { return { questions: parseQuestions(text), error: '' } } catch (failure) { return { questions: [], error: failure.message } }
  }, [text])
  const broken = questions.filter((question) => getQuestionIssues(question).length > 0).length
  const lost = questions.filter((question) => isCloze(question.type) && !question.passageText).length
  const total = questions.length + (replace ? 0 : count)
  const problem = error || [
    broken > 0 && `Có ${broken} câu thiếu đề, lựa chọn, đáp án hoặc lời giải. Thêm vào rồi bạn sửa tiếp được.`,
    lost > 0 && `Có ${lost} câu điền từ không kèm bài đọc. Bạn dán cả phần "passage_text" ở trên các câu đó.`,
  ].filter(Boolean).join(' ')

  async function read(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) setText(await file.text())
  }

  return (
    <Modal
      footer={<>
        <p aria-live="polite" className="mr-auto self-center text-sm font-medium text-slate-700">{total > MAX_QUESTIONS ? `Một tập tối đa ${MAX_QUESTIONS} câu, đang là ${total} câu.` : questions.length ? `Đọc được ${questions.length} câu. Tập sẽ có ${total} câu.` : ''}</p>
        <Btn disabled={!questions.length || total > MAX_QUESTIONS} onClick={() => onAdd(questions, replace)} variant="primary">{questions.length ? `Thêm ${questions.length} câu` : 'Thêm vào tập'}</Btn>
      </>}
      onClose={onClose}
      title="Thêm câu từ tệp"
      wide
    >
      <div className="grid grid-cols-1 gap-4">
        <label className="grid gap-2 font-semibold text-ice-navy">Chọn tệp đề (.json, .txt)
          <input accept="application/json,.json,text/plain,.txt" className="min-h-11 font-normal text-slate-700 file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-xl file:border file:border-slate-300 file:bg-white file:px-4 file:font-semibold file:text-ice-navy" onChange={read} type="file" />
        </label>
        <label className="grid gap-2 font-semibold text-ice-navy">Hoặc dán nội dung vào đây
          <textarea className="min-h-48 w-full rounded-xl border border-slate-300 p-3 font-mono text-sm font-normal text-slate-900" onChange={(event) => setText(event.target.value)} spellCheck={false} value={text} />
        </label>
        {problem && <p className={`rounded-xl px-4 py-3 text-sm font-medium ${error ? 'bg-red-50 text-red-800' : 'bg-amber-50 text-amber-900'}`} role="alert">{problem}</p>}
        {count > 0 && <label className="flex min-h-11 items-center gap-3 font-medium"><input checked={replace} className="size-5 accent-ice-navy" onChange={(event) => setReplace(event.target.checked)} type="checkbox" /> Bỏ {count} câu đang có, chỉ dùng các câu mới</label>}
        {questions.length > 0 && (
          <ol className="grid grid-cols-1 gap-1 rounded-xl border border-slate-200 p-3 text-sm">
            {questions.map((question, index) => <li className="flex gap-3 py-1" key={question.id}><strong className="w-8 shrink-0 text-ice-navy">{index + 1}</strong><span className="min-w-0 flex-1 truncate">{shorten(question.text) || 'Chưa có đề bài'}</span><span className="shrink-0 font-semibold">Đáp án {question.answer || '?'}</span></li>)}
          </ol>
        )}
      </div>
    </Modal>
  )
}
