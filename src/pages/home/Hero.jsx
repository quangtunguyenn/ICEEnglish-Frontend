import { useEffect, useState } from 'react'
import { WavingMascot } from '../../components/Brand'
import { Icon } from '../../components/Icon'
import { Button, FoldEdge } from '../../components/ui'
import { COURSE, EXAM, formatPrice, getExamCountdown } from '../../config/site'

const DIGITS = Array.from({ length: 10 }, (_, digit) => digit)

const COLUMNS = [
  { key: 'days', label: 'Ngày', length: 3 },
  { key: 'hours', label: 'Giờ', length: 2 },
  { key: 'minutes', label: 'Phút', length: 2 },
  { key: 'seconds', label: 'Giây', length: 2 },
]

/** Phiếu trả lời trắc nghiệm mà "số báo danh" là thời gian còn lại, mỗi giây tô lại một ô. */
function CountdownSheet() {
  const [time, setTime] = useState(null)

  useEffect(() => {
    const tick = () => setTime(getExamCountdown())
    // Bỏ trống ở lần vẽ đầu để HTML dựng sẵn khớp với trình duyệt, rồi mới tô.
    const first = window.setTimeout(tick, 250)
    const timer = window.setInterval(tick, 1000)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(timer)
    }
  }, [])

  return (
    <div
      aria-label={time ? `Còn ${time.days} ngày tới kỳ thi tốt nghiệp THPT ${EXAM.year}` : `Đếm ngược tới kỳ thi tốt nghiệp THPT ${EXAM.year}`}
      className="sheet px-4 pb-4 pt-5 sm:px-7 sm:pb-6 sm:pt-6"
      role="img"
    >
      <div aria-hidden="true">
        <div className="flex items-end justify-between gap-4 border-b-2 border-ice-navy pb-3">
          <p className="whitespace-nowrap text-lg font-extrabold leading-tight sm:text-xl">Phiếu đếm ngược</p>
          <p className="text-right text-xs font-medium leading-snug">Thi THPT {EXAM.year}<br />Môn Tiếng Anh</p>
        </div>
        <div className="mt-4 flex justify-between gap-2 [--bubble:clamp(1.36rem,6.1vw,1.6rem)] sm:[--bubble:1.6rem]">
          {COLUMNS.map((group) => {
            const digits = time ? String(time[group.key]).padStart(group.length, '0') : ''
            return (
              <div key={group.key}>
                <p className="mb-1.5 text-center text-sm font-bold">{group.label}</p>
                <div className="flex gap-1">
                  {Array.from({ length: group.length }, (_, position) => (
                    <div className="grid justify-items-center gap-[0.22rem]" key={position}>
                      <span className="mb-1 grid h-9 w-(--bubble) place-items-center rounded-[0.2rem] border-[0.1rem] border-ice-navy text-lg font-extrabold tabular-nums">
                        {digits[position]}
                      </span>
                      {DIGITS.map((digit) => (
                        <span className="bubble text-ice-navy" data-on={digits[position] === String(digit) ? 'navy' : undefined} key={digit}>
                          {digit}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
        <p className="mt-4 text-sm font-medium">Ngày thi dự kiến: {EXAM.dateLabel}</p>
      </div>
    </div>
  )
}

export function Hero() {
  return (
    <section className="on-navy relative overflow-hidden bg-ice-navy text-white">
      <div aria-hidden="true" className="absolute inset-0 bg-[url(/brand/bubbles.svg)] bg-[length:22rem] opacity-[0.07] [mask-image:linear-gradient(115deg,transparent_38%,#000)]" />
      <div className="shell relative grid gap-x-10 gap-y-7 pb-[clamp(5rem,10vw,9rem)] pt-5 sm:pt-10 lg:grid-cols-[1.18fr_0.82fr] lg:pt-8">
        <div className="lg:pt-10">
          <h1 className="text-white">
            <span className="block max-w-xl text-lg font-semibold leading-snug tracking-normal text-ice-gold sm:text-xl">
              Luyện thi tiếng Anh THPT {EXAM.year} cho 2K9 Bình Dương
            </span>
            <span className="display-1 mt-3 block sm:mt-5">
              <span className="block">Từ 4,6 lên 7.</span>
              <span className="block">Từ 6,5 lên 9.</span>
              <span className="sticker animate-pop mt-2 -rotate-2 [animation-delay:0.35s]">Đến lượt bạn.</span>
            </span>
          </h1>
          <p className="lead mt-5 max-w-lg text-white/85 sm:mt-7">
            Điểm thật của Ngọc Trâm và Trung Nguyên, trước khi học ICE và ở kỳ giữa kỳ 1 vừa rồi.
          </p>
          <div className="mt-6 flex flex-col gap-3.5 sm:mt-8 sm:flex-row sm:items-center sm:gap-4">
            <Button href="#thu-suc" size="lg">Thử sức 5 câu <Icon name="arrowDown" /></Button>
            <Button className="sm:min-h-15 sm:px-7" to={COURSE.path} variant="line">Xem khóa {formatPrice(COURSE.price)}</Button>
          </div>
          <p className="mt-4 flex items-center gap-2 text-white/80 sm:mt-5">
            <Icon className="text-ice-gold" name="check" strokeWidth={3} /> Làm ngay tại đây, không cần tài khoản
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[24.5rem] pt-[36%] lg:mr-0" data-hero-sheet>
          <WavingMascot className="absolute left-[4%] top-0 w-[64%] motion-safe:animate-[mascot-bob_3.2s_ease-in-out_infinite]" />
          <div className="relative rotate-2">
            <div aria-hidden="true" className="sheet absolute inset-0 -rotate-6 bg-ice-gold-100" />
            <CountdownSheet />
          </div>
        </div>
      </div>
      <FoldEdge className="text-ice-mist" />
    </section>
  )
}
