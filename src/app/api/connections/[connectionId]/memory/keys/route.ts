import { NextResponse } from 'next/server'
import type {
  MemoryGroup,
  MemoryKey,
  MemoryKeysResult,
} from '../../../../../(app)/connections/[connectionId]/memory/types/api.types'
import { HttpError } from '../../../../_lib/http'
import { withConnection } from '../../../../_lib/with-connection'

const BUDGET_MS = 3_000
const MAX_SAMPLED = 5_000
const TOP_KEYS = 50
const TOP_PREFIXES = 15

const BLOCKED =
  /NOPERM|unknown (sub)?command|not (allowed|available|supported)|disabled/i

/**
 * Samples up to 5,000 keys (3 s at most) with MEMORY USAGE to show where memory
 * goes: the biggest keys, and totals by type and by key prefix.
 */
export const GET = withConnection(async ({ redis }) => {
  const started = Date.now()
  let cursor = '0'
  let sampledBytes = 0
  const sampled: MemoryKey[] = []

  do {
    const [next, keys] = await redis.scan(cursor, 'COUNT', 500)
    cursor = next
    const batch = keys.slice(0, MAX_SAMPLED - sampled.length)
    if (batch.length === 0) continue

    const pipeline = redis.pipeline()
    for (const key of batch) {
      pipeline.call('MEMORY', 'USAGE', key, 'SAMPLES', '5').type(key).pttl(key)
    }
    const replies = (await pipeline.exec()) ?? []

    const blocked = replies.find(
      ([error]) => error && BLOCKED.test(error.message),
    )?.[0]
    if (blocked) {
      throw new HttpError(
        403,
        'This server does not allow MEMORY USAGE, so per-key sizes are not available.',
      )
    }

    batch.forEach((key, index) => {
      const bytes = Number(replies[index * 3]?.[1] ?? 0)
      const type = String(replies[index * 3 + 1]?.[1] ?? 'none')
      // Keys can expire between SCAN and MEMORY USAGE.
      if (type === 'none' || !Number.isFinite(bytes)) return
      sampledBytes += bytes
      sampled.push({
        key,
        type: type as MemoryKey['type'],
        ttlMs: Number(replies[index * 3 + 2]?.[1] ?? -1),
        bytes,
      })
    })
  } while (
    cursor !== '0' &&
    sampled.length < MAX_SAMPLED &&
    Date.now() - started < BUDGET_MS
  )

  const group = (name: (key: MemoryKey) => string) => {
    const totals = new Map<string, MemoryGroup>()
    for (const entry of sampled) {
      const id = name(entry)
      const current = totals.get(id) ?? { name: id, bytes: 0, keys: 0 }
      current.bytes += entry.bytes
      current.keys += 1
      totals.set(id, current)
    }
    return [...totals.values()].sort((a, b) => b.bytes - a.bytes)
  }

  const result: MemoryKeysResult = {
    keys: [...sampled].sort((a, b) => b.bytes - a.bytes).slice(0, TOP_KEYS),
    byType: group((entry) => entry.type),
    byPrefix: group((entry) => {
      const colon = entry.key.indexOf(':')
      return colon > 0 ? `${entry.key.slice(0, colon)}:*` : entry.key
    }).slice(0, TOP_PREFIXES),
    sampled: sampled.length,
    sampledBytes,
    complete: cursor === '0',
    readAt: Date.now(),
  }
  return NextResponse.json(result)
})
