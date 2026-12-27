import { useEffect, useRef, useState } from 'react'
import { askAssistant, MAX_QUESTION, toSpokenText } from '../../services/ai'
import { track } from '../../services/analytics'
import { WavingMascot } from '../Brand'
import { Icon } from '../Icon'
import { Button } from '../ui'
import { AnswerText } from './AnswerText'

const HISTORY_KEY = 'ice-chat'
const MAX_HISTORY = 30
const SUGGESTIONS = [
  'Mình mất gốc thì bắt đầu từ đâu?',
  'Cách làm bài sắp xếp câu?',
  'Khi nào dùng thì hiện tại hoàn thành?',
  'Khóa Masterclass học những gì?',
]

function readHistory() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(HISTORY_KEY))
    return Array.isArray(saved)
      ? saved.filter((item) => ['user', 'assistant'].includes(item?.role) && typeof item.content === 'string')
          .map((item) => ({ ...item, actions: Array.isArray(item.actions) ? item.actions : [] }))
      : []
  } catch {
    return []
  }
}

function saveHistory(messages) {
  try {
    if (messages.length) sessionStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-MAX_HISTORY)))
    else sessionStorage.removeItem(HISTORY_KEY)
  } catch {
    // Trình duyệt chặn bộ nhớ thì chỉ mất lịch sử khi đóng khung chat.
  }
}

// Không để bộ đếm "bấm gọi ICE" ghi nhận cuộc gọi tới đường dây hỗ trợ.
const callHelp = (event) => event.stopPropagation()

function Message({ message, onNavigate }) {
  if (message.role === 'user') {
    return (
      <li className="ml-10 justify-self-end whitespace-pre-wrap rounded-3xl rounded-br-lg bg-ice-navy px-4 py-3 leading-relaxed text-white [overflow-wrap:anywhere]">
        <span className="sr-only">Bạn hỏi: </span>{message.content}
      </li>
    )
  }
  return (
    <li className="mr-4 justify-self-start">
      <div className="rounded-3xl rounded-bl-lg bg-ice-mist px-4 py-3">
        <span className="sr-only">Trợ lý trả lời: </span>
        {message.source === 'prepared' && <p className="mb-2 text-sm font-bold text-ice-gold-700">Câu trả lời soạn sẵn, không phải AI</p>}
        <AnswerText text={message.content} />
        {message.stopped && <p className="mt-2 text-sm text-ice-muted">Bạn đã dừng câu trả lời.</p>}
        {message.cut && <p className="mt-2 text-sm text-ice-muted">Câu trả lời bị ngắt giữa chừng.</p>}
      </div>
      {message.source === 'safety' && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button href="tel:111" onClick={callHelp} size="sm"><Icon name="phone" /> Gọi 111</Button>
          <Button href="tel:115" onClick={callHelp} size="sm" variant="white"><Icon name="phone" /> Gọi 115</Button>
        </div>
      )}
      {message.actions.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {message.actions.map((action) => (
            <Button key={action.to} onClick={onNavigate} size="sm" to={action.to} variant="white">{action.label}</Button>
          ))}
        </div>
      )}
    </li>
  )
}

