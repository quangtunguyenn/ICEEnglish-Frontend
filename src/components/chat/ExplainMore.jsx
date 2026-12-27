import { useEffect, useRef, useState } from 'react'
import { explainAnswer, toSpokenText } from '../../services/ai'
import { track } from '../../services/analytics'
import { Icon } from '../Icon'
import { Button } from '../ui'
import { AnswerText } from './AnswerText'

/**
 * Nút "Giảng kỹ hơn" đặt ngay dưới lời giải chính thức. Thiếu đáp án hoặc lời giải thì không hiện,
 * vì AI chỉ được giảng dựa trên hai thứ đó.
 */
export function ExplainMore({ question, options, correct, picked, official, passage, level, className = '' }) {
  const [state, setState] = useState({ status: 'idle', text: '' })
  const requestRef = useRef(null)
  const boxRef = useRef(null)
  const resultRef = useRef(null)
  const { status, text } = state
  const busy = status === 'loading'

  useEffect(() => () => requestRef.current?.abort(), [])

  if (!question || !['A', 'B', 'C', 'D'].includes(correct) || !options?.[correct] || !official) return null

  async function explain() {
    const request = new AbortController()
    requestRef.current = request
    setState({ status: 'loading', text: '' })
    track('ai_explained')
    try {
      const answer = await explainAnswer({ question, options, correct, picked, official, passage, level }, {
        signal: request.signal,
        onText: (partial) => setState({ status: 'loading', text: partial }),
      })
      const finished = !answer.stopped && !answer.cut
      // Giảng xong thì nút biến mất, đưa vị trí bàn phím sang lời giảng để không bị rơi về đầu trang.
      if (finished && boxRef.current?.contains(document.activeElement)) resultRef.current?.focus()
      setState({ status: finished ? 'done' : 'cut', text: answer.text })
    } catch (error) {
      setState({ status: 'failed', text: '', message: error.message })
    }
  }

  return (
    <div className={className} ref={boxRef}>
      {busy ? (
        <Button onClick={() => requestRef.current?.abort()} size="sm" variant="white">
          <span aria-hidden="true" className="size-3.5 rounded-sm bg-ice-navy" /> Dừng
        </Button>
      ) : status !== 'done' && (
        <Button onClick={explain} size="sm" variant="white">
          <Icon name={status === 'idle' ? 'bulb' : 'refresh'} /> {status === 'idle' ? 'Giảng kỹ hơn' : 'Giảng lại'}
        </Button>
      )}
      {(busy || text) && (
        <div aria-label="AI giảng thêm" className="mt-3 rounded-2xl border-2 border-ice-line bg-white p-4 outline-none sm:p-5" ref={resultRef} role="group" tabIndex={-1}>
          <p className="mb-2 font-bold text-ice-navy">AI giảng thêm</p>
          {text ? <AnswerText text={text} /> : <p className="text-ice-muted motion-safe:animate-pulse">Đang soạn lời giảng...</p>}
          {status === 'cut' && <p className="mt-2 text-sm text-ice-muted">Lời giảng dừng giữa chừng.</p>}
          <p className="mt-3 text-sm text-ice-muted">AI có thể sai. Khi khác nhau, bạn theo lời giải chính thức ở trên.</p>
        </div>
      )}
      {status === 'failed' && <p className="mt-2 leading-relaxed text-ice-wrong">{state.message}</p>}
      <p aria-live="polite" className="sr-only">
        {busy ? 'AI đang soạn lời giảng.' : status === 'failed' ? state.message : toSpokenText(text)}
      </p>
    </div>
  )
}
