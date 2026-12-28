import { useEffect, useMemo, useState } from 'react'
import { getApiErrorMessage } from '../../../services/api'
import { deleteRound, getExamChoices, getRoundStats, saveRound } from '../../../services/campaignAdmin'
import { Icon } from '../../Icon'
import { Badge, Btn, Card, CheckField, ConfirmDialog, ErrorLine, SelectField, TextField } from './bits'
import { ExamOptions, ExamPicker } from './ExamPicker'
import {
  addExamQuestions, BUTTONS, changeOpensOn, closingDay, countEntries, formatDate, formatMoment, getChecklist, getRestingSchool, getRoundState, getSaveErrors,
  isMonday, MAX_QUESTIONS, newForm, OTHER_SCHOOL, STATE_LABELS, toContent, toForm, toRequest,
} from './logic'
import { QuestionEditor } from './QuestionEditor'
import { RoundPreview } from './RoundPreview'

const STATE_TONES = { draft: 'plain', waiting: 'info', live: 'good', past: 'plain' }

/** Mỗi cỡ bài học sinh thấy một kiểu, nói trước để ICE chọn cho đúng. */
function describeSize(count) {
  if (!count) return ''
  if (count < 5) return `${count} câu: học sinh thấy đúng mấy câu, chưa có điểm ước lượng.`
  if (count < 40) return `${count} câu: học sinh thấy Điểm giả sử kèm khoảng dao động.`
  return 'Trọn đề 40 câu: học sinh thấy đúng điểm bài làm.'
}

export function StateBadge({ state }) {
  return <Badge tone={STATE_TONES[state]}>{STATE_LABELS[state]}</Badge>
}

function Checklist({ items, reviewed, onReviewed }) {
  return (
    <ul className="grid grid-cols-1 gap-1">
      {items.map((item) => (
        <li key={item.id}>
          {item.id === 'reviewed'
            ? <CheckField checked={reviewed} onChange={(event) => onReviewed(event.target.checked)}>{item.label}<span className="block font-normal text-slate-600">Sửa câu hỏi thì phải soát và đánh dấu lại.</span></CheckField>
            : (
              <p className="flex min-h-11 items-center gap-3 text-sm font-semibold text-slate-800">
                <Icon className={item.ok ? 'text-emerald-700' : 'text-amber-700'} name={item.ok ? 'check' : 'close'} strokeWidth={3} />
                <span className="min-w-0">{item.label}<span className="font-normal text-slate-600">: {item.ok ? 'xong' : 'chưa'}</span>
                  {item.detail && !item.ok && <span className="block font-normal text-slate-600">{item.detail}.</span>}
                </span>
              </p>
            )}
        </li>
      ))}
    </ul>
  )
}

