import { useEffect, useState } from 'react'
import { getApiErrorMessage, getExamPreview } from '../../../services/api'
import { getRoundStats } from '../../../services/campaignAdmin'
import { Icon } from '../../Icon'
import { SkeletonRows } from '../../ui'
import { Badge, Card, CopyBtn, EmptyLine, ErrorLine, PassageView, QuestionView, SelectField } from './bits'
import {
  CLASS_GOAL, countEntries, describeClass, flattenExam, formatMoment, formatPercent, getLiveRound, getRestingSchool, LETTERS, orderRounds, rankClasses, rankQuestions,
  readSchools, SAY_NUMBER_FROM, shorten, suggestLine, summarizeSchools, summarizeStats, TAKES_EXAM, vietnamNow,
} from './logic'

function RankedQuestions({ items, questions, passages }) {
  const [all, setAll] = useState(false)
  const ranked = rankQuestions(items)
  const shown = all ? ranked : ranked.slice(0, 10)
  return (
    <>
      <ol className="grid grid-cols-1 gap-2">
        {shown.map((item) => {
          const question = questions?.[item.number - 1]
          const passage = question && (question.passageText || passages?.[question.passage])
          return (
            <li key={item.number}>
              <details className="group rounded-xl border border-slate-200">
                <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-xl px-3 py-2 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                  <Icon className="text-slate-500 transition-transform group-open:rotate-90" name="chevronRight" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <strong className="text-ice-navy">Câu {item.number}</strong>
                      <strong>{item.total ? `${formatPercent(item.share)} sai` : 'Chưa ai làm'}</strong>
                      <span className="text-slate-600">{item.wrong}/{item.total} bạn</span>
                      {item.few && item.total > 0 && <Badge tone="wait">Mới ít bạn làm</Badge>}
                    </span>
                    {question && <span className="block truncate text-sm text-slate-600">{shorten(question.text)}</span>}
                    <span className="block text-xs leading-5 text-slate-600">
                      Đáp án {item.answer}. Chọn {LETTERS.map((letter, index) => `${letter} ${item.picks[index]}`).join(', ')}, bỏ trống {item.picks[4]}
                    </span>
                  </span>
                </summary>
                {question && (
                  <div className="grid grid-cols-1 gap-4 border-t border-slate-200 p-4">
                    {passage && <details><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-ice-navy">Xem bài đọc</summary><div className="max-h-80 overflow-y-auto rounded-lg bg-ice-paper p-4"><PassageView text={passage} /></div></details>}
                    <QuestionView number={item.number} picks={item.picks} question={{ ...question, answer: item.answer }} showAnswer />
                  </div>
                )}
              </details>
            </li>
          )
        })}
      </ol>
      {ranked.length > 10 && <button className="mt-2 min-h-11 font-semibold text-ice-blue underline" onClick={() => setAll(!all)} type="button">{all ? 'Chỉ xem 10 câu đầu' : `Xem cả ${ranked.length} câu`}</button>}
    </>
  )
}

/** Số liệu cho video kế tiếp: trường nào đông nhất tập này. */
function Schools({ round, stats, resting }) {
  const board = readSchools(stats, resting)
  const [now] = useState(() => vietnamNow())
  if (!board.total) return <Card title="Trường nào đông nhất tập này"><p className="text-slate-600">Chưa có bạn nào làm bài.</p></Card>
  const max = board.ranked[0]?.count ?? 1
  const extra = [board.restingCount > 0 && [`${board.resting}, tập này nghỉ đua`, board.restingCount], board.others > 0 && ['Trường khác', board.others]].filter(Boolean)
  return (
    <Card description="Đếm số bạn, không đếm điểm. Tính tới 18:00 Chủ nhật." title="Trường nào đông nhất tập này">
      <ol className="grid grid-cols-1 gap-3">
        {board.ranked.map((item) => (
          <li className="grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-x-2" key={item.school}>
            <strong className="text-lg text-ice-navy">{item.rank}</strong>
            <div>
              <p className="flex justify-between gap-4"><span className="min-w-0 break-words font-semibold">{item.school}</span><span className="shrink-0"><strong>{item.count} bạn</strong> <span className="text-sm text-slate-600">{formatPercent(item.count / board.total)}</span></span></p>
              <div aria-hidden="true" className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-ice-navy" style={{ width: `${(item.count / max) * 100}%` }} /></div>
            </div>
          </li>
        ))}
      </ol>
      {extra.length > 0 && <ul className="mt-3 divide-y divide-slate-200 border-t border-slate-200">{extra.map(([label, count]) => <li className="flex justify-between gap-4 py-2" key={label}><span>{label}</span><strong>{count} bạn</strong></li>)}</ul>}
      {board.typed.length > 0 && <p className="mt-2 break-words text-sm leading-6 text-slate-600">Các bạn tự gõ: {board.typed.map((item) => `${item.school} (${item.count})`).join(', ')}. Thêm tên vào Danh sách trường ở mục Cài đặt là trường đó lên bảng, bài đã làm cũng được cộng vào.</p>}
      <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-ice-paper p-4">
        <p><span className="text-sm font-semibold text-slate-600">Câu đọc gợi ý cho video</span><span className="block font-semibold text-ice-navy">{suggestLine(board) || 'Chưa có trường nào để nêu tên.'}</span></p>
        {!board.canSayNumbers && <p className="text-sm leading-6 text-slate-600">Trường dẫn đầu chưa tới {SAY_NUMBER_FROM} bạn, nên theo kế hoạch video chỉ đọc tên trường, chưa đọc con số.</p>}
        <div><CopyBtn text={summarizeSchools(round, board, now)} variant="primary">Chép bảng trường cho video</CopyBtn></div>
      </div>
    </Card>
  )
}

export function Stats({ round, stats, examQuestions, resting = null }) {
  const entries = countEntries(stats)
  const classes = rankClasses(stats.classes)
  const answered = TAKES_EXAM.reduce((sum, [key]) => sum + (stats.takesExam?.[key] ?? 0), 0)
  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-slate-700"><strong className="text-xl text-ice-navy">{entries}</strong> bạn đã làm bài của tuần</p>
        <CopyBtn text={summarizeStats(round, stats, examQuestions)} variant="primary">Chép bản tóm tắt cho thầy</CopyBtn>
      </div>

      <Schools resting={resting} round={round} stats={stats} />

      <Card description="Câu sai nhiều đứng đầu. Bấm vào câu để xem đề và lời giải." title="Bài của tuần: nên chữa câu nào">
        {entries ? <RankedQuestions items={stats.questions} passages={round.passages} questions={round.questions} /> : <p className="text-slate-600">Chưa có bạn nào làm bài.</p>}
      </Card>

      <Card description="Tính trên các bạn giữ chỗ đã nộp đề. Số câu theo thứ tự gốc của đề." title="Đề thi trọn: nên chữa câu nào">
        {stats.examQuestions?.length ? <RankedQuestions items={stats.examQuestions} questions={examQuestions} /> : <p className="text-slate-600">Chưa có bạn nào nộp đề.</p>}
      </Card>

      <Card title="Câu các bạn muốn hỏi thầy">
        {stats.teacherQuestions?.length
          ? <ul className="divide-y divide-slate-200">{stats.teacherQuestions.map((item, index) => <li className="py-3 first:pt-0 last:pb-0" key={`${item.createdAt}-${index}`}><p className="whitespace-pre-line break-words font-medium text-slate-900">{item.question}</p><p className="text-sm text-slate-600">{item.school}, {formatMoment(item.createdAt)}</p></li>)}</ul>
          : <p className="text-slate-600">Chưa có câu hỏi nào.</p>}
      </Card>

      <Card description={`Ba lớp đủ ${CLASS_GOAL} bạn sớm nhất trong tuần được chữa riêng 30 phút. Tính tới 18:00 Chủ nhật.`} title="Các lớp">
        {classes.length
          ? (
            <ul className="grid grid-cols-1 gap-3">
              {classes.map((item) => (
                <li key={item.code}>
                  <p className="flex flex-wrap items-baseline justify-between gap-x-4"><strong className="break-words">{item.name}, {item.school}</strong><span className="text-sm font-semibold">{item.count}/{CLASS_GOAL} bạn</span></p>
                  <div aria-hidden="true" className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-ice-navy" style={{ width: `${Math.min(100, (item.count / CLASS_GOAL) * 100)}%` }} /></div>
                  <p className="mt-1 text-sm text-slate-600">{describeClass(item)}{item.reachedAt && `, đủ lúc ${formatMoment(item.reachedAt)}`}.</p>
                </li>
              ))}
            </ul>
          )
          : <p className="text-slate-600">Chưa có lớp nào vào link lớp.</p>}
      </Card>

      <Card title="Có thi tốt nghiệp môn Anh không">
          {answered
            ? <ul className="divide-y divide-slate-200">{TAKES_EXAM.map(([key, label]) => <li className="flex justify-between gap-4 py-2" key={key}><span>{label}</span><strong>{stats.takesExam[key] ?? 0} bạn ({formatPercent((stats.takesExam[key] ?? 0) / answered)})</strong></li>)}</ul>
            : <p className="text-slate-600">Chưa có câu trả lời.</p>}
      </Card>
    </div>
  )
}

