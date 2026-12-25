import { getSessionCookie } from 'better-auth/cookies'
import { type NextRequest, NextResponse } from 'next/server'

const PUBLIC_PAGES = ['/sign-in', '/sign-up']

/**
 * Optimistic page guard: sends visitors without a session cookie to sign-in.
 * It only checks the cookie exists; every /api route validates the session
 * itself, so a forged or expired cookie never reaches any data.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const isPublic = PUBLIC_PAGES.some(
    (page) => pathname === page || pathname.startsWith(`${page}/`),
  )

  if (isPublic || getSessionCookie(request)) {
    return NextResponse.next()
  }

  const signIn = new URL('/sign-in', request.url)
  if (pathname !== '/') signIn.searchParams.set('next', `${pathname}${search}`)
  return NextResponse.redirect(signIn)
}

export const config = {
  // Everything except API routes (they answer 401 themselves) and static files.
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
