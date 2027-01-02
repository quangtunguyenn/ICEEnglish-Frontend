import { useEffect, useRef } from 'react'

const WIDTH = 1280

/** Một lớp cảnh trôi ngược chiều tàu. Lớp càng gần càng trôi nhanh. */
function Layer({ height, bottom, speed, children }) {
  const tile = <svg preserveAspectRatio="none" viewBox={`0 0 ${WIDTH} ${height * 16}`}>{children}</svg>
  return <div className="rail-layer" style={{ bottom: `${bottom}rem`, height: `${height}rem`, '--speed': `${speed}s` }}>{tile}{tile}</div>
}

const Palm = ({ x, y, size = 1 }) => (
  <g fill="none" stroke="#123a8c" strokeLinecap="round" transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M0 0q5-24 2-46" strokeWidth="4" />
    <path d="M2-46q-16-9-28 3M2-46q-10-16-25-12M2-46q9-16 25-11M2-46q17-8 28 5M2-46q1-12 8-19" strokeWidth="4.500" />
  </g>
)
const House = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 0v-17h34V0z" fill="#fff" /><path d="M-5-16 17-32l22 16z" fill="#1c4fc0" /><path d="M13 0v-10h8V0z" fill="#09235c" />
  </g>
)
const Boat = ({ x, y }) => <g transform={`translate(${x} ${y})`}><path d="M-12 0h26l-5 6h-16z" fill="#09235c" /><path d="M0-2v-19l13 17z" fill="#fff" /><path d="M-2-2v-14l-8 12z" fill="#fbb726" /></g>

const WHEELS = [40, 68, 150, 178, 250, 278, 368, 396, 470, 498, 578, 606]

function Train() {
  return (
    <svg aria-hidden="true" className="block w-full overflow-visible" viewBox="0 0 660 142">
      <defs>
        <clipPath id="rail-window"><rect height="48" rx="8" width="178" x="234" y="52" /></clipPath>
        <linearGradient id="rail-beam" x1="0" x2="1"><stop offset="0" stopColor="#fff3c9" stopOpacity="0.85" /><stop offset="1" stopColor="#fff3c9" stopOpacity="0" /></linearGradient>
      </defs>
      <path d="M632 98 760 70v62z" fill="url(#rail-beam)" />
      <path d="M204 106h20M426 106h20" stroke="#050f30" strokeWidth="9" />
      <g className="rail-bob">
        <rect fill="#fff" height="76" rx="12" width="204" x="6" y="42" />
        <path d="M6 58V54q0-14 14-14h176q14 0 14 14v4z" fill="#1c4fc0" />
        {[22, 69, 116, 163].map((x) => <rect fill="#a9c4ff" height="28" key={x} rx="5" width="32" x={x} y="64" />)}
        <path d="M6 100h204v9H6z" fill="#fbb726" />
        <rect fill="#fff" height="76" rx="12" width="210" x="218" y="42" />
        <path d="M218 54q0-14 14-14h182q14 0 14 14z" fill="#1c4fc0" />
        <rect fill="#cfe0ff" height="48" rx="8" width="178" x="234" y="52" />
        <image clipPath="url(#rail-window)" height="80" href="/mascot/chao-280.webp" width="116" x="266" y="47" />
        <path d="M218 103h210v8H218z" fill="#fbb726" />
        <path d="M440 118V56q0-14 14-14h98c34 0 52 18 68 42 10 15 16 24 14 34z" fill="#09235c" />
        <path d="M560 54c22 1 35 14 45 29h-45z" fill="#bcd3ff" />
        <path d="M440 100h189q4 5 5 9H440z" fill="#fbb726" />
        <text fill="#fff" fontFamily="Lexend Variable, Arial, sans-serif" fontSize="31" fontWeight="800" letterSpacing="1" x="460" y="87">ICE</text>
        <circle cx="626" cy="97" fill="#fff3c9" r="5" />
      </g>
      {WHEELS.map((x) => (
        <g className="rail-wheel" key={x}><circle cx={x} cy="127" fill="#050f30" r="12" /><path d={`M${x - 10} 127h20M${x} 117v20`} stroke="#5b8bec" strokeWidth="2.500" /><circle cx={x} cy="127" fill="#fbb726" r="4" /></g>
      ))}
    </svg>
  )
}

