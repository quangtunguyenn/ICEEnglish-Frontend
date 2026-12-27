import { useRef, useState } from 'react'
import { ExamQuestion } from '../ExamQuestion'
import { Icon } from '../Icon'
import { PassageViewer } from '../PassageViewer'
import { Bubble, Button } from '../ui'

function QuestionDot({ question, answers, markedQuestions, onSelect, size }) {
  const number = question.displayNumber ?? question.orderIndex
  const answered = answers[question.id] != null
  const marked = Boolean(markedQuestions[question.id])
  return (
    <button
      aria-label={`Câu ${number}${answered ? ', đã trả lời' : ', chưa trả lời'}${marked ? ', đang đánh dấu' : ''}`}
      className={`exam-question-dot bubble ${marked || answered ? '' : 'hover:bg-ice-gold-100'}`}
      data-on={marked ? 'gold' : answered ? 'navy' : undefined}
      onClick={() => onSelect(question)}
      style={{ '--bubble': size }}
      type="button"
    >
      {number}
    </button>
  )
}

/**
 * Vùng làm bài dùng chung cho luyện đề, thi thử và bài tập.
 * Máy tính: bài đọc và câu hỏi cạnh nhau, dải ô tròn ở dưới.
 * Điện thoại: chuyển qua lại bằng hai tab, phiếu trả lời mở từ thanh dưới.
 */
