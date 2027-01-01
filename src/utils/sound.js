// Âm báo ngắn tạo ngay trong trình duyệt, không tải tệp nào. Học sinh tắt được và máy nhớ lựa chọn.
const KEY = 'ice-am-thanh'
const TUNES = {
  right: [[660, 0], [880, 0.07]],
  wrong: [[220, 0], [185, 0.09]],
  tap: [[520, 0]],
  done: [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.32]],
}
let context = null

export function isSoundOn() {
  try { return localStorage.getItem(KEY) !== 'tat' } catch { return true }
}

export function setSound(on) {
  try { localStorage.setItem(KEY, on ? 'bat' : 'tat') } catch { /* Không nhớ được thì lần sau lại bật. */ }
}

/** `step` nâng cao độ theo chuỗi đúng liên tiếp, nghe như đang lên dốc. */
export function playSound(name, step = 0) {
  const Audio = window.AudioContext ?? window.webkitAudioContext
  if (!Audio || !isSoundOn()) return
  try {
    context ??= new Audio()
    context.resume?.()
    const lift = 2 ** (Math.min(step, 10) / 12)
    for (const [frequency, delay] of TUNES[name]) {
      const start = context.currentTime + delay
      const tone = context.createOscillator()
      const volume = context.createGain()
      tone.type = name === 'wrong' ? 'triangle' : 'sine'
      tone.frequency.value = frequency * lift
      volume.gain.setValueAtTime(0.0001, start)
      volume.gain.exponentialRampToValueAtTime(0.11, start + 0.012)
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.2)
      tone.connect(volume).connect(context.destination)
      tone.start(start)
      tone.stop(start + 0.22)
    }
  } catch { /* Máy không cho phát tiếng thì thôi. */ }
}