/**
 * Tàu chạy dọc bờ biển miền Trung, chỉ để nhìn. Tăng `boost` một đơn vị thì tàu hú còi và vọt lên một nhịp.
 * Cố ý vẽ cảnh nhìn ngang chứ không vẽ bản đồ.
 */
export function TrainScene({ boost = 0, className = '' }) {
  const sceneRef = useRef(null)
  const trainRef = useRef(null)

  useEffect(() => {
    if (!boost || !sceneRef.current?.getAnimations) return undefined
    const layers = [...sceneRef.current.querySelectorAll('.rail-layer, .rail-wheel')].flatMap((element) => element.getAnimations())
    const setRate = (rate) => layers.forEach((animation) => { animation.playbackRate = rate })
    setRate(6)
    trainRef.current?.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(9%)', offset: 0.4 }, { transform: 'translateX(0)' }], { duration: 1700, easing: 'ease-in-out' })
    const slow = setTimeout(() => setRate(2.500), 750)
    const back = setTimeout(() => setRate(1), 1300)
    return () => { clearTimeout(slow); clearTimeout(back); setRate(1) }
  }, [boost])

  return (
    <div aria-hidden="true" className={`relative [overflow-x:clip] ${className}`} ref={sceneRef}>
      <Layer bottom={3.600} height={8} speed={95}>
        <path d="M0 128V88l70-34 60 26 80-52 80 46 60-20 80 36 90-46 90 40 90-62 100 56 80-24 80 36 100-50 90 42 70-18 60 16v40z" fill="#a9c4ff" />
      </Layer>
      <Layer bottom={3.400} height={5} speed={52}>
        <path d="M0 80V46c80-30 150-32 230-2s170 34 250-4 160-38 260-2 160 32 240 0 150-28 220-8 60 14 80 16v34z" fill="#7ea6f7" />
      </Layer>
      <div className="absolute inset-x-0 bottom-[2.6rem] h-[1.7rem] bg-[#dce8ff]" />
      <Layer bottom={2.800} height={2} speed={38}><Boat x={180} y={18} /><Boat x={560} y={22} /><Boat x={1010} y={17} /></Layer>
      <Layer bottom={1.200} height={5} speed={17}>
        <path d="M0 80V54c120-10 240-12 360-3s260 11 400-1 280-10 400-4 100 8 120 8v26z" fill="#fdcb5f" />
        <path d="M0 80V68c160-8 320-6 480 0s320 4 480-2 220 0 320 2v12z" fill="#f2b233" />
        <Palm x={120} y={56} /><Palm size={0.8} x={156} y={55} /><House x={270} y={54} /><Palm size={0.9} x={330} y={53} />
        <Palm size={1.100} x={610} y={57} /><House x={790} y={54} /><House x={842} y={54} /><Palm x={930} y={53} /><Palm size={0.85} x={1150} y={52} />
      </Layer>
      <div className="absolute inset-x-0 bottom-0 h-[1.45rem] bg-ice-navy" />
      <Layer bottom={0.900} height={0.400} speed={9}>
        {Array.from({ length: 32 }, (_, index) => <rect fill="#5b75b8" height="6.400" key={index} rx="1" width="22" x={index * 40 + 9} y="0" />)}
      </Layer>
      <div className="absolute inset-x-0 bottom-[1.25rem] h-[0.2rem] bg-[#c8d6f5]" />
      <div className="absolute bottom-[1.3rem] left-[3%] w-[19rem] sm:left-[6%] sm:w-[27rem] lg:w-[33rem]">
        <div ref={trainRef}><Train /></div>
        {boost > 0 && <span className="animate-pop absolute -top-7 right-2 rounded-2xl rounded-bl-sm bg-white px-3 py-1 font-extrabold text-ice-navy shadow-md" key={boost}>Tu tu!</span>}
      </div>
    </div>
  )
}
