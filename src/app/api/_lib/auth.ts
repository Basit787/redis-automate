import 'server-only'
import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { nextCookies } from 'better-auth/next-js'
import { db } from './db'

export const auth = betterAuth({
  appName: 'Redis Automate',
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(db, { provider: 'postgresql' }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
  },
  session: {
    // Signed session data cached in a cookie for 5 minutes, so the dashboard's
    // 2-second polling doesn't hit Postgres on every request.
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  // nextCookies must stay the last plugin.
  plugins: [nextCookies()],
})

export type SessionUser = typeof auth.$Infer.Session.user
