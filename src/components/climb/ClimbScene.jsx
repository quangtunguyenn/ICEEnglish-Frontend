import { MOUNTAINS, SUMMIT } from '../../study/climb'

const SCENES = {
  wide: { width: 1180, height: 470, left: 30, right: 1095, top: 92, bottom: 410, font: 17, climber: 104, sun: [0.52, 0.2], clouds: [0.63, 0.34] },
  tall: { width: 380, height: 300, left: 14, right: 340, top: 70, bottom: 262, font: 11.5, climber: 62, sun: [0.2, 0.44], clouds: [0.4, 0.24] },
}
const lerp = (a, b, t) => a + (b - a) * t
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
const toPath = (points) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

/** Đường sống núi: độ cao các đỉnh vẽ theo đúng tỉ lệ thật, giữa hai đỉnh có một yên ngựa thấp hơn. */
function getRidge({ left, right, top, bottom }) {
  const y = (metres) => lerp(bottom, top, metres / SUMMIT)
  const gap = (right - left) / MOUNTAINS.length
  const nodes = [[left, bottom]]
  MOUNTAINS.forEach(({ base, top: peak }, index) => {
    const dip = base - (base ? 60 + (peak - base) * 0.3 : 0)
    nodes.push([left + gap * (index + 0.42), y(Math.max(8, dip))], [left + gap * (index + 1), y(peak)])
  })
  return nodes
}

/** Vị trí trên đường leo ở độ cao này: mỗi núi là hai đoạn, xuống yên ngựa rồi lên đỉnh. */
export function getTrail(nodes, altitude) {
  const index = MOUNTAINS.findIndex((mountain) => altitude < mountain.top)
  if (index < 0) return { done: nodes, at: nodes.at(-1) }
  const { base, size } = MOUNTAINS[index]
  const share = (altitude - base) / size
  const from = index * 2
  const at = share < 0.3 ? mix(nodes[from], nodes[from + 1], share / 0.3) : mix(nodes[from + 1], nodes[from + 2], (share - 0.3) / 0.7)
  return { done: [...nodes.slice(0, from + (share < 0.3 ? 1 : 2)), at], at }
}

function Cloud({ x, y, size, slow }) {
  return (
    <g className={slow ? 'climb-cloud-slow' : 'climb-cloud'} fill="#fff" opacity="0.9">
      <ellipse cx={x} cy={y} rx={size} ry={size * 0.3} />
      <ellipse cx={x - size * 0.3} cy={y - size * 0.22} rx={size * 0.42} ry={size * 0.34} />
      <ellipse cx={x + size * 0.25} cy={y - size * 0.3} rx={size * 0.36} ry={size * 0.36} />
    </g>
  )
}

