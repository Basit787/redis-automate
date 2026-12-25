import { NextResponse } from 'next/server'
import type {
  MemoryDoctorResult,
  MemoryStats,
  MemoryStatsResult,
  PurgeMemoryResult,
} from '../../../../(app)/connections/[connectionId]/memory/types/api.types'
import { HttpError, readJson } from '../../../_lib/http'
import { withConnection } from '../../../_lib/with-connection'

const BLOCKED =
  /NOPERM|unknown (sub)?command|not (allowed|available|supported)|disabled/i

/**
 * MEMORY STATS, plus the allocator from INFO. With `?doctor=1`, MEMORY DOCTOR's
 * report instead. Servers that block MEMORY get `stats: null` and a reason.
 */
export const GET = withConnection(async ({ request, redis }) => {
  if (request.nextUrl.searchParams.get('doctor') === '1') {
    try {
      const report = String(await redis.call('MEMORY', 'DOCTOR'))
      const result: MemoryDoctorResult = { report }
      return NextResponse.json(result)
    } catch (error) {
      if (error instanceof Error && BLOCKED.test(error.message)) {
        throw new HttpError(
          403,
          'This server does not allow MEMORY DOCTOR. Your hosting provider’s console may have a similar report.',
        )
      }
      throw error
    }
  }

  const info = await redis.info('memory')
  const allocator = info.match(/^mem_allocator:(.*)$/m)?.[1]?.trim() ?? null

  let reply: unknown[]
  try {
    reply = (await redis.call('MEMORY', 'STATS')) as unknown[]
  } catch (error) {
    if (!(error instanceof Error) || !BLOCKED.test(error.message)) throw error
    const result: MemoryStatsResult = {
      stats: null,
      allocator,
      unavailable:
        'This server does not allow MEMORY STATS, so the breakdown below is limited to INFO.',
    }
    return NextResponse.json(result)
  }

  // A flat [name, value, name, value…] reply; db.N entries are nested arrays.
  const values = new Map<string, unknown>()
  for (let index = 0; index < reply.length; index += 2) {
    values.set(String(reply[index]), reply[index + 1])
  }
  const num = (name: string) => {
    const parsed = Number(values.get(name))
    return Number.isFinite(parsed) ? parsed : 0
  }

  const stats: MemoryStats = {
    totalAllocatedBytes: num('total.allocated'),
    startupBytes: num('startup.allocated'),
    datasetBytes: num('dataset.bytes'),
    datasetPercent: num('dataset.percentage'),
    overheadBytes: num('overhead.total'),
    keysCount: num('keys.count'),
    bytesPerKey: num('keys.bytes-per-key'),
    replicationBacklogBytes: num('replication.backlog'),
    clientsBytes: num('clients.normal') + num('clients.slaves'),
    aofBufferBytes: num('aof.buffer'),
  }
  const result: MemoryStatsResult = { stats, allocator }
  return NextResponse.json(result)
})

/** `{ action: 'purge' }` runs MEMORY PURGE and reports RSS before and after. */
export const POST = withConnection(async ({ request, redis }) => {
  const body = await readJson<{ action?: string }>(request)
  if (body.action !== 'purge') {
    throw new HttpError(400, 'Unknown action. Use "purge".')
  }

  const rss = async () =>
    Number(
      (await redis.info('memory')).match(/^used_memory_rss:(\d+)/m)?.[1] ?? 0,
    )

  const rssBeforeBytes = await rss()
  try {
    await redis.call('MEMORY', 'PURGE')
  } catch (error) {
    if (error instanceof Error && BLOCKED.test(error.message)) {
      throw new HttpError(403, 'This server does not allow MEMORY PURGE.')
    }
    throw error
  }
  const result: PurgeMemoryResult = {
    rssBeforeBytes,
    rssAfterBytes: await rss(),
  }
  return NextResponse.json(result)
})
