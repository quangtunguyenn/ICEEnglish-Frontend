export function getUserRoles(profile) {
  return [profile?.role, ...(Array.isArray(profile?.authorities) ? profile.authorities : [])]
    .map((role) => String(role || '').toUpperCase().replace(/^ROLE_/, ''))
    .filter(Boolean)
}

export function hasUserRole(profile, role) {
  const expectedRole = String(role || '').toUpperCase().replace(/^ROLE_/, '')
  return getUserRoles(profile).includes(expectedRole)
}

const STAFF_HOME = { ADMIN: '/quan-tri', TEACHER: '/giao-vien' }

/** Vào đâu sau khi đăng nhập: nhân sự về trang làm việc, học sinh quay lại trang đang xem dở. */
export function getLandingPath(profile, from) {
  const staffHome = getUserRoles(profile).map((role) => STAFF_HOME[role]).find(Boolean)
  if (staffHome) return staffHome
  const wanted = from?.pathname ? `${from.pathname}${from.search || ''}${from.hash || ''}` : ''
  return wanted && !Object.values(STAFF_HOME).includes(from.pathname) ? wanted : '/'
}
