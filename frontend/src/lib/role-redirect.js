export function getUserRoleType(user) {
  if (!user) return 'guest';
  if (user.isadmin || user.role === 'admin') return 'admin';
  if (
    user.role === 'doctor' ||
    user.post === 'Doctor' ||
    user.facility_type === 'hospital' ||
    user.membership?.hospital_id
  ) {
    return 'doctor';
  }
  if (
    user.role === 'collector' ||
    user.post === 'Sample Collector' ||
    user.facility_type === 'laboratory' ||
    user.facility_type === 'collector' ||
    user.is_staff ||
    user.membership?.laboratory_id ||
    user.membership?.collector_id
  ) {
    return 'staff';
  }
  return 'patient';
}

export function getRoleDefaultPath(user) {
  const roleType = getUserRoleType(user);
  switch (roleType) {
    case 'admin':
      return '/dashboard';
    case 'doctor':
      return '/provider';
    case 'staff':
      return '/labs/workspace';
    case 'patient':
    default:
      return '/care';
  }
}

export function getRoleBasedDestination(user, nextUrl = null) {
  const safeNext = nextUrl && typeof nextUrl === 'string' && nextUrl.startsWith('/') && !nextUrl.startsWith('//') && !nextUrl.includes('\\')
    ? nextUrl
    : null;

  const roleType = getUserRoleType(user);

  if (roleType === 'admin') {
    return (safeNext && safeNext !== '/login') ? safeNext : '/dashboard';
  }

  if (roleType === 'doctor') {
    if (safeNext && !safeNext.startsWith('/dashboard') && !safeNext.startsWith('/labs/workspace') && !safeNext.startsWith('/add_') && !safeNext.startsWith('/add-')) {
      return safeNext;
    }
    return '/provider';
  }

  if (roleType === 'staff') {
    if (safeNext && !safeNext.startsWith('/dashboard') && !safeNext.startsWith('/provider') && !safeNext.startsWith('/add_') && !safeNext.startsWith('/add-')) {
      return safeNext;
    }
    return '/labs/workspace';
  }

  // Patient / regular user: Always direct them straight to Hospital Care (/care)
  return '/care';
}
