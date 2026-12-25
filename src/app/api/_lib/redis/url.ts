import 'server-only'
import { HttpError } from '../http'

export type ParsedRedisUrl = {
  /** Normalised URL without the db path; the db is passed separately. */
  href: string
  host: string
  port: number
  username: string | null
  tls: boolean
  db: number
}

const EXAMPLE = 'redis://user:password@host:6379/0'

export const parseRedisUrl = (input: string): ParsedRedisUrl => {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    throw new HttpError(400, `Enter a full Redis URL, like ${EXAMPLE}`)
  }

  if (url.protocol !== 'redis:' && url.protocol !== 'rediss:') {
    throw new HttpError(
      400,
      'The URL must start with redis:// or rediss:// (TLS).',
    )
  }
  if (!url.hostname) {
    throw new HttpError(400, `The URL needs a host, like ${EXAMPLE}`)
  }

  const port = url.port ? Number(url.port) : 6379
  const dbPath = url.pathname.replace(/^\//, '')
  const db = dbPath === '' ? 0 : Number(dbPath)
  if (!Number.isInteger(db) || db < 0) {
    throw new HttpError(
      400,
      'The database number at the end of the URL must be 0 or more.',
    )
  }

  // ioredis lets the URL's db win over the `db` option, so strip it here
  // and always pass the db explicitly.
  url.pathname = ''

  return {
    href: url.toString(),
    host: url.hostname,
    port,
    username: url.username ? decodeURIComponent(url.username) : null,
    tls: url.protocol === 'rediss:',
    db,
  }
}

export const parseDbParam = (
  value: string | null,
  fallback: number,
): number => {
  if (value === null || value === '') return fallback
  const db = Number(value)
  if (!Number.isInteger(db) || db < 0 || db > 1023) {
    throw new HttpError(400, 'db must be a whole number between 0 and 1023.')
  }
  return db
}
