import { NextResponse } from 'next/server'
import type {
  BulkExpiryPayload,
  BulkExpiryResult,
  ExpiringKey,
  ExpiringKeysResult,
} from '../../../../(app)/connections/[connectionId]/expiry/types/api.types'
import { HttpError, readJson } from '../../../_lib/http'
import { withConnection } from '../../../_lib/with-connection'

/** Keys returned by "expiring soon". */
const SOON_LIMIT = 100
/** How long "expiring soon" may scan before answering with what it has. */
const SOON_BUDGET_MS = 1_500
/** Bulk changes stop after this many keys or this long, whichever comes first. */
const BULK_MAX_KEYS = 100_000
const BULK_BUDGET_MS = 10_000
const BATCH = 500

/**
 * The keys closest to expiring, from as much of the database as one scan can
 * cover in 1.5 s. Keys without a TTL are skipped.
 */
export const GET = withConnection(async ({ redis }) => {
  const started = Date.now()
  let cursor = '0'
  let scanned = 0
  let soonest: ExpiringKey[] = []

  do {
    const [next, keys] = await redis.scan(cursor, 'COUNT', 1_000)
    cursor = next
    scanned += keys.length
    if (keys.length === 0) continue

    const pipeline = redis.pipeline()
    for (const key of keys) pipeline.pttl(key).type(key)
    const replies = (await pipeline.exec()) ?? []

    keys.forEach((key, index) => {
      const ttlMs = Number(replies[index * 2]?.[1] ?? -2)
      const type = String(replies[index * 2 + 1]?.[1] ?? 'none')
      if (ttlMs >= 0 && type !== 'none') {
        soonest.push({ key, type: type as ExpiringKey['type'], ttlMs })
      }
    })
    // Keep the list short while scanning large databases.
    if (soonest.length > SOON_LIMIT * 4) {
      soonest = soonest.sort((a, b) => a.ttlMs - b.ttlMs).slice(0, SOON_LIMIT)
    }
  } while (cursor !== '0' && Date.now() - started < SOON_BUDGET_MS)

  const result: ExpiringKeysResult = {
    keys: soonest.sort((a, b) => a.ttlMs - b.ttlMs).slice(0, SOON_LIMIT),
    scanned,
    complete: cursor === '0',
    readAt: Date.now(),
  }
  return NextResponse.json(result)
})

/**
 * Sets or removes the expiry of every key matching a pattern.
 * `dryRun` counts the keys that would change without touching them.
 */
export const POST = withConnection(async ({ request, redis }) => {
  const body = await readJson<Partial<BulkExpiryPayload>>(request)
  const pattern = typeof body.pattern === 'string' ? body.pattern.trim() : ''
  const ttlSeconds = body.ttlSeconds ?? null
  const onlyWithoutTtl = Boolean(body.onlyWithoutTtl)
  const dryRun = Boolean(body.dryRun)

  if (!pattern) throw new HttpError(400, 'Enter a key pattern, e.g. session:*')
  if (pattern.length > 1_024) {
    throw new HttpError(400, 'Keep the pattern under 1,024 characters.')
  }
  if (
    ttlSeconds !== null &&
    (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0)
  ) {
    throw new HttpError(
      400,
      'TTL must be a whole number of seconds greater than 0.',
    )
  }

  const started = Date.now()
  let cursor = '0'
  let matched = 0
  let updated = 0

  do {
    const [next, found] = await redis.scan(
      cursor,
      'MATCH',
      pattern,
      'COUNT',
      1_000,
    )
    cursor = next

    for (let offset = 0; offset < found.length; offset += BATCH) {
      const batch = found.slice(offset, offset + BATCH)

      // Which keys this change applies to: removing an expiry only touches keys
      // that have one; "only without a TTL" skips keys that already have one.
      const check = redis.pipeline()
      for (const key of batch) check.pttl(key)
      const ttls = ((await check.exec()) ?? []).map(([, ttl]) => Number(ttl))
      const targets = batch.filter((_, index) => {
        const ttl = ttls[index]
        if (ttl === -2) return false
        if (ttlSeconds === null) return ttl >= 0
        return onlyWithoutTtl ? ttl === -1 : true
      })
      matched += targets.length
      if (dryRun || targets.length === 0) continue

      const write = redis.pipeline()
      for (const key of targets) {
        if (ttlSeconds === null) write.persist(key)
        else write.expire(key, ttlSeconds)
      }
      const replies = (await write.exec()) ?? []
      const failure = replies.find(([error]) => error)?.[0]
      if (failure) throw failure
      updated += replies.filter(([, reply]) => Number(reply) === 1).length
    }
  } while (
    cursor !== '0' &&
    matched < BULK_MAX_KEYS &&
    Date.now() - started < BULK_BUDGET_MS
  )

  const result: BulkExpiryResult = {
    matched,
    updated,
    complete: cursor === '0',
    dryRun,
  }
  return NextResponse.json(result)
})
