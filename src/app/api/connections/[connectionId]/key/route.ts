import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import type {
  CreateKeyPayload,
  CreateKeyResult,
  EditKeyPayload,
  EditKeyResult,
  KeyDetail,
  KeyValue,
} from '../../../../(app)/connections/[connectionId]/keys/types/api.types'
import { HttpError, readJson, requireString } from '../../../_lib/http'
import { withConnection } from '../../../_lib/with-connection'

const MAX_KEY_LENGTH = 64 * 1024
/** How much of a large value the detail view loads. */
const MAX_STRING_BYTES = 256 * 1024
const MAX_COLLECTION_ITEMS = 500
const MAX_STREAM_ENTRIES = 100

const KEY_GONE =
  'This key no longer exists. It may have expired or been deleted.'
/** Writes are capped well below Redis's 512 MB so a paste can't stall the server. */
const MAX_VALUE_LENGTH = 5 * 1024 * 1024
const MAX_ITEMS = 1000
const KEY_TAKEN = 'A key with this name already exists.'
const NO_JSON_MODULE = "This server doesn't have the JSON module."
const LIST_MOVED = 'This item has moved or been removed. Reload the key.'
/** TTLs above ~68 years overflow some clients; nobody needs more. */
const MAX_TTL_SECONDS = 2_000_000_000

const requireValue = (value: unknown, field: string) => {
  if (typeof value !== 'string')
    throw new HttpError(400, `${field} is required.`)
  if (value.length > MAX_VALUE_LENGTH) {
    throw new HttpError(400, `${field} must be at most 5 MB.`)
  }
  return value
}

const requireName = (value: unknown, field: string) =>
  requireString(value, field, MAX_VALUE_LENGTH)

const requireIndex = (value: unknown) => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new HttpError(400, 'index must be a whole number, 0 or more.')
  }
  return value
}

const requireScore = (value: unknown) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new HttpError(400, 'score must be a number.')
  }
  return value
}

const requireJson = (value: unknown) => {
  const text = requireValue(value, 'value')
  try {
    JSON.parse(text)
  } catch {
    throw new HttpError(400, 'The value is not valid JSON.')
  }
  return text
}

const requireList = (value: unknown, field: string) => {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > MAX_ITEMS ||
    value.some((item) => typeof item !== 'string')
  ) {
    throw new HttpError(
      400,
      `${field} must be a list of 1 to ${MAX_ITEMS} strings.`,
    )
  }
  return value as string[]
}

const requirePairs = (value: unknown) => {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > MAX_ITEMS ||
    value.some(
      (pair) =>
        !Array.isArray(pair) ||
        pair.length !== 2 ||
        typeof pair[0] !== 'string' ||
        pair[0] === '' ||
        typeof pair[1] !== 'string',
    )
  ) {
    throw new HttpError(
      400,
      `fields must be 1 to ${MAX_ITEMS} pairs of a field name and a value.`,
    )
  }
  return value as [string, string][]
}

/** RedisJSON is a module; plain Redis answers "unknown command". */
const isMissingModule = (error: unknown) =>
  error instanceof Error && /unknown command/i.test(error.message)

/**
 * Sets a list item only if it still holds the value the browser saw.
 * Returns 0 when it changed, 1 when it was set.
 */
const LIST_SET_SCRIPT = `
if redis.call('LINDEX', KEYS[1], ARGV[1]) ~= ARGV[2] then return 0 end
redis.call('LSET', KEYS[1], ARGV[1], ARGV[3])
return 1`

/** Removes the item at an index, if it still holds the expected value. */
const LIST_REMOVE_SCRIPT = `
if redis.call('LINDEX', KEYS[1], ARGV[1]) ~= ARGV[2] then return 0 end
redis.call('LSET', KEYS[1], ARGV[1], ARGV[3])
return redis.call('LREM', KEYS[1], 1, ARGV[3])`

