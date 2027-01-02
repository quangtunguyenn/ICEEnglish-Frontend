import { useEffect, useState } from 'react'
import { getAdminError, getOverview, getSiteSettings } from '../../services/adminSite'
import { Icon } from '../Icon'
import { SkeletonRows } from '../ui'
import { buildChannels, buildDailyChart, buildFunnel, buildUsage, DAILY_METRICS, formatCount, formatShortDay, NOT_ENOUGH } from './growth'

const PERIODS = [7, 30, 90]
const cardClass = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(16,43,92,0.04)] sm:p-6'
const CHANGE_TONE = { up: 'text-emerald-700', down: 'text-ice-wrong', same: 'text-slate-600', unknown: 'text-slate-500' }

function Choices({ label, options, value, onChange, className }) {
  return (
    <div aria-label={label} className={`grid gap-1 rounded-xl bg-ice-sky p-1 ${className}`} role="group">
      {options.map((option) => (
        <button
          aria-pressed={value === option.id}
          className={`min-h-11 rounded-lg px-3 text-sm font-bold ${value === option.id ? 'bg-white text-ice-navy shadow-sm' : 'text-ice-muted'}`}
          key={option.id}
          onClick={() => onChange(option.id)}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

function Todo({ count, text, onClick }) {
  return (
    <li>
      <button className="flex min-h-20 w-full items-center gap-4 rounded-2xl bg-ice-gold p-5 text-left text-ice-navy" onClick={onClick} type="button">
        <span className="text-4xl font-extrabold tabular-nums">{formatCount(count)}</span>
        <span className="flex-1 font-bold leading-snug">{text}</span>
        <Icon name="chevronRight" />
      </button>
    </li>
  )
}

function Funnel({ data }) {
  return (
    <section aria-labelledby="growth-funnel" className={cardClass}>
      <h2 className="text-lg font-extrabold" id="growth-funnel">Từ lúc vào web tới lúc đóng tiền</h2>
      <p className="mt-1 text-sm leading-6 text-slate-500">
        Đếm số lượt, không đếm số người: một bạn làm ba đề là ba lượt. Phần thay đổi so với {data.days} ngày liền trước. Hôm nay chưa hết ngày nên còn tăng.
      </p>
      <ol className="mt-5 space-y-5">
        {buildFunnel(data.events, data.previous).map((step) => (
          <li key={step.id}>
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-bold text-slate-900">{step.label}</span>
              <span className="text-xl font-extrabold tabular-nums text-slate-900">{formatCount(step.count)}</span>
            </div>
            <div aria-hidden="true" className="mt-1.5 h-2.5 rounded-r bg-ice-sky">
              <div className="h-full rounded-r bg-ice-blue" style={{ width: `${step.width}%`, minWidth: step.count ? 2 : 0 }} />
            </div>
            <dl className="mt-1.5 grid gap-x-6 text-sm leading-6 sm:grid-cols-2">
              {step.conversion && (
                <div className="flex flex-wrap gap-x-1.5"><dt className="text-slate-500">Đi tiếp:</dt><dd className="text-slate-700">{step.conversion}</dd></div>
              )}
              <div className="flex flex-wrap gap-x-1.5">
                <dt className="text-slate-500">So với trước ({formatCount(step.before)}):</dt>
                <dd className={`font-semibold ${CHANGE_TONE[step.change.tone]}`}>{step.change.text}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Channels({ events }) {
  const { rows, total } = buildChannels(events)
  return (
    <section aria-labelledby="growth-channels" className={cardClass}>
      <h2 className="text-lg font-extrabold" id="growth-channels">Khách tới từ đâu</h2>
      <p className="mt-1 text-sm leading-6 text-slate-500">
        {total ? `${formatCount(total)} máy tới lần đầu và biết được nơi tới.` : 'Chưa có khách mới nào biết được nơi tới.'}
        {total > 0 && rows[0].share === null && ` Tỉ lệ giữa các kênh ${NOT_ENOUGH}.`}
      </p>
      {total > 0 && (
        <ul className="mt-4 space-y-3.5">
          {rows.map((row) => (
            <li key={row.id}>
              <div className="flex justify-between gap-4 text-sm">
                <span className="font-semibold text-slate-800">{row.label}</span>
                <span className="tabular-nums text-slate-700">{formatCount(row.count)}{row.share && ` (${row.share})`}</span>
              </div>
              <div aria-hidden="true" className="mt-1 h-2">
                <div className="h-full rounded-r bg-ice-blue" style={{ width: `${row.width}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Usage({ data }) {
  const { rows, total, started, finished } = buildUsage(data.events, data.previous)
  return (
    <section aria-labelledby="growth-usage" className={cardClass}>
      <h2 className="text-lg font-extrabold" id="growth-usage">Các em dùng gì nhiều nhất</h2>
      <p className="mt-1 text-sm leading-6 text-slate-500">
        {total ? 'Đếm số lượt làm xong, không đếm số người.' : 'Chưa có lượt nào trong khoảng này.'}
        {started > 0 && ` Bài đọc hiểu được mở làm ${formatCount(started)} lượt, tỉ lệ đọc tới cuối ${finished ?? NOT_ENOUGH}.`}
      </p>
      {total > 0 && (
        <ul className="mt-4 space-y-3.5">
          {rows.map((row) => (
            <li key={row.id}>
              <div className="flex justify-between gap-4 text-sm">
                <span className="font-semibold text-slate-800">{row.label}</span>
                <span className="tabular-nums text-slate-700">{formatCount(row.count)}{row.change.tone !== 'unknown' && <span className={`font-semibold ${CHANGE_TONE[row.change.tone]}`}> ({row.change.text})</span>}</span>
              </div>
              <div aria-hidden="true" className="mt-1 h-2">
                <div className="h-full rounded-r bg-ice-blue" style={{ width: `${row.width}%`, minWidth: row.count ? 2 : 0 }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Mỗi lần chỉ vẽ một số đo: lượt vào web lớn gấp nhiều lần số khách, chung một trục thì đường kia nằm bẹp. */
function DailyChart({ daily }) {
  const [metricId, setMetricId] = useState('visits')
  const [pickedDay, setPickedDay] = useState(null)
  const metric = DAILY_METRICS.find((item) => item.id === metricId)
  const chart = buildDailyChart(daily, metricId)
  const last = chart.points.length - 1
  const picked = chart.points.findIndex((item) => item.day === pickedDay)
  const index = picked < 0 ? last : picked
  const point = chart.points[index]

  function pick(event) {
    const box = event.currentTarget.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
    setPickedDay(chart.points[Math.round(ratio * last)].day)
  }

  function step(event) {
    const next = { ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1, Home: 0, End: last }[event.key]
    if (next === undefined) return
    event.preventDefault()
    setPickedDay(chart.points[Math.min(last, Math.max(0, next))].day)
  }

  return (
    <section aria-labelledby="growth-daily" className={cardClass}>
      <h2 className="text-lg font-extrabold" id="growth-daily">Từng ngày</h2>
      <Choices className="mt-4 grid-cols-2 sm:grid-cols-4" label="Số liệu muốn xem" onChange={setMetricId} options={DAILY_METRICS} value={metricId} />
      {point && (
        <>
          <p className="mt-5 text-sm text-slate-600">
            <strong className="text-xl font-extrabold tabular-nums text-slate-900">{formatCount(point.value)}</strong> {metric.unit}, {index === last ? `hôm nay ${point.label}` : `ngày ${point.label}`}
          </p>
          <div className="mt-3 flex gap-3">
            <div aria-hidden="true" className="flex h-44 flex-col justify-between text-right text-xs tabular-nums text-slate-500">
              {chart.ticks.map((tick) => <span className="-my-2 leading-4" key={tick}>{formatCount(tick)}</span>)}
            </div>
            <div className="min-w-0 flex-1">
              <div
                aria-label={`Biểu đồ ${metric.unit} theo ngày, dùng phím mũi tên để xem từng ngày`}
                aria-valuemax={last}
                aria-valuemin={0}
                aria-valuenow={index}
                aria-valuetext={`Ngày ${point.label}: ${formatCount(point.value)} ${metric.unit}`}
                className="relative h-44 touch-pan-y"
                onKeyDown={step}
                onPointerDown={pick}
                onPointerLeave={(event) => { if (event.pointerType === 'mouse') setPickedDay(null) }}
                onPointerMove={pick}
                role="slider"
                tabIndex={0}
              >
                <svg aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 100 100">
                  {[0, 50, 100].map((y) => <path className="stroke-slate-200" d={`M0 ${y}H100`} key={y} strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
                  <path className="fill-ice-blue/10" d={chart.area} />
                  <path className="fill-none stroke-ice-blue" d={chart.line} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                  {picked >= 0 && <path className="stroke-slate-400" d={`M${point.x} 0V100`} strokeWidth="1" vectorEffect="non-scaling-stroke" />}
                </svg>
                <span aria-hidden="true" className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ice-blue ring-2 ring-white" style={{ left: `${point.x}%`, top: `${point.y}%` }} />
              </div>
              <div aria-hidden="true" className="mt-2 flex justify-between text-xs text-slate-500">
                {[...new Set([0, Math.floor(last / 2), last])].map((position) => <span key={position}>{chart.points[position].label}</span>)}
              </div>
            </div>
          </div>
          <p className="mt-3 text-sm text-slate-600">
            Cộng cả kỳ: {formatCount(chart.total)}.{chart.peak && ` Cao nhất là ngày ${chart.peak.label} với ${formatCount(chart.peak.value)}.`}
          </p>
        </>
      )}
      <details className="mt-3">
        <summary className="flex min-h-11 items-center text-sm font-semibold text-ice-blue">Xem dạng bảng</summary>
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-right text-sm tabular-nums">
            <caption className="sr-only">Số liệu từng ngày</caption>
            <thead className="sticky top-0 bg-slate-50 text-slate-600">
              <tr><th className="p-2 text-left" scope="col">Ngày</th>{DAILY_METRICS.map((item) => <th className="p-2" key={item.id} scope="col">{item.label}</th>)}</tr>
            </thead>
            <tbody>
              {[...daily].reverse().map((day) => (
                <tr className="border-t border-slate-100" key={day.day}>
                  <th className="p-2 text-left font-semibold" scope="row">{formatShortDay(day.day)}</th>
                  {DAILY_METRICS.map((item) => <td className="p-2" key={item.id}>{formatCount(day[item.id])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}

/** Khách để lại số mà không ai được báo thì mất khách, nên nhắc ở chỗ quản trị viên mở đầu tiên. */
export function SilentWarning({ settings, onOpen }) {
  if (!settings || settings.services?.telegram || (settings.services?.email && settings.info?.notifyEmail)) return null
  return (
    <p className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ice-wrong-soft px-5 py-4 font-semibold text-ice-wrong" role="alert">
      <span className="min-w-60 flex-1">ICE chưa được báo khi có khách để lại số hay ghi danh. Điền email nhận thông báo để không bỏ sót ai.</span>
      <button className="min-h-11 rounded-xl bg-white px-4 font-bold text-ice-navy" onClick={() => onOpen?.('settings')} type="button">Điền ngay</button>
    </p>
  )
}

export function GrowthReport({ data, onOpen }) {
  const waiting = data.newLeads + data.openEnrollments
  return (
    <div className="grid grid-cols-1 gap-6">
      <section aria-labelledby="growth-todo">
        <h2 className="mb-3 text-lg font-extrabold" id="growth-todo">Cần làm bây giờ</h2>
        {waiting ? (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {data.newLeads > 0 && <Todo count={data.newLeads} onClick={() => onOpen?.('consultations')} text="khách để lại số đang chờ gọi" />}
            {data.openEnrollments > 0 && <Todo count={data.openEnrollments} onClick={() => onOpen?.('enrollments')} text="đơn ghi danh chưa đóng tiền, cần đối chiếu hoặc nhắn lại" />}
          </ul>
        ) : <p className={`${cardClass} text-slate-600`}>Không có khách hay đơn nào đang chờ.</p>}
      </section>
      <Funnel data={data} />
      <DailyChart daily={data.daily} />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Usage data={data} />
        <Channels events={data.events} />
        <section aria-labelledby="growth-accounts" className={cardClass}>
          <h2 className="text-lg font-extrabold" id="growth-accounts">Tài khoản lúc này</h2>
          <dl className="mt-4 grid gap-3">
            {[['Tài khoản miễn phí', data.members], ['Học viên', data.students], ['Có vào học trong 7 ngày qua', data.activeThisWeek]].map(([label, value]) => (
              <div className="flex items-baseline justify-between gap-4" key={label}>
                <dt className="text-slate-600">{label}</dt>
                <dd className="text-xl font-extrabold tabular-nums text-slate-900">{formatCount(value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  )
}

/** Bảng số liệu. `onOpen(id)` mở mục cần làm: 'consultations' hoặc 'enrollments'. */
export function GrowthOverview({ onOpen }) {
  const [days, setDays] = useState(7)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [settings, setSettings] = useState(null)

  useEffect(() => {
    let active = true
    getSiteSettings().then((view) => { if (active) setSettings(view) }).catch(() => { /* Không tải được thì thôi nhắc. */ })
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    getOverview(days)
      .then((next) => { if (active) { setData(next); setError('') } })
      .catch((requestError) => { if (active) setError(getAdminError(requestError, 'Chưa tải được số liệu.')) })
    return () => { active = false }
  }, [attempt, days])

  const stale = data && data.days !== days
  return (
    <section>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h1 className="display-3">Số liệu website</h1>
        <Choices
          className="w-full grid-cols-3 sm:w-auto"
          label="Khoảng thời gian"
          onChange={(next) => { setDays(next); setError('') }}
          options={PERIODS.map((period) => ({ id: period, label: `${period} ngày` }))}
          value={days}
        />
      </header>
      {error && (
        <p className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ice-wrong-soft px-4 py-3 font-medium text-ice-wrong" role="alert">
          {error} <button className="min-h-11 font-bold underline" onClick={() => setAttempt((value) => value + 1)} type="button">Tải lại</button>
        </p>
      )}
      <SilentWarning onOpen={onOpen} settings={settings} />
      {!data && !error && <SkeletonRows className="h-40" rows={3} />}
      {data && <div aria-busy={stale || undefined} className={stale ? 'opacity-60' : ''}><GrowthReport data={data} onOpen={onOpen} /></div>}
    </section>
  )
}