export function StatsTab({ rounds, today }) {
  const choices = orderRounds(rounds.filter((round) => round.opensOn <= today), today)
  const [week, setWeek] = useState(() => String((getLiveRound(rounds, today) ?? choices[0])?.week ?? ''))
  const [loaded, setLoaded] = useState(null)
  const [exam, setExam] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const round = rounds.find((item) => String(item.week) === week)
  const examId = round?.examId

  useEffect(() => {
    if (week === '') return undefined
    let active = true
    getRoundStats(week)
      .then((stats) => { if (active) { setLoaded({ week, stats }); setError('') } })
      .catch((failure) => { if (active) setError(getApiErrorMessage(failure, 'Chưa tải được bài làm của tuần.')) })
    return () => { active = false }
  }, [attempt, week])

  const stats = loaded?.week === week ? loaded.stats : null
  const needsExam = Boolean(examId && stats?.examQuestions?.length)
  useEffect(() => {
    if (!needsExam) return undefined
    let active = true
    getExamPreview(examId)
      .then((preview) => { if (active) setExam({ examId, questions: flattenExam(preview) }) })
      .catch(() => { /* Thiếu chữ của đề thì vẫn còn số câu và số bạn chọn. */ })
    return () => { active = false }
  }, [examId, needsExam])

  if (!choices.length) return <EmptyLine>Chưa có tuần nào mở nên chưa có bài làm.</EmptyLine>
  return (
    <div className="grid grid-cols-1 gap-4">
      <SelectField className="max-w-md" label="Tuần" onChange={(value) => { setError(''); setWeek(value) }} value={week}>
        {choices.map((item) => <option key={item.week} value={item.week}>{`Tuần ${item.week}: ${item.title}`}</option>)}
      </SelectField>
      <ErrorLine onRetry={() => { setError(''); setAttempt((value) => value + 1) }}>{error}</ErrorLine>
      {!stats && !error && <SkeletonRows rows={4} />}
      {stats && round && <Stats examQuestions={exam?.examId === examId ? exam.questions : null} key={week} resting={getRestingSchool(round, rounds)} round={round} stats={stats} />}
    </div>
  )
}
