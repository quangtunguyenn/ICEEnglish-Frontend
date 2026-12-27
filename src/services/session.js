// Ai đang dùng website: khách, tài khoản miễn phí (MEMBER), học viên (STUDENT) hay nhân sự.
export const AUTH_EVENT = 'iceenglish:auth-change'

let cache = { token: undefined, stored: undefined, session: null }

function decodeToken(token) {
  try {
    const bytes = Uint8Array.from(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return null
  }
}

function readProfile(stored) {
  try {
    return JSON.parse(stored || 'null')
  } catch {
    return null
  }
}

/** Phiên hiện tại, `null` khi chưa đăng nhập. Cùng một phiên luôn trả về cùng một đối tượng. */
export function getSession() {
  if (typeof localStorage === 'undefined') return null
  const token = localStorage.getItem('accessToken')
  const stored = localStorage.getItem('currentUser')
  if (cache.token === token && cache.stored === stored) return cache.session

  let session = null
  if (token) {
    const claims = decodeToken(token)
    const profile = readProfile(stored)
    // Hồ sơ mới hơn token: tài khoản vừa được nâng lên học viên thì hồ sơ biết trước.
    const role = String(profile?.role || claims?.role || '').toUpperCase().replace(/^ROLE_/, '')
    const fullName = profile?.fullName?.trim() || ''
    session = {
      userId: claims?.userId || profile?.id || '',
      role,
      isMember: role === 'MEMBER',
      isLearner: role === 'MEMBER' || role === 'STUDENT',
      fullName,
      firstName: fullName.split(/\s+/).at(-1) || '',
      profile,
    }
  }
  cache = { token, stored, session }
  return session
}

export function notifyAuthChange() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(AUTH_EVENT))
}

export function subscribeSession(callback) {
  window.addEventListener(AUTH_EVENT, callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(AUTH_EVENT, callback)
    window.removeEventListener('storage', callback)
  }
}
