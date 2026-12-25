import { NextResponse } from 'next/server'
import type {
  DeleteKeysPayload,
  DeleteKeysResult,
  KeySummary,
  ScanKeysResult,
  UpdateTtlPayload,
  UpdateTtlResult,
} from '../../../../(app)/connections/[connectionId]/keys/types/api.types'
import { HttpError, readJson } from '../../../_lib/http'
import { withConnection } from '../../../_lib/with-connection'

const KEY_TYPES = [
  'string',
  'hash',
  'list',
  'set',
  'zset',
  'stream',
  'ReJSON-RL',
]
const DEFAULT_PAGE_SIZE = 100
const MAX_PAGE_SIZE = 500
/** Stop scanning after this long even if the page isn't full. */
const SCAN_TIME_BUDGET_MS = 1_500
/** Most keys one bulk request may change. */
const MAX_BULK_KEYS = 1_000

/**
 * One page of keys with their type and TTL.
 *
 * A sparse MATCH can return zero keys per SCAN call, so we keep scanning until
 * we have about one page, the keyspace is exhausted, or the time budget runs out.
 */
export const GET = withConnection(async ({ request, redis }) => {
  const params = request.nextUrl.searchParams
  const cursor = params.get('cursor') ?? '0'
  const pattern = params.get('pattern')?.trim() || '*'
  const type = params.get('type') || null
  const requested = Number(params.get('count') ?? DEFAULT_PAGE_SIZE)
  const count = Number.isInteger(requested)
    ? Math.min(Math.max(requested, 1), MAX_PAGE_SIZE)
    : DEFAULT_PAGE_SIZE

  if (!/^\d+$/.test(cursor))
    throw new HttpError(400, 'cursor must be a number.')
  if (type && !KEY_TYPES.includes(type)) {
    throw new HttpError(400, `type must be one of ${KEY_TYPES.join(', ')}.`)
  }

  const started = Date.now()
  const found = new Set<string>()
  let next = cursor
  do {
    const reply = type
      ? await redis.scan(
          next,
          'MATCH',
          pattern,
          'COUNT',
          Math.max(count, 100),
          'TYPE',
          type,
        )
      : await redis.scan(next, 'MATCH', pattern, 'COUNT', Math.max(count, 100))
    next = reply[0]
    for (const key of reply[1]) found.add(key)
  } while (
    next !== '0' &&
    found.size < count &&
    Date.now() - started < SCAN_TIME_BUDGET_MS
  )

  const keys = [...found]
  const pipeline = redis.pipeline()
  for (const key of keys) pipeline.type(key).pttl(key)
  const replies = (await pipeline.exec()) ?? []
  const readAt = Date.now()

  const summaries: KeySummary[] = keys
    .map((key, index) => ({
      key,
      type: String(replies[index * 2]?.[1] ?? 'none'),
      ttlMs: Number(replies[index * 2 + 1]?.[1] ?? -2),
    }))
    // Keys can expire between SCAN and TYPE; drop the ones that are gone.
    .filter((summary) => summary.type !== 'none')

  const result: ScanKeysResult = { cursor: next, keys: summaries, readAt }
  return NextResponse.json(result)
})

/**
 * Sets (EXPIRE) or removes (PERSIST) the expiry of one or more keys.
 * Each key gets its own commands in a pipeline, so it also works on Redis
 * Cluster where the keys live in different slots.
 */
export const PATCH = withConnection(async ({ request, redis }) => {
  const body = await readJson<Partial<UpdateTtlPayload>>(request)
  const keys = body.keys
  const ttlSeconds = body.ttlSeconds ?? null

  if (
    !Array.isArray(keys) ||
    keys.length === 0 ||
    keys.some((key) => typeof key !== 'string')
  ) {
    throw new HttpError(400, 'Pick at least one key.')
  }
  if (keys.length > MAX_BULK_KEYS) {
    throw new HttpError(400, `Change at most ${MAX_BULK_KEYS} keys at a time.`)
  }
  if (
    ttlSeconds !== null &&
    (!Number.isInteger(ttlSeconds) || ttlSeconds <= 0)
  ) {
    throw new HttpError(
      400,
      'TTL must be a whole number of seconds greater than 0.',
    )
  }

  const pipeline = redis.pipeline()
  for (const key of keys) {
    pipeline.exists(key)
    if (ttlSeconds === null) pipeline.persist(key)
    else pipeline.expire(key, ttlSeconds)
  }
  const replies = (await pipeline.exec()) ?? []
  const failure = replies.find(([error]) => error)?.[0]
  if (failure) throw failure

  const updated = keys.filter(
    (_, index) => Number(replies[index * 2]?.[1]) === 1,
  ).length
  const result: UpdateTtlResult = {
    updated,
    missing: keys.length - updated,
    readAt: Date.now(),
  }
  return NextResponse.json(result)
})

/** Deletes one or more keys. UNLINK frees memory in the background; DEL is the fallback on old servers. */
export const DELETE = withConnection(async ({ request, redis }) => {
  const body = await readJson<Partial<DeleteKeysPayload>>(request)
  const keys = body.keys

  if (
    !Array.isArray(keys) ||
    keys.length === 0 ||
    keys.some((key) => typeof key !== 'string')
  ) {
    throw new HttpError(400, 'Pick at least one key.')
  }
  if (keys.length > MAX_BULK_KEYS) {
    throw new HttpError(400, `Delete at most ${MAX_BULK_KEYS} keys at a time.`)
  }

  const run = async (command: 'unlink' | 'del') => {
    const pipeline = redis.pipeline()
    for (const key of keys) pipeline[command](key)
    return (await pipeline.exec()) ?? []
  }

  let replies = await run('unlink')
  if (
    replies.some(([error]) => error && /unknown command/i.test(error.message))
  ) {
    replies = await run('del')
  }
  const failure = replies.find(([error]) => error)?.[0]
  if (failure) throw failure

  const result: DeleteKeysResult = {
    deleted: replies.reduce(
      (sum, [, removed]) => sum + Number(removed ?? 0),
      0,
    ),
  }
  return NextResponse.json(result)
})