export function ExamWorkspace({
  parts, partIndex, answers, markedQuestions, questionRefs,
  allowHighlight = true, disabled = false,
  onAnswer, onToggleMark, onGoToQuestion, onPreviousPart, onNextPart, onSubmit,
  status, onSave,
}) {
  const [highlights, setHighlights] = useState({})
  const [mobileTabs, setMobileTabs] = useState({})
  const sheetRef = useRef(null)
  const part = parts[partIndex]
  const partKey = part.id || part.partId || String(partIndex)
  const hasPassage = Boolean(String(part.passageText || '').trim())
  const tab = hasPassage ? mobileTabs[partKey] ?? 'passage' : 'questions'
  const setTab = (value, key = partKey) => setMobileTabs((current) => ({ ...current, [key]: value }))
  const questions = parts.flatMap((item) => item.questions)
  const answeredCount = questions.filter((question) => answers[question.id] != null).length
  const numbers = part.questions.map((question) => question.displayNumber ?? question.orderIndex)
  const range = numbers.length > 1 ? `Câu ${numbers[0]} đến ${numbers.at(-1)}` : `Câu ${numbers[0]}`

  function selectQuestion(question) {
    const nextPartIndex = parts.findIndex((item) => item.questions.some(({ id }) => id === question.id))
    const nextPart = parts[nextPartIndex]
    setTab('questions', nextPart.id || nextPart.partId || String(nextPartIndex))
    sheetRef.current?.close()
    onGoToQuestion(nextPartIndex, nextPart.questions.findIndex(({ id }) => id === question.id))
  }

  const dots = (size, className) => parts.map((item, index) => (
    <div className={className(index === partIndex)} key={item.id || item.partId || index}>
      {item.questions.map((question) => (
        <QuestionDot answers={answers} key={question.id} markedQuestions={markedQuestions} onSelect={selectQuestion} question={question} size={size} />
      ))}
    </div>
  ))

  return (
    <>
      <div aria-label="Điều khiển bài thi" className="flex shrink-0 items-center gap-4 border-b border-ice-line bg-white px-3 py-2 sm:px-5 max-lg:hidden" role="toolbar">
        <p className="min-w-0 flex-1 truncate font-semibold text-ice-navy">
          Phần {partIndex + 1}/{parts.length}<span className="ml-3 font-normal text-ice-muted">{range}</span>
        </p>
        <div className="flex gap-2.5">
          <Button disabled={partIndex === 0} onClick={onPreviousPart} size="sm" variant="white"><Icon name="arrowLeft" /> Quay lại</Button>
          <Button disabled={partIndex >= parts.length - 1} onClick={onNextPart} size="sm" variant="navy">Tiếp theo <Icon name="arrowRight" /></Button>
        </div>
        <div className="flex flex-1 items-center justify-end gap-4">
          {status}
          {onSave && <Button disabled={disabled} onClick={onSave} size="sm" variant="white">Lưu</Button>}
          <p className="whitespace-nowrap font-semibold text-ice-navy">Số câu đã trả lời: <span className="tabular-nums">{answeredCount} / {questions.length}</span></p>
        </div>
      </div>

      {hasPassage && (
        <div className="grid shrink-0 grid-cols-2 gap-1 border-b border-ice-line bg-ice-sky p-1 lg:hidden" role="tablist">
          {[['passage', 'Bài đọc'], ['questions', range]].map(([value, label]) => (
            <button
              aria-selected={tab === value}
              className={`min-h-11 rounded-lg font-bold transition-colors ${tab === value ? 'bg-white text-ice-navy shadow-sm' : 'text-ice-muted'}`}
              key={value}
              onClick={() => setTab(value)}
              role="tab"
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <div className={`grid min-h-0 flex-1 bg-white ${hasPassage ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:divide-x lg:divide-ice-line' : ''}`}>
        {hasPassage && (
          <div className={`relative min-h-0 overflow-y-auto overscroll-contain bg-ice-paper ${tab === 'passage' ? '' : 'max-lg:hidden'}`} tabIndex={0}>
            <PassageViewer
              allowHighlight={allowHighlight}
              key={partKey}
              onContentChange={(content) => setHighlights((current) => ({ ...current, [partKey]: content }))}
              savedContent={highlights[partKey]}
              text={part.passageText}
              title={part.title || part.passageTitle}
            />
            <div className="px-5 pb-8 lg:hidden">
              <Button className="w-full" onClick={() => setTab('questions')} variant="navy">Trả lời {range.toLocaleLowerCase('vi-VN')} <Icon name="arrowRight" /></Button>
            </div>
          </div>
        )}
        <section aria-label={range} className={`relative min-h-0 overflow-y-auto overscroll-contain bg-white ${tab === 'questions' ? '' : 'max-lg:hidden'} ${hasPassage ? '' : '*:mx-auto *:max-w-3xl'}`} tabIndex={0}>
          {part.questions.map((question) => (
            <ExamQuestion
              allowHighlight={allowHighlight}
              answer={answers[question.id]}
              disabled={disabled}
              highlightedContent={highlights[question.id]}
              key={question.id}
              marked={markedQuestions[question.id]}
              onAnswer={onAnswer}
              onContentChange={(content, contentKey) => setHighlights((current) => ({
                ...current,
                [question.id]: { ...current[question.id], [contentKey]: content },
              }))}
              onToggleMark={onToggleMark}
              question={question}
              questionRef={(element) => { questionRefs.current[question.id] = element }}
            />
          ))}
        </section>
      </div>

      <nav aria-label="Phiếu trả lời" className="hidden shrink-0 justify-center gap-1 overflow-x-auto border-t border-ice-line bg-white px-3 py-2 [scrollbar-width:thin] lg:flex">
        {dots('min(1.72rem, 2.02vw)', (current) => `flex gap-[0.2rem] rounded-full p-1 ${current ? 'bg-ice-gold-200' : ''}`)}
      </nav>

      <div className="grid shrink-0 grid-cols-[3.25rem_1fr_3.25rem] gap-2 border-t border-ice-line bg-white px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2.5 lg:hidden">
        <Button aria-label="Phần trước" className="px-0" disabled={partIndex === 0} onClick={onPreviousPart} size="sm" variant="white"><Icon name="arrowLeft" /></Button>
        <Button onClick={() => sheetRef.current?.showModal()} size="sm" variant="white">
          Phiếu trả lời <span className="tabular-nums">{answeredCount}/{questions.length}</span>
        </Button>
        <Button aria-label="Phần tiếp theo" className="px-0" disabled={partIndex >= parts.length - 1} onClick={onNextPart} size="sm" variant="navy"><Icon name="arrowRight" /></Button>
      </div>

      <dialog
        aria-label="Phiếu trả lời"
        className="mx-auto mb-0 mt-auto max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-ice-paper p-0 text-ice-navy backdrop:bg-ice-ink/60 open:animate-rise"
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close() }}
        ref={sheetRef}
      >
        <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
          <div className="flex items-center justify-between">
            <p className="text-xl font-extrabold">Phiếu trả lời</p>
            <button aria-label="Đóng" className="-mr-2 grid size-11 place-items-center rounded-xl" onClick={() => sheetRef.current?.close()} type="button"><Icon name="close" size="1.5rem" /></button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {dots('min(2.6rem, 9.6vw)', (current) => `flex flex-wrap gap-2 rounded-3xl p-1.5 ${current ? 'bg-ice-gold-200' : ''}`)}
          </div>
          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
            <span className="flex items-center gap-2"><Bubble on="navy" size="1rem" /> Đã trả lời</span>
            <span className="flex items-center gap-2"><Bubble on="gold" size="1rem" /> Đánh dấu xem lại</span>
            <span className="flex items-center gap-2"><Bubble size="1rem" /> Còn trống</span>
          </p>
          <div className="mt-5 grid grid-cols-[auto_1fr] gap-3">
            {onSave && <Button disabled={disabled} onClick={() => { onSave(); sheetRef.current?.close() }} variant="white">Lưu</Button>}
            <Button className={onSave ? '' : 'col-span-2'} disabled={disabled} onClick={() => { sheetRef.current?.close(); onSubmit() }}>Nộp bài</Button>
          </div>
        </div>
      </dialog>
    </>
  )
}
