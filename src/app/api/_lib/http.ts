import 'server-only'
import { type NextRequest, NextResponse } from 'next/server'
import { auth, type SessionUser } from './auth'

/** An error whose message is safe to show to the user. */
export class HttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

export const errorResponse = (message: string, status: number) =>
  NextResponse.json({ message }, { status })

const REDIS_ERROR_HINTS: [RegExp, string][] = [
  [/ECONNREFUSED/, 'Redis refused the connection. Check the host and port.'],
  [
    /ENOTFOUND|EAI_AGAIN/,
    'The Redis host could not be found. Check the hostname.',
  ],
  [
    /ETIMEDOUT|timed? ?out/i,
    'Redis did not answer in time. Check the host, port and firewall.',
  ],
  [
    /WRONGPASS|invalid username-password|NOAUTH/i,
    'Redis rejected the username or password.',
  ],
  [/NOPERM/i, 'This Redis user is not allowed to run that command.'],
  [/unknown command/i, 'This Redis server does not support that command.'],
  [
    /Connection is closed|Stream isn't writeable/i,
    'The connection to Redis was closed. Try again.',
  ],
  [
    /wrong version number|SSL|TLS/i,
    'TLS handshake failed. Use rediss:// only if the server expects TLS.',
  ],
]

const describeError = (error: unknown): HttpError | null => {
  if (error instanceof HttpError) return error
  if (!(error instanceof Error)) return null
  const code = (error as NodeJS.ErrnoException).code ?? ''
  const text = `${code} ${error.message}`
  for (const [pattern, message] of REDIS_ERROR_HINTS) {
    if (pattern.test(text)) return new HttpError(502, message)
  }
  // Replies from Redis itself (e.g. "ERR ...", "WRONGTYPE ...") are safe to show.
  if (error.name === 'ReplyError') return new HttpError(502, error.message)
  return null
}

export const toErrorResponse = (error: unknown) => {
  const known = describeError(error)
  if (known) return errorResponse(known.message, known.status)
  console.error('[api] unhandled error', error)
  return errorResponse('Something went wrong on the server. Try again.', 500)
}

type AuthedArgs<Ctx> = {
  request: NextRequest
  ctx: Ctx
  user: SessionUser
}

/** Wraps a route handler: rejects signed-out requests and turns thrown errors into JSON. */
export const withUser =
  <Ctx>(handler: (args: AuthedArgs<Ctx>) => Promise<Response>) =>
  async (request: NextRequest, ctx: Ctx): Promise<Response> => {
    try {
      const session = await auth.api.getSession({ headers: request.headers })
      if (!session) return errorResponse('Sign in to continue.', 401)
      return await handler({ request, ctx, user: session.user })
    } catch (error) {
      return toErrorResponse(error)
    }
  }

export const readJson = async <T>(request: Request): Promise<T> => {
  try {
    return (await request.json()) as T
  } catch {
    throw new HttpError(400, 'The request body must be JSON.')
  }
}

export const requireString = (value: unknown, field: string, max = 2048) => {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, `${field} is required.`)
  }
  if (value.length > max) {
    throw new HttpError(400, `${field} must be at most ${max} characters.`)
  }
  return value
}
