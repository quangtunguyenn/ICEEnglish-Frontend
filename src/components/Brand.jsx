const LOGO_RATIO = { short: 538 / 100, full: 495 / 100 }

export function Logo({ tone = 'navy', full = false, height = 34, className = '' }) {
  const file = `logo${full ? '' : '-short'}${tone === 'white' ? '-white' : ''}.svg`
  return (
    <img
      alt="ICE English"
      className={className}
      height={height}
      src={`/brand/${file}`}
      style={{ height, width: 'auto' }}
      width={Math.round(height * LOGO_RATIO[full ? 'full' : 'short'])}
    />
  )
}

// Kích thước thật của ảnh đã nén trong public/mascot.
const POSES = {
  chao: { width: 815, height: 560, small: 408 },
  anmung: { width: 837, height: 560, small: 419 },
  chitay: { width: 828, height: 560, small: 414 },
  suynghi: { width: 614, height: 560, small: 307 },
  soc: { width: 627, height: 420 },
  tucgian: { width: 508, height: 420 },
}

/** Linh vật ICE. Chỉ để trang trí nên trình đọc màn hình bỏ qua. */
export function Mascot({ pose = 'chao', className = '', sizes = '16rem', eager = false }) {
  const { width, height, small } = POSES[pose]
  return (
    <img
      alt=""
      aria-hidden="true"
      className={`select-none ${className}`}
      decoding="async"
      draggable="false"
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      sizes={small ? sizes : undefined}
      src={`/mascot/${pose}-${height}.webp`}
      srcSet={small ? `/mascot/${pose}-280.webp ${small}w, /mascot/${pose}-560.webp ${width}w` : undefined}
      width={width}
    />
  )
}

/** Linh vật vẫy tay thật: thân đứng yên, cánh tay chạy 7 khung hình, thỉnh thoảng chớp mắt. `mini`: ảnh nhỏ, lâu lâu mới vẫy một lần. */
export function WavingMascot({ className = '', mini = false }) {
  const size = mini ? 'mini' : 'wave'
  const arm = mini ? 'bg-[url(/mascot/mini-arm.webp)] animate-[mascot-hello_7s_step-end_infinite]' : 'bg-[url(/mascot/wave-arm.webp)] animate-[mascot-wave_0.62s_steps(6)_infinite_alternate]'
  return (
    <div aria-hidden="true" className={`select-none ${className}`}>
      <div className="relative">
      <img alt="" className="block w-full" draggable="false" height="422" src={`/mascot/${size}-body.webp`} width="640" />
      <span
        className={`absolute left-[76.546%] top-[10.547%] block h-[42.969%] w-[23.454%] bg-[length:700%_100%] bg-no-repeat ${arm}`}
      />
      <img
        alt=""
        className="invisible absolute left-[25.515%] top-[22.07%] w-[15.593%] animate-[mascot-blink_4.6s_steps(1)_infinite]"
        draggable="false"
        height="81"
        src="/mascot/wave-blink.webp"
        width="100"
      />
      </div>
    </div>
  )
}