export function ChatPanel({ onClose }) {
  const [messages, setMessages] = useState(readHistory)
  const [pending, setPending] = useState(null)
  const [draft, setDraft] = useState('')
  const [announcement, setAnnouncement] = useState('')
  const dialogRef = useRef(null)
  const titleRef = useRef(null)
  const inputRef = useRef(null)
  const logRef = useRef(null)
  const followRef = useRef(true)
  const requestRef = useRef(null)
  const busy = pending !== null
  const last = messages.at(-1)
  const canRetry = !busy && last && (last.role === 'user' || last.source === 'prepared' || last.cut || last.stopped)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
    // Đặt vào tiêu đề, không vào ô nhập: bàn phím điện thoại bật lên sẽ che hết câu gợi ý.
    titleRef.current.focus()
    return () => requestRef.current?.abort()
  }, [])

  useEffect(() => { saveHistory(messages) }, [messages])

  useEffect(() => {
    // Người đọc đang kéo lên xem lại thì không giật xuống.
    if (followRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [messages, pending])

  const close = () => dialogRef.current?.close()

  async function ask(question, before = messages) {
    const content = question.trim().slice(0, MAX_QUESTION)
    if (!content || requestRef.current) return
    const request = new AbortController()
    requestRef.current = request
    const next = [...before, { role: 'user', content, actions: [] }]
    followRef.current = true
    setMessages(next)
    setPending('')
    setAnnouncement('Trợ lý đang trả lời.')
    track('chat_asked')
    const answer = await askAssistant(next, { signal: request.signal, onText: setPending })
    // Đã xóa cuộc trò chuyện hoặc đã đóng khung trong lúc chờ.
    if (requestRef.current !== request) return
    requestRef.current = null
    const { text, ...rest } = answer
    setMessages([...next, { role: 'assistant', content: text, ...rest }])
    setPending(null)
    setAnnouncement(answer.stopped ? 'Đã dừng câu trả lời.' : toSpokenText(text))
  }

  function submit(event) {
    event.preventDefault()
    if (busy || !draft.trim()) return
    ask(draft)
    setDraft('')
  }

  function retry() {
    const index = messages.findLastIndex((message) => message.role === 'user')
    if (index < 0) return
    ask(messages[index].content, messages.slice(0, index))
    inputRef.current?.focus()
  }

  function clear() {
    requestRef.current?.abort()
    requestRef.current = null
    setMessages([])
    setPending(null)
    setAnnouncement('Đã xóa cuộc trò chuyện.')
    titleRef.current?.focus()
  }

  return (
    <dialog
      aria-labelledby="chat-title"
      className="fixed inset-x-0 bottom-0 top-auto m-0 h-[min(46rem,92dvh)] max-h-none w-full max-w-none flex-col overflow-hidden rounded-t-3xl bg-white p-0 text-left text-ice-text shadow-sheet backdrop:bg-ice-ink/50 open:flex sm:bottom-6 sm:left-auto sm:right-6 sm:h-[min(42rem,calc(100dvh-3rem))] sm:w-[27rem] sm:rounded-3xl"
      onClick={(event) => { if (event.target === event.currentTarget) close() }}
      onClose={onClose}
      ref={dialogRef}
    >
      <header className="on-navy flex items-center gap-2 bg-ice-navy py-2 pl-3 pr-2 text-white">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white"><WavingMascot className="w-10" mini /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold leading-snug text-white outline-none" id="chat-title" ref={titleRef} tabIndex={-1}>Trợ lý ICE</h2>
          <p className="text-sm text-white/80">Trợ lý AI, không phải người thật</p>
        </div>
        {messages.length > 0 && (
          <button aria-label="Xóa cuộc trò chuyện" className="grid size-12 place-items-center rounded-xl hover:bg-white/12" onClick={clear} title="Xóa cuộc trò chuyện" type="button">
            <Icon name="trash" />
          </button>
        )}
        <button aria-label="Đóng trợ lý" className="grid size-12 place-items-center rounded-xl hover:bg-white/12" onClick={close} type="button">
          <Icon name="close" size="1.5rem" />
        </button>
      </header>

      <div
        aria-label="Cuộc trò chuyện"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5"
        onScroll={({ currentTarget: log }) => { followRef.current = log.scrollHeight - log.scrollTop - log.clientHeight < 60 }}
        ref={logRef}
        role="region"
        tabIndex={0}
      >
        {!messages.length && (
          <div>
            <WavingMascot className="mx-auto mb-4 w-44" />
            <p className="leading-relaxed">Chào bạn! Mình chỉ trả lời về tiếng Anh thi THPT và ICE English: ngữ pháp, từ vựng, cách làm bài, khóa học.</p>
            <ul className="mt-4 grid gap-2">
              {SUGGESTIONS.map((question) => (
                <li key={question}>
                  <button
                    className="min-h-11 w-full rounded-2xl border-2 border-ice-line px-4 py-2 text-left font-semibold text-ice-navy hover:bg-ice-sky"
                    onClick={() => { ask(question); titleRef.current?.focus() }}
                    type="button"
                  >
                    {question}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <ol className="grid gap-4">
          {messages.map((message, index) => <Message key={index} message={message} onNavigate={close} />)}
          {busy && (
            <li className="mr-4 justify-self-start rounded-3xl rounded-bl-lg bg-ice-mist px-4 py-3">
              {pending ? <AnswerText text={pending} /> : <p className="text-ice-muted animate-pulse">Đang nghĩ...</p>}
            </li>
          )}
        </ol>
        {canRetry && (
          <button className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 font-semibold text-ice-blue hover:bg-ice-sky" onClick={retry} type="button">
            <Icon name="refresh" /> Hỏi lại câu này
          </button>
        )}
      </div>
      {/* Đọc một lần khi trả lời xong, không đọc từng chữ đang chạy. */}
      <p aria-live="polite" className="sr-only">{announcement}</p>

      <form className="border-t border-ice-line px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3" onSubmit={submit}>
        <div className="flex items-end gap-2">
          <textarea
            aria-describedby="chat-note"
            aria-label="Câu hỏi của bạn"
            className="field field-sizing-content max-h-32 min-w-0 flex-1 resize-none"
            enterKeyHint="send"
            maxLength={MAX_QUESTION}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              // Bộ gõ tiếng Việt cũng dùng Enter để chốt chữ, lúc đó chưa được gửi.
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event)
            }}
            placeholder="Hỏi về tiếng Anh hoặc ICE"
            ref={inputRef}
            rows={1}
            value={draft}
          />
          <Button
            aria-label={busy ? 'Dừng trả lời' : 'Gửi câu hỏi'}
            className="size-13 shrink-0 p-0"
            onClick={busy ? (event) => { event.preventDefault(); requestRef.current?.abort() } : undefined}
            type="submit"
            variant={busy ? 'white' : 'gold'}
          >
            {busy ? <span aria-hidden="true" className="size-4 rounded-sm bg-ice-navy" /> : <Icon name="send" />}
          </Button>
        </div>
        <p className="mt-2 text-sm text-ice-muted" id="chat-note">AI có thể sai, đừng gửi số điện thoại hay mật khẩu.</p>
      </form>
    </dialog>
  )
}
