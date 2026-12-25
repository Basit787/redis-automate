export type AuthUser = {
  id: string
  name: string
  email: string
  emailVerified: boolean
  image?: string | null
  createdAt: string
  updatedAt: string
}

/** Better Auth's response to /sign-in/email and /sign-up/email. */
export type AuthResult = {
  token: string | null
  user: AuthUser
}
