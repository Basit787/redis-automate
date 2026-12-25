import { create } from 'zustand'
import type { AuthUser } from '@/app/(auth)/types/auth.types'

/**
 * The signed-in user, for display only. The session itself is Better Auth's
 * httpOnly cookie, so no token is ever kept in JavaScript.
 */
type AuthState = {
  user: AuthUser | null
  login: (user: AuthUser) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  login: (user) => set({ user }),
  logout: () => set({ user: null }),
}))