/** Type, TTL, size and (the first part of) the value of one key. */
export const GET = withConnection(async ({ request, redis }) => {
  const key = requireString(
    request.nextUrl.searchParams.get('key'),
    'key',
    MAX_KEY_LENGTH,
  )

  const type = await redis.type(key)
  if (type === 'none') throw new HttpError(404, KEY_GONE)

  // Flat [a, b, c, d] replies -> [[a, b], [c, d]]
  const pairs = (flat: string[]) => {
    const result: [string, string][] = []
    for (let i = 0; i < flat.length; i += 2) result.push([flat[i], flat[i + 1]])
    return result
  }

  let value: KeyValue
  let length = 0
  let truncated = false

  switch (type) {
    case 'string': {
      length = await redis.strlen(key)
      truncated = length > MAX_STRING_BYTES
      const text = truncated
        ? await redis.getrange(key, 0, MAX_STRING_BYTES - 1)
        : ((await redis.get(key)) ?? '')
      value = { kind: 'string', value: text }
      break
    }
    case 'hash': {
      length = await redis.hlen(key)
      truncated = length > MAX_COLLECTION_ITEMS
      const entries = truncated
        ? pairs((await redis.hscan(key, '0', 'COUNT', MAX_COLLECTION_ITEMS))[1])
        : Object.entries(await redis.hgetall(key))
      value = { kind: 'hash', entries }
      break
    }
    case 'list': {
      length = await redis.llen(key)
      const items = await redis.lrange(key, 0, MAX_COLLECTION_ITEMS - 1)
      truncated = length > items.length
      value = { kind: 'list', items }
      break
    }
    case 'set': {
      length = await redis.scard(key)
      const members =
        length > MAX_COLLECTION_ITEMS
          ? (await redis.sscan(key, '0', 'COUNT', MAX_COLLECTION_ITEMS))[1]
          : await redis.smembers(key)
      truncated = length > members.length
      value = { kind: 'set', members }
      break
    }
    case 'zset': {
      length = await redis.zcard(key)
      const members = pairs(
        await redis.zrange(key, 0, MAX_COLLECTION_ITEMS - 1, 'WITHSCORES'),
      )
      truncated = length > members.length
      value = { kind: 'zset', members }
      break
    }
    case 'stream': {
      length = await redis.xlen(key)
      const entries = await redis.xrevrange(
        key,
        '+',
        '-',
        'COUNT',
        MAX_STREAM_ENTRIES,
      )
      truncated = length > entries.length
      value = {
        kind: 'stream',
        entries: entries.map(([id, fields]) => ({ id, fields: pairs(fields) })),
      }
      break
    }
    case 'ReJSON-RL': {
      const json =
        ((await redis.call('JSON.GET', key)) as string | null) ?? 'null'
      length = json.length
      value = { kind: 'json', value: json }
      break
    }
    default:
      value = { kind: 'unsupported', type }
  }

  // Managed services often block OBJECT and MEMORY; treat them as optional.
  const [ttlMs, encoding, memoryBytes] = await Promise.all([
    redis.pttl(key),
    (redis.object('ENCODING', key) as Promise<string | null>).catch(() => null),
    (redis.memory('USAGE', key) as Promise<number | null>).catch(() => null),
  ])

  const detail: KeyDetail = {
    key,
    type,
    ttlMs,
    readAt: Date.now(),
    encoding,
    memoryBytes,
    length,
    truncated,
    value,
  }
  return NextResponse.json(detail)
})

/** Creates a key with a first value and an optional expiry. Never overwrites. */
export const POST = withConnection(async ({ request, redis }) => {
  const body = await readJson<Partial<CreateKeyPayload>>(request)
  const key = requireString(body.key, 'key', MAX_KEY_LENGTH)
  const ttlSeconds = body.ttlSeconds ?? null
  if (
    ttlSeconds !== null &&
    (typeof ttlSeconds !== 'number' ||
      !Number.isInteger(ttlSeconds) ||
      ttlSeconds <= 0 ||
      ttlSeconds > MAX_TTL_SECONDS)
  ) {
    throw new HttpError(400, 'ttlSeconds must be a whole number above 0.')
  }

  const value = body.value
  if (!value || typeof value !== 'object') {
    throw new HttpError(400, 'value is required.')
  }

  if ((await redis.exists(key)) > 0) throw new HttpError(409, KEY_TAKEN)

  if (value.type === 'json') {
    const json = requireJson(value.value)
    try {
      // NX: refuse if another client created the key in the meantime.
      const reply = await redis.call('JSON.SET', key, '$', json, 'NX')
      if (reply === null) throw new HttpError(409, KEY_TAKEN)
    } catch (error) {
      if (isMissingModule(error)) throw new HttpError(400, NO_JSON_MODULE)
      throw error
    }
    if (ttlSeconds !== null) await redis.expire(key, ttlSeconds)
  } else if (value.type === 'string') {
    const text = requireValue(value.value, 'value')
    const reply =
      ttlSeconds === null
        ? await redis.set(key, text, 'NX')
        : await redis.set(key, text, 'EX', ttlSeconds, 'NX')
    if (reply === null) throw new HttpError(409, KEY_TAKEN)
  } else {
    const multi = redis.multi()
    switch (value.type) {
      case 'hash':
        multi.hset(
          key,
          requireName(value.field, 'field'),
          requireValue(value.value, 'value'),
        )
        break
      case 'list':
        multi.rpush(key, ...requireList(value.items, 'items'))
        break
      case 'set':
        multi.sadd(key, ...requireList(value.members, 'members'))
        break
      case 'zset':
        multi.zadd(
          key,
          requireScore(value.score),
          requireName(value.member, 'member'),
        )
        break
      case 'stream':
        multi.xadd(key, '*', ...requirePairs(value.fields).flat())
        break
      default:
        throw new HttpError(
          400,
          'value.type is not a type this app can create.',
        )
    }
    if (ttlSeconds !== null) multi.expire(key, ttlSeconds)
    const replies = (await multi.exec()) ?? []
    const failed = replies.find(([error]) => error)
    if (failed?.[0]) throw failed[0]
  }

  const result: CreateKeyResult = { key }
  return NextResponse.json(result, { status: 201 })
})

