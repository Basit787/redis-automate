import type { AuthUser } from '@/app/(auth)/types/auth.types'

/** Better Auth's response to /get-session (null when signed out). */
export type SessionResult = {
  user: AuthUser
  session: { id: string; expiresAt: string }
} | null
