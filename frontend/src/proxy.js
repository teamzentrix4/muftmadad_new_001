import { NextResponse } from 'next/server';

export function proxy(request) {
  const { pathname } = request.nextUrl;

  // Read httpOnly cookie set by backend
  const authToken = request.cookies.get('authToken')?.value;

  const isProtectedRoute = pathname.startsWith('/dashboard');

  // ── Not logged in → block dashboard ──────────────────────────────────────
  if (isProtectedRoute && !authToken) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export default proxy;

export const config = {
  matcher: ['/dashboard/:path*'],
};