/** Soạn một tuần. `round` trống là tuần mới. */
export function RoundEditor({ round, rounds, today, onSaved, onDeleted, onClose, onDirtyChange }) {
  const [form, setForm] = useState(() => (round ? toForm(round) : newForm(rounds, today)))
  const [baseline, setBaseline] = useState(() => JSON.stringify(toRequest(form, false)))
  const [savedContent, setSavedContent] = useState(() => JSON.stringify(toContent(form)))
  // Nhớ đã soát đúng bản nào: câu hỏi đổi là dấu soát tự mất.
  const [reviewedContent, setReviewedContent] = useState('')
  const [exams, setExams] = useState(null)
  const [stats, setStats] = useState(null)
  const [loadErrors, setLoadErrors] = useState({})
  const [attempt, setAttempt] = useState(0)
  const [dialog, setDialog] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const week = round?.week
  const published = Boolean(round?.published)
  const state = round ? getRoundState(round, rounds, today) : 'draft'
  const content = JSON.stringify(toContent(form))
  const dirty = JSON.stringify(toRequest(form, false)) !== baseline
  const reviewed = form.questions.length > 0 && reviewedContent === content
  const entries = countEntries(stats)
  const locked = week !== undefined && (!stats || entries > 0)

  useEffect(() => { onDirtyChange(dirty) }, [dirty, onDirtyChange])
  useEffect(() => () => onDirtyChange(false), [onDirtyChange])

  useEffect(() => {
    let active = true
    getExamChoices()
      .then((list) => { if (active) { setExams(list); setLoadErrors((current) => ({ ...current, exams: '' })) } })
      .catch((failure) => { if (active) setLoadErrors((current) => ({ ...current, exams: getApiErrorMessage(failure, 'Chưa tải được danh sách đề.') })) })
    return () => { active = false }
  }, [attempt])

  useEffect(() => {
    if (week === undefined) return undefined
    let active = true
    getRoundStats(week)
      .then((result) => { if (active) { setStats(result); setLoadErrors((current) => ({ ...current, stats: '' })) } })
      .catch((failure) => { if (active) setLoadErrors((current) => ({ ...current, stats: getApiErrorMessage(failure, 'Chưa tải được bài làm của tuần.') })) })
    return () => { active = false }
  }, [attempt, week])

  const publishedExams = useMemo(() => exams?.filter((exam) => exam.status === 'PUBLISHED' && exam.examType !== 'HOMEWORK') ?? null, [exams])
  const checklist = getChecklist(form, { reviewed, publishedExamIds: publishedExams?.map((exam) => exam.id) ?? null })
  // Tuần đã duyệt mà chỉ sửa giờ hay lời mời thì không bắt soát lại đáp án.
  const missing = checklist.filter((item) => !item.ok && !(item.id === 'reviewed' && published && content === savedContent))
  const resting = getRestingSchool({ opensOn: form.opensOn }, rounds)
  const schools = (stats?.schools ?? []).filter((item) => item.school !== OTHER_SCHOOL)

  const set = (patch) => { setNotice(''); setForm((current) => ({ ...current, ...patch })) }
  const changeForm = (next) => { setNotice(''); setForm(next) }

  function accept(saved, message) {
    const next = toForm(saved, form.questions.map((question) => question.id))
    // Máy chủ có thể trả lời chậm; chữ gõ thêm trong lúc chờ thì giữ lại.
    setForm((current) => (current === form ? next : current))
    setBaseline(JSON.stringify(toRequest(next, false)))
    setSavedContent(JSON.stringify(toContent(next)))
    // Máy chủ cắt khoảng trắng thừa nên bản lưu có thể khác vài ký tự; vẫn là bản vừa soát.
    if (reviewed) setReviewedContent(JSON.stringify(toContent(next)))
    setNotice(message)
    onSaved(saved)
  }

  async function save(publish) {
    const errors = getSaveErrors(form, round ? [] : rounds.map((item) => item.week))
    if (publish && missing.length) errors.push(`Còn thiếu trước khi duyệt: ${missing.map((item) => item.label.toLowerCase()).join('; ')}.`)
    setNotice('')
    setError(errors.join(' '))
    if (errors.length) return
    setBusy(true)
    try {
      const saved = await saveRound(Number(form.week), toRequest(form, publish))
      accept(saved, !publish ? 'Đã lưu nháp. Học sinh chưa thấy tuần này.'
        : saved.opensOn > today ? `Đã duyệt. Tuần này tự mở vào ${formatDate(saved.opensOn)}.` : 'Đã lưu. Học sinh thấy bản này trong ít phút nữa.')
    } catch (failure) {
      setError(getApiErrorMessage(failure, 'Chưa lưu được. Bạn thử lại nhé.'))
    } finally {
      setBusy(false)
    }
  }

  /** Gỡ bằng bản đang lưu trên máy chủ, nên gỡ được ngay cả khi đang sửa dở. */
  async function unpublish() {
    setBusy(true)
    setError('')
    try {
      onSaved(await saveRound(week, toRequest(toForm(round), false)))
      setNotice('Đã bỏ duyệt. Học sinh không còn thấy tuần này.')
      setDialog('')
    } catch (failure) {
      setError(getApiErrorMessage(failure, 'Chưa bỏ duyệt được. Bạn thử lại nhé.'))
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    setError('')
    try {
      await deleteRound(week)
      onDeleted(week)
    } catch (failure) {
      setError(getApiErrorMessage(failure, 'Chưa xóa được. Bạn thử lại nhé.'))
      setBusy(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Btn icon="arrowLeft" onClick={onClose} variant="ghost">Danh sách tuần</Btn>
        <h2 className="text-xl font-extrabold">{round ? `Tuần ${round.week}` : 'Tuần mới'}</h2>
        <StateBadge state={state} />
        <Btn className="sm:ml-auto" icon="play" onClick={() => setDialog('preview')}>Xem như học sinh</Btn>
      </div>

      <Card title="Thông tin tuần">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField disabled={Boolean(round)} hint={round ? 'Số tập giữ nguyên sau khi đã lưu.' : 'Tập đăng thêm giữa tuần thì lấy số chưa dùng, ví dụ 24.'} inputMode="numeric" label="Số tuần, cũng là số tập" max="60" min="0" onChange={(value) => set({ week: value })} type="number" value={form.week} />
          <TextField
            hint={!form.opensOn ? 'Theo kế hoạch là thứ Hai.' : `Bài mở từ 0:00, bảng trường khóa 18:00 Chủ nhật ${formatDate(closingDay(form.opensOn))}.${isMonday(form.opensOn) ? '' : ' Đây là tập đăng thêm giữa tuần, nên dùng chung buổi chữa của tập thứ Hai.'}`}
            label="Ngày mở"
            onChange={(value) => { setNotice(''); setForm((current) => changeOpensOn(current, value)) }}
            type="date"
            value={form.opensOn}
          />
          <TextField className="sm:col-span-2" label="Tên tập" maxLength={160} onChange={(title) => set({ title })} value={form.title} />
          <TextField label="Kiến thức" maxLength={120} onChange={(topic) => set({ topic })} value={form.topic} />
          <TextField hint="Ví dụ tên trường hoặc Sở và năm ra đề." label="Tên đề và nguồn" maxLength={160} onChange={(source) => set({ source })} value={form.source} />
          <TextField hint="Để trống thì tính mỗi câu một phút." inputMode="numeric" label="Số phút làm bài" max="120" min="1" onChange={(minutes) => set({ minutes })} type="number" value={form.minutes} />
          <TextField hint="Đường dẫn TikTok, Facebook hoặc YouTube." inputMode="url" label="Link video" maxLength={300} onChange={(videoUrl) => set({ videoUrl })} value={form.videoUrl} />
        </div>
      </Card>

      <Card description={`${describeSize(form.questions.length)} Tối đa ${MAX_QUESTIONS} câu, câu đầu là câu trong video.`} title="Bài của tuần">
        {locked && (
          <div className="mb-3 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
            {entries > 0
              ? `Đã có ${entries} bạn làm bài nên giữ nguyên số câu và thứ tự. Bạn vẫn sửa được chữ và đáp án, điểm sẽ tính lại. Đừng đổi chỗ bốn lựa chọn A, B, C, D.`
              : loadErrors.stats
                ? <>Chưa kiểm tra được đã có ai làm bài chưa, nên tạm khóa việc thêm, xóa, đổi thứ tự câu. <button className="min-h-11 font-bold underline" onClick={() => setAttempt((value) => value + 1)} type="button">Kiểm tra lại</button></>
                : 'Đang kiểm tra đã có ai làm bài chưa…'}
          </div>
        )}
        <QuestionEditor form={form} locked={locked} onPickFromExam={() => setDialog('exam')} setForm={changeForm} />
      </Card>

      <Card description="Phần học sinh thấy ngay sau khi có điểm." title="Lời mời">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField className="sm:col-span-2" label="Dòng lời mời" maxLength={240} onChange={(inviteLine) => set({ inviteLine })} value={form.inviteLine} />
          <SelectField label="Nút nổi bật" onChange={(mainButton) => set({ mainButton })} value={form.mainButton}>
            {BUTTONS.map((button) => <option key={button.value} value={button.value}>{button.label}</option>)}
          </SelectField>
          <SelectField hint="Bạn nào giữ chỗ sẽ làm đề này. Chỉ có đề đang đăng." label="Đề thi trọn" onChange={(examId) => set({ examId })} value={form.examId}>
            <option value="">Chưa chọn</option>
            {form.examId && !publishedExams?.some((exam) => exam.id === form.examId) && <option value={form.examId}>{publishedExams ? 'Đề đã chọn (không còn đăng)' : 'Đề đã chọn'}</option>}
            <ExamOptions exams={publishedExams ?? []} />
          </SelectField>
        </div>
        {loadErrors.exams && <div className="mt-3"><ErrorLine onRetry={() => setAttempt((value) => value + 1)}>{loadErrors.exams}</ErrorLine></div>}
      </Card>

      <Card title="Buổi chữa đề">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField disabled={form.noSession} hint={form.noSession ? undefined : form.sessionAt ? `${formatMoment(form.sessionAt)}, giờ Việt Nam.` : 'Để trống thì là 20:00 Chủ nhật của tuần.'} label="Giờ buổi chữa" onChange={(sessionAt) => set({ sessionAt })} type="datetime-local" value={form.sessionAt} />
          <CheckField checked={form.noSession} className="sm:pt-6" onChange={(event) => set({ noSession: event.target.checked })}>Tuần này nghỉ buổi chữa</CheckField>
          <TextField className="sm:col-span-2" hint="Bắt đầu bằng https://. Để trống thì vé dùng đường dẫn của tuần gần nhất trước đó." inputMode="url" label="Đường vào phòng học" maxLength={500} onChange={(sessionUrl) => set({ sessionUrl })} value={form.sessionUrl} />
        </div>
      </Card>

      {round && (
        <Card description="Chọn sau 18:00 Chủ nhật, khi đua trường đã khóa. Trường thắng nghỉ đua tuần sau." title="Trường của tuần">
          {loadErrors.stats
            ? <ErrorLine onRetry={() => setAttempt((value) => value + 1)}>{loadErrors.stats}</ErrorLine>
            : (
              <SelectField label="Trường thắng" onChange={(winner) => set({ winner })} value={form.winner}>
                <option value="">Chưa công bố</option>
                {form.winner && !schools.some((item) => item.school === form.winner) && <option value={form.winner}>{form.winner}</option>}
                {schools.map((item) => (
                  <option disabled={item.school === resting && item.school !== form.winner} key={item.school} value={item.school}>
                    {`${item.school}: ${item.count} bạn${item.school === resting ? ', tuần này nghỉ đua' : ''}`}
                  </option>
                ))}
              </SelectField>
            )}
        </Card>
      )}

      <Card title="Trước khi duyệt đăng">
        <Checklist items={checklist} onReviewed={(on) => setReviewedContent(on ? content : '')} reviewed={reviewed} />
      </Card>

      <div className="sticky bottom-0 z-10 -mx-4 grid grid-cols-1 gap-3 border-t border-slate-200 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:mx-0 sm:rounded-2xl sm:border">
        {!dialog && <ErrorLine>{error}</ErrorLine>}
        <div className="flex flex-wrap items-center gap-2">
          {published
            ? <>
              <Btn disabled={busy || !dirty} onClick={() => save(true)} variant="primary">{busy ? 'Đang lưu…' : 'Lưu thay đổi'}</Btn>
              <Btn disabled={busy} onClick={() => { setError(''); setDialog('unpublish') }}>Bỏ duyệt</Btn>
            </>
            : <>
              <Btn disabled={busy || !dirty} onClick={() => save(false)}>{busy ? 'Đang lưu…' : 'Lưu nháp'}</Btn>
              <Btn disabled={busy} icon="check" onClick={() => save(true)} variant="success">Duyệt đăng</Btn>
            </>}
          <p aria-live="polite" className="min-w-0 text-sm font-medium text-slate-700">{notice || (dirty ? 'Có thay đổi chưa lưu.' : '')}</p>
          {round && <Btn className="ml-auto" disabled={busy} icon="trash" onClick={() => { setError(''); setDialog('delete') }} variant="danger">Xóa tuần</Btn>}
        </div>
      </div>

      {dialog === 'preview' && <RoundPreview form={form} onClose={() => setDialog('')} />}
      {dialog === 'exam' && <ExamPicker exams={exams ?? []} form={form} onAdd={(picked) => { changeForm(addExamQuestions(form, picked)); setDialog('') }} onClose={() => setDialog('')} />}
      {dialog === 'unpublish' && (
        <ConfirmDialog busy={busy} confirmLabel="Bỏ duyệt" error={error} onCancel={() => { setError(''); setDialog('') }} onConfirm={unpublish} title={`Bỏ duyệt tuần ${week}?`}>
          <p>{state === 'live' ? 'Tuần này đang mở. Bỏ duyệt là học sinh không vào làm được nữa, trang quay về bài gần nhất trước đó.' : 'Học sinh sẽ không thấy tuần này cho tới khi bạn duyệt lại.'} Bài đã làm vẫn được giữ.</p>
          {dirty && <p>Phần bạn đang sửa chưa lưu vẫn còn trên màn hình.</p>}
        </ConfirmDialog>
      )}
      {dialog === 'delete' && (
        <ConfirmDialog busy={busy} confirmLabel="Xóa hẳn" error={error} onCancel={() => { setError(''); setDialog('') }} onConfirm={remove} title={`Xóa tuần ${week}?`}>
          <p>Toàn bộ câu hỏi của tuần sẽ mất, không lấy lại được. Tuần đã có bạn làm bài thì không xóa được.</p>
        </ConfirmDialog>
      )}
    </div>
  )
}
