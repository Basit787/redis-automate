import { NextResponse } from 'next/server'
import type {
  EvictionPolicy,
  RedisConfig,
  UpdateConfigPayload,
} from '../../../../(app)/connections/[connectionId]/memory/types/api.types'
import { HttpError, readJson } from '../../../_lib/http'
import { withConnection } from '../../../_lib/with-connection'

const POLICIES: EvictionPolicy[] = [
  'noeviction',
  'allkeys-lru',
  'allkeys-lfu',
  'allkeys-random',
  'volatile-lru',
  'volatile-lfu',
  'volatile-random',
  'volatile-ttl',
]

/** Managed services (ElastiCache, Upstash, Azure…) often block CONFIG. */
const BLOCKED =
  /NOPERM|unknown (sub)?command|not (allowed|available|supported)|disabled/i
const BLOCKED_REASON =
  'This server does not let clients change its configuration. Change it in your hosting provider’s console instead.'

/** The memory limit and eviction policy, and whether this client may change them. */
export const GET = withConnection(async ({ redis }) => {
  try {
    const reply = (await redis.call('CONFIG', 'GET', 'maxmemory*')) as string[]
    const values = new Map<string, string>()
    for (let index = 0; index < reply.length; index += 2) {
      values.set(reply[index], reply[index + 1])
    }
    const result: RedisConfig = {
      maxmemoryBytes: Number(values.get('maxmemory') ?? 0),
      maxmemoryPolicy: values.get('maxmemory-policy') ?? 'unknown',
      editable: true,
    }
    return NextResponse.json(result)
  } catch (error) {
    if (!(error instanceof Error) || !BLOCKED.test(error.message)) throw error
    // Fall back to INFO, which every server allows.
    const info = await redis.info('memory')
    const field = (name: string) =>
      info.match(new RegExp(`^${name}:(.*)$`, 'm'))?.[1]?.trim()
    const result: RedisConfig = {
      maxmemoryBytes: Number(field('maxmemory') ?? 0),
      maxmemoryPolicy: field('maxmemory_policy') ?? 'unknown',
      editable: false,
      reason: BLOCKED_REASON,
    }
    return NextResponse.json(result)
  }
})

/** Changes the memory limit and/or eviction policy with CONFIG SET. Not written to redis.conf. */
export const PATCH = withConnection(async ({ request, redis }) => {
  const body = await readJson<UpdateConfigPayload>(request)
  const { maxmemoryBytes, maxmemoryPolicy } = body

  if (maxmemoryBytes === undefined && maxmemoryPolicy === undefined) {
    throw new HttpError(400, 'Nothing to change.')
  }
  if (
    maxmemoryBytes !== undefined &&
    (!Number.isSafeInteger(maxmemoryBytes) || maxmemoryBytes < 0)
  ) {
    throw new HttpError(
      400,
      'The memory limit must be a whole number of bytes, 0 or more.',
    )
  }
  if (maxmemoryPolicy !== undefined && !POLICIES.includes(maxmemoryPolicy)) {
    throw new HttpError(
      400,
      `The policy must be one of ${POLICIES.join(', ')}.`,
    )
  }

  try {
    if (maxmemoryBytes !== undefined) {
      await redis.call('CONFIG', 'SET', 'maxmemory', String(maxmemoryBytes))
    }
    if (maxmemoryPolicy !== undefined) {
      await redis.call('CONFIG', 'SET', 'maxmemory-policy', maxmemoryPolicy)
    }
  } catch (error) {
    if (error instanceof Error && BLOCKED.test(error.message)) {
      throw new HttpError(403, BLOCKED_REASON)
    }
    throw error
  }

  const reply = (await redis.call('CONFIG', 'GET', 'maxmemory*')) as string[]
  const values = new Map<string, string>()
  for (let index = 0; index < reply.length; index += 2) {
    values.set(reply[index], reply[index + 1])
  }
  const result: RedisConfig = {
    maxmemoryBytes: Number(values.get('maxmemory') ?? 0),
    maxmemoryPolicy: values.get('maxmemory-policy') ?? 'unknown',
    editable: true,
  }
  return NextResponse.json(result)
})