/** The Redis type each edit applies to; `rename` works on any key. */
const OP_KEY_TYPE: Record<string, string | null> = {
  rename: null,
  'string.set': 'string',
  'hash.set': 'hash',
  'hash.delete': 'hash',
  'list.push': 'list',
  'list.set': 'list',
  'list.remove': 'list',
  'set.add': 'set',
  'set.remove': 'set',
  'zset.add': 'zset',
  'zset.remove': 'zset',
  'stream.add': 'stream',
  'stream.delete': 'stream',
  'json.set': 'ReJSON-RL',
}

/** One change to one key's name or value. */
export const PATCH = withConnection(async ({ request, redis }) => {
  const body = await readJson<Partial<EditKeyPayload>>(request)
  const key = requireString(body.key, 'key', MAX_KEY_LENGTH)
  const op = body.op
  if (!op || typeof op !== 'object' || !(op.type in OP_KEY_TYPE)) {
    throw new HttpError(400, 'op.type is not a change this app can make.')
  }

  const type = await redis.type(key)
  if (type === 'none') throw new HttpError(404, KEY_GONE)
  const expectedType = OP_KEY_TYPE[op.type]
  if (expectedType && type !== expectedType) {
    throw new HttpError(409, `This key is now a ${type}; reload it.`)
  }

  let finalKey = key
  const notFound = (what: string) =>
    new HttpError(404, `This ${what} no longer exists. Reload the key.`)

  switch (op.type) {
    case 'rename': {
      const newKey = requireString(op.newKey, 'newKey', MAX_KEY_LENGTH)
      if (newKey === key) throw new HttpError(400, 'Enter a different name.')
      if ((await redis.renamenx(key, newKey)) === 0) {
        throw new HttpError(409, KEY_TAKEN)
      }
      finalKey = newKey
      break
    }
    case 'string.set':
      // KEEPTTL: editing the value doesn't reset the expiry.
      await redis.call('SET', key, requireValue(op.value, 'value'), 'KEEPTTL')
      break
    case 'hash.set':
      await redis.hset(
        key,
        requireName(op.field, 'field'),
        requireValue(op.value, 'value'),
      )
      break
    case 'hash.delete':
      if ((await redis.hdel(key, requireName(op.field, 'field'))) === 0) {
        throw notFound('field')
      }
      break
    case 'list.push': {
      const item = requireValue(op.value, 'value')
      if (op.end === 'head') await redis.lpush(key, item)
      else await redis.rpush(key, item)
      break
    }
    case 'list.set': {
      const changed = await redis.eval(
        LIST_SET_SCRIPT,
        1,
        key,
        requireIndex(op.index),
        requireValue(op.expected, 'expected'),
        requireValue(op.value, 'value'),
      )
      if (changed === 0) throw new HttpError(409, LIST_MOVED)
      break
    }
    case 'list.remove': {
      const removed = await redis.eval(
        LIST_REMOVE_SCRIPT,
        1,
        key,
        requireIndex(op.index),
        requireValue(op.expected, 'expected'),
        `__redis_automate_removed__:${randomUUID()}`,
      )
      if (removed === 0) throw new HttpError(409, LIST_MOVED)
      break
    }
    case 'set.add':
      await redis.sadd(key, requireName(op.member, 'member'))
      break
    case 'set.remove':
      if ((await redis.srem(key, requireName(op.member, 'member'))) === 0) {
        throw notFound('member')
      }
      break
    case 'zset.add':
      await redis.zadd(
        key,
        requireScore(op.score),
        requireName(op.member, 'member'),
      )
      break
    case 'zset.remove':
      if ((await redis.zrem(key, requireName(op.member, 'member'))) === 0) {
        throw notFound('member')
      }
      break
    case 'stream.add':
      await redis.xadd(key, '*', ...requirePairs(op.fields).flat())
      break
    case 'stream.delete': {
      const id = requireString(op.id, 'id', 64)
      if (!/^\d+-\d+$/.test(id))
        throw new HttpError(400, 'id is not a stream entry ID.')
      if ((await redis.xdel(key, id)) === 0) throw notFound('entry')
      break
    }
    case 'json.set':
      try {
        await redis.call('JSON.SET', key, '$', requireJson(op.value))
      } catch (error) {
        if (isMissingModule(error)) throw new HttpError(400, NO_JSON_MODULE)
        throw error
      }
      break
  }

  const result: EditKeyResult = {
    key: finalKey,
    exists: (await redis.exists(finalKey)) > 0,
  }
  return NextResponse.json(result)
})