function Scene({ name, altitude, flags, className }) {
  const scene = SCENES[name]
  const { width, height, font, climber } = scene
  const wide = name === 'wide'
  const nodes = getRidge(scene)
  const { done, at } = getTrail(nodes, altitude)
  const end = [width + 20, nodes.at(-1)[1] + height * 0.24]
  const target = MOUNTAINS.find((mountain) => altitude < mountain.top) ?? MOUNTAINS.at(-1)
  const id = `climb-${name}`
  return (
    <svg aria-hidden="true" className={`block w-full ${className}`} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#bcd3ff" /><stop offset="0.62" stopColor="#e4edff" /><stop offset="1" stopColor="#ffefc9" /></linearGradient>
        <linearGradient id={`${id}-rock`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#5b8bec" /><stop offset="0.55" stopColor="#1c4fc0" /><stop offset="1" stopColor="#09235c" /></linearGradient>
      </defs>
      <rect fill={`url(#${id}-sky)`} height={height} width={width} />
      <circle cx={width * scene.sun[0]} cy={height * scene.sun[1]} fill="#fbb726" opacity="0.9" r={wide ? 34 : 17} />
      <polygon fill="#a9c4ff" opacity="0.75" points={`0,${height} 0,${height * 0.74} ${width * 0.16},${height * 0.6} ${width * 0.3},${height * 0.7} ${width * 0.48},${height * 0.46} ${width * 0.62},${height * 0.6} ${width * 0.78},${height * 0.34} ${width},${height * 0.52} ${width},${height}`} />
      <Cloud size={wide ? 62 : 26} x={width * scene.clouds[0]} y={height * scene.clouds[1]} />
      <Cloud size={wide ? 44 : 18} slow x={width * 0.68} y={height * 0.15} />
      <polygon fill={`url(#${id}-rock)`} points={toPath([[-20, height + 4], [-20, scene.bottom + 10], ...nodes, end, [width + 20, height + 4]])} />
      {MOUNTAINS.map((mountain, index) => {
        const peak = nodes[index * 2 + 2]
        const before = nodes[index * 2 + 1]
        const after = nodes[index * 2 + 3] ?? end
        const ice = mountain.top > 1400
        return (
          <g key={mountain.id}>
            <polygon fill="#050f30" opacity="0.24" points={toPath([peak, after, [lerp(peak[0], after[0], 0.35), height + 4], [peak[0] - 4, height + 4]])} />
            {ice && <polygon fill="#fff" opacity="0.95" points={toPath([peak, mix(peak, after, 0.42), mix(peak, [after[0] - 6, after[1] + 30], 0.3), mix(peak, [peak[0] + 2, peak[1] + 100], wide ? 0.34 : 0.2), mix(peak, [before[0] + 8, before[1] + 20], 0.24), mix(peak, before, 0.34)])} />}
          </g>
        )
      })}
      <polyline fill="none" points={toPath(nodes)} stroke="#fff" strokeDasharray={wide ? '2 10' : '1.500 6'} strokeLinecap="round" strokeOpacity="0.85" strokeWidth={wide ? 4 : 2.4} />
      <polyline fill="none" points={toPath(done)} stroke="#fbb726" strokeLinecap="round" strokeLinejoin="round" strokeWidth={wide ? 7 : 4} />
      {MOUNTAINS.map((mountain, index) => {
        const [x, y] = nodes[index * 2 + 2]
        const reached = Boolean(flags[mountain.id]) || altitude >= mountain.top
        const pole = wide ? 34 : 17
        const named = mountain.id === target.id || mountain.id === MOUNTAINS.length || wide
        const close = Math.abs(at[0] - x) < climber * (wide ? 0.6 : 1) && mountain.id !== MOUNTAINS.length
        return (
          <g key={mountain.id}>
            <line stroke="#09235c" strokeLinecap="round" strokeWidth={wide ? 3.5 : 2} x1={x} x2={x} y1={y} y2={y - pole} />
            <path d={`M${x} ${y - pole}l${pole * 0.72} ${pole * 0.24}l${-pole * 0.72} ${pole * 0.24}z`} fill={reached ? '#fbb726' : '#fff'} stroke="#09235c" strokeLinejoin="round" strokeWidth={wide ? 2.5 : 1.400} />
            {named && !close && (
              <text fill="#09235c" fontSize={font} fontWeight="700" textAnchor={index > 4 ? 'end' : 'middle'} x={index > 4 ? x - pole * 0.4 : x} y={y - pole - (wide ? 30 : 17)}>
                {mountain.name.replace(/^(Núi|Đỉnh) /, '')}
                <tspan dy={font * 1.200} fontWeight="500" x={index > 4 ? x - pole * 0.4 : x}>{mountain.top.toLocaleString('vi-VN')} m</tspan>
              </text>
            )}
          </g>
        )
      })}
      <g className="climb-climber">
        <image height={climber * 0.676} href="/mascot/chao-280.webp" width={climber} x={Math.max(2, Math.min(width - climber, at[0] - climber / 2))} y={at[1] - climber * 0.66} />
      </g>
    </svg>
  )
}

/** Toàn cảnh hành trình từ Châu Thới tới Fansipan. Con số đi kèm nằm ở chữ bên cạnh nên hình chỉ để nhìn. */
export function ClimbScene({ altitude = 0, flags = {}, className = '' }) {
  return (
    <div className={className}>
      <Scene altitude={altitude} className="sm:hidden" flags={flags} name="tall" />
      <Scene altitude={altitude} className="max-sm:hidden" flags={flags} name="wide" />
    </div>
  )
}

/** Hình một ngọn núi, băng vàng dâng dần theo phần đã leo. */
export function PeakArt({ mountain, share = 0, tight = false, className = '' }) {
  const top = 74 - (mountain.top / SUMMIT) * 58
  const fill = 84 - (84 - top) * Math.min(1, share)
  const id = `peak-${mountain.id}`
  return (
    <svg aria-hidden="true" className={className} viewBox={tight ? `0 ${top - 15} 120 ${101 - top}` : '0 0 120 90'}>
      <defs><clipPath id={id}><polygon points={`6,84 36,${lerp(84, top, 0.56)} 44,${lerp(84, top, 0.5)} 62,${top} 82,${lerp(84, top, 0.55)} 90,${lerp(84, top, 0.5)} 114,84`} /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        <rect fill="#a9c4ff" height="90" width="120" />
        <polygon fill="#050f30" opacity="0.1" points={`62,${top} 120,90 66,90`} />
        <rect fill="#fbb726" height={90 - fill} width="120" y={fill} />
        <polygon fill="#050f30" opacity="0.12" points={`62,${top} 120,90 66,90`} />
      </g>
      <line stroke="#09235c" strokeLinecap="round" strokeWidth="2.500" x1="62" x2="62" y1={top} y2={top - 13} />
      <path d={`M62 ${top - 13}l10 3.500l-10 3.500z`} fill={mountain.flag ? '#fbb726' : '#fff'} stroke="#09235c" strokeLinejoin="round" strokeWidth="1.600" />
    </svg>
  )
}
