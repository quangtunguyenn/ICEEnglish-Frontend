import { useEffect, useMemo, useState } from 'react'
import { getApiErrorMessage } from '../../../services/api'
import { deleteRound, getExamChoices, getRoundStats, saveRound } from '../../../services/campaignAdmin'
import { Icon } from '../../Icon'
import { Badge, Btn, Card, CheckField, ConfirmDialog, ErrorLine, SelectField, TextField } from './bits'
import { ExamOptions, ExamPicker } from './ExamPicker'
import {
  addExamQuestions, BUTTONS, changeOpensOn, countEntries, formatDate, formatMoment, getChecklist, getRoundState, getSaveErrors,
  MAX_QUESTIONS, newForm, OTHER_SCHOOL, STATE_LABELS, toContent, toForm, toRequest, vietnamNow,
} from './logic'
import { QuestionEditor } from './QuestionEditor'
import { QuestionImport } from './QuestionImport'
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

/** Soạn một tập. `round` trống là tập mới. */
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
      .catch((failure) => { if (active) setLoadErrors((current) => ({ ...current, stats: getApiErrorMessage(failure, 'Chưa tải được bài làm của tập.') })) })
    return () => { active = false }
  }, [attempt, week])

  const publishedExams = useMemo(() => exams?.filter((exam) => exam.status === 'PUBLISHED' && exam.examType !== 'HOMEWORK') ?? null, [exams])
  const checklist = getChecklist(form, { reviewed, publishedExamIds: publishedExams?.map((exam) => exam.id) ?? null })
  // Tập đã duyệt mà chỉ sửa giờ hay lời mời thì không bắt soát lại đáp án.
  const missing = checklist.filter((item) => !item.ok && !(item.id === 'reviewed' && published && content === savedContent))
  const resting = stats?.resting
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
      accept(saved, !publish ? 'Đã lưu nháp. Học sinh chưa thấy tập này.'
        : saved.opensOn > today ? `Đã duyệt. Tập này tự mở vào ${formatDate(saved.opensOn)}.` : 'Đã lưu. Học sinh thấy bản này trong ít phút nữa.')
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
      setNotice('Đã bỏ duyệt. Học sinh không còn thấy tập này.')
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
        <Btn icon="arrowLeft" onClick={onClose} variant="ghost">Danh sách tập</Btn>
        <h2 className="text-xl font-extrabold">{round ? `Tập ${round.week}` : 'Tập mới'}</h2>
        <StateBadge state={state} />
        <Btn className="sm:ml-auto" icon="play" onClick={() => setDialog('preview')}>Xem như học sinh</Btn>
      </div>

      <Card title="Thông tin tập">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField disabled={Boolean(round)} hint={round ? 'Số tập giữ nguyên sau khi đã lưu.' : 'Lấy một số chưa dùng.'} inputMode="numeric" label="Số tập" max="60" min="0" onChange={(value) => set({ week: value })} type="number" value={form.week} />
          <TextField
            hint="Bài mở từ 0:00 ngày này."
            label="Ngày mở"
            onChange={(value) => { setNotice(''); setForm((current) => changeOpensOn(current, value)) }}
            type="date"
            value={form.opensOn}
          />
          <div className="sm:col-span-2">
            <TextField hint={form.closesAt ? `${formatMoment(form.closesAt)}, giờ Việt Nam. Sau giờ này bài vẫn làm được nhưng không tính vào bảng trường. Đổi lúc nào cũng được.` : 'Sau giờ này bài không tính vào bảng trường nữa.'} label="Giờ khóa sổ" onChange={(closesAt) => set({ closesAt })} type="datetime-local" value={form.closesAt} />
            {state === 'live' && form.closesAt > vietnamNow() && <button className="min-h-11 font-semibold text-ice-blue underline" onClick={() => set({ closesAt: vietnamNow(Date.now() + 60000) })} type="button">Khóa sổ ngay bây giờ</button>}
          </div>
          <TextField className="sm:col-span-2" label="Tên tập" maxLength={160} onChange={(title) => set({ title })} value={form.title} />
          <TextField label="Kiến thức" maxLength={120} onChange={(topic) => set({ topic })} value={form.topic} />
          <TextField hint="Ví dụ tên trường hoặc Sở và năm ra đề." label="Tên đề và nguồn" maxLength={160} onChange={(source) => set({ source })} value={form.source} />
          <TextField hint="Để trống thì tính mỗi câu một phút." inputMode="numeric" label="Số phút làm bài" max="120" min="1" onChange={(minutes) => set({ minutes })} type="number" value={form.minutes} />
          <TextField hint="Đường dẫn TikTok, Facebook hoặc YouTube." inputMode="url" label="Link video" maxLength={300} onChange={(videoUrl) => set({ videoUrl })} value={form.videoUrl} />
        </div>
      </Card>

      <Card description={`${describeSize(form.questions.length)} Tối đa ${MAX_QUESTIONS} câu, câu đầu là câu trong video.`} title="Bài của tập">
        {locked && (
          <div className="mb-3 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
            {entries > 0
              ? `Đã có ${entries} bạn làm bài nên giữ nguyên số câu và thứ tự. Bạn vẫn sửa được chữ và đáp án, điểm sẽ tính lại. Đừng đổi chỗ bốn lựa chọn A, B, C, D.`
              : loadErrors.stats
                ? <>Chưa kiểm tra được đã có ai làm bài chưa, nên tạm khóa việc thêm, xóa, đổi thứ tự câu. <button className="min-h-11 font-bold underline" onClick={() => setAttempt((value) => value + 1)} type="button">Kiểm tra lại</button></>
                : 'Đang kiểm tra đã có ai làm bài chưa…'}
          </div>
        )}
        <QuestionEditor form={form} locked={locked} onImport={() => setDialog('import')} onPickFromExam={() => setDialog('exam')} setForm={changeForm} />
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

      <Card description="Không bắt buộc. Tập nào có thì bật lên và chọn giờ, học sinh mới thấy lịch." title="Buổi chữa chung">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField disabled={form.noSession} hint={form.noSession || !form.sessionAt ? undefined : `${formatMoment(form.sessionAt)}, giờ Việt Nam.`} label="Giờ buổi chữa chung" onChange={(sessionAt) => set({ sessionAt })} type="datetime-local" value={form.sessionAt} />
          <CheckField checked={!form.noSession} className="sm:order-first sm:pt-6" onChange={(event) => set({ noSession: !event.target.checked })}>Có buổi chữa chung</CheckField>
          <TextField className="sm:col-span-2" hint="Bắt đầu bằng https://. Để trống thì vé dùng đường dẫn của tập gần nhất trước đó." inputMode="url" label="Đường vào phòng học" maxLength={500} onChange={(sessionUrl) => set({ sessionUrl })} value={form.sessionUrl} />
        </div>
      </Card>

      {round && (
        <Card description="Hết giờ khóa sổ, web tự vinh danh trường đông bạn nhất. Bạn chỉ cần chọn tay khi hai trường bằng nhau hoặc muốn đổi. Trường được vinh danh lên sóng tập kế tiếp và nghỉ đua tập đó." title="Trường được vinh danh">
          {loadErrors.stats
            ? <ErrorLine onRetry={() => setAttempt((value) => value + 1)}>{loadErrors.stats}</ErrorLine>
            : (
              <SelectField label="Trường" onChange={(winner) => set({ winner })} value={form.winner}>
                <option value="">{stats?.winner && !form.winner ? `Tự động: ${stats.winner}` : 'Tự động: trường đông nhất khi khóa sổ'}</option>
                {form.winner && !schools.some((item) => item.school === form.winner) && <option value={form.winner}>{form.winner}</option>}
                {schools.map((item) => (
                  <option disabled={item.school === resting && item.school !== form.winner} key={item.school} value={item.school}>
                    {`${item.school}: ${item.count} bạn${item.school === resting ? ', đang lên sóng' : ''}`}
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
          {round && <Btn className="ml-auto" disabled={busy} icon="trash" onClick={() => { setError(''); setDialog('delete') }} variant="danger">Xóa tập</Btn>}
        </div>
      </div>

      {dialog === 'preview' && <RoundPreview form={form} onClose={() => setDialog('')} />}
      {dialog === 'exam' && <ExamPicker exams={exams ?? []} form={form} onAdd={(picked) => { changeForm(addExamQuestions(form, picked)); setDialog('') }} onClose={() => setDialog('')} />}
      {dialog === 'import' && <QuestionImport count={form.questions.length} onAdd={(picked, replace) => { changeForm(addExamQuestions(replace ? { ...form, questions: [], passages: {} } : form, picked)); setDialog('') }} onClose={() => setDialog('')} />}
      {dialog === 'unpublish' && (
        <ConfirmDialog busy={busy} confirmLabel="Bỏ duyệt" error={error} onCancel={() => { setError(''); setDialog('') }} onConfirm={unpublish} title={`Bỏ duyệt tập ${week}?`}>
          <p>{state === 'live' ? 'Tập này đang mở. Bỏ duyệt là học sinh không vào làm được nữa, trang quay về bài gần nhất trước đó.' : 'Học sinh sẽ không thấy tập này cho tới khi bạn duyệt lại.'} Bài đã làm vẫn được giữ.</p>
          {dirty && <p>Phần bạn đang sửa chưa lưu vẫn còn trên màn hình.</p>}
        </ConfirmDialog>
      )}
      {dialog === 'delete' && (
        <ConfirmDialog busy={busy} confirmLabel="Xóa hẳn" error={error} onCancel={() => { setError(''); setDialog('') }} onConfirm={remove} title={`Xóa tập ${week}?`}>
          <p>Toàn bộ câu hỏi của tập sẽ mất, không lấy lại được. Tập đã có bạn làm bài thì không xóa được.</p>
        </ConfirmDialog>
      )}
    </div>
  )
}
