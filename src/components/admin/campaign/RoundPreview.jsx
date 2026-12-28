import { useState } from 'react'
import { ExamText, Options } from '../../campaign/QuestionCard'
import { Btn, Modal } from './bits'
import { BUTTONS, formatMoment } from './logic'

/** Từng câu ở khổ điện thoại, dùng chính thẻ câu hỏi của trang học sinh. Bấm một lựa chọn để xem lời giải. */
export function RoundPreview({ form, onClose }) {
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState('')
  const count = form.questions.length
  const question = form.questions[index]
  const passage = question?.passage && form.passages[question.passage]

  function go(next) {
    setIndex(next)
    setPicked('')
  }

  return (
    <Modal
      footer={count > 0 && <>
        <Btn disabled={index === 0} icon="arrowLeft" onClick={() => go(index - 1)}>Câu trước</Btn>
        <Btn disabled={index >= count - 1} onClick={() => go(index + 1)} variant="primary">Câu tiếp</Btn>
      </>}
      onClose={onClose}
      title="Xem như học sinh"
    >
      <div className="mx-auto max-w-md">
        <p className="text-xl font-extrabold text-ice-navy">{form.title || 'Chưa có tên tập'}</p>
        <p className="mt-1 text-sm text-ice-muted">{[form.topic, form.source, `${count} câu`, `${form.minutes || count} phút`].filter(Boolean).join(', ')}</p>
        {question ? (
          <div className="sheet mt-4 px-4 py-4">
            <p className="mb-3 text-[0.95rem]"><strong className="text-ice-navy">Câu {index + 1}/{count}</strong>{index === 0 && <span className="text-ice-muted">, câu trong video</span>}</p>
            {passage && <ExamText className="mb-4 max-h-72 overflow-y-auto rounded-xl bg-ice-mist p-4 text-[1.08rem] leading-relaxed">{passage}</ExamText>}
            <ExamText className="mb-3.5 text-[1.15rem] font-bold leading-snug">{question.text || 'Chưa có đề bài'}</ExamText>
            <Options onPick={setPicked} picked={picked} question={question} revealed={Boolean(picked)} />
            <div aria-live="polite">
              {picked && <ExamText className="mt-4 !font-sans leading-relaxed !text-ice-text">{question.explanation || 'Chưa có lời giải'}</ExamText>}
            </div>
          </div>
        ) : <p className="mt-4 text-ice-muted">Bài chưa có câu nào.</p>}
        <div className="mt-5 grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-4 text-center">
          <p className="text-sm text-slate-600">Sau khi có điểm, học sinh thấy</p>
          {form.inviteLine && <p className="font-semibold text-ice-navy">{form.inviteLine}</p>}
          <p className="font-bold text-ice-navy">Nút nổi bật: {BUTTONS.find((button) => button.value === form.mainButton)?.label}</p>
          <p className="text-sm text-slate-600">{form.noSession || !form.sessionAt ? 'Tập này không có buổi chữa chung.' : `Buổi chữa chung: ${formatMoment(form.sessionAt)}`}</p>
        </div>
      </div>
    </Modal>
  )
}
