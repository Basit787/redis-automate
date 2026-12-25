export type RedisKeyType =
  | 'string'
  | 'hash'
  | 'list'
  | 'set'
  | 'zset'
  | 'stream'
  | 'ReJSON-RL'
  | (string & {})

/** TTL in ms as PTTL reports it: -1 = no expiry, -2 = key is gone. */
export type TtlMs = number

export type KeySummary = {
  key: string
  type: RedisKeyType
  ttlMs: TtlMs
}

export type ScanKeysResult = {
  /** "0" when the scan has covered the whole keyspace. */
  cursor: string
  keys: KeySummary[]
  /** When the server read this page, so TTLs can count down from it. */
  readAt: number
}

export type KeyValue =
  | { kind: 'string'; value: string }
  | { kind: 'hash'; entries: [field: string, value: string][] }
  | { kind: 'list'; items: string[] }
  | { kind: 'set'; members: string[] }
  | { kind: 'zset'; members: [member: string, score: string][] }
  | {
      kind: 'stream'
      entries: { id: string; fields: [field: string, value: string][] }[]
    }
  | { kind: 'json'; value: string }
  | { kind: 'unsupported'; type: string }

export type KeyDetail = {
  key: string
  type: RedisKeyType
  ttlMs: TtlMs
  readAt: number
  encoding: string | null
  memoryBytes: number | null
  /** Element count for collections, byte length for strings. */
  length: number
  /** True when only the first part of a large value was loaded. */
  truncated: boolean
  value: KeyValue
}

export type UpdateTtlPayload = {
  keys: string[]
  /** Seconds until expiry; null removes the expiry. */
  ttlSeconds: number | null
}

export type UpdateTtlResult = {
  /** Keys whose expiry changed. */
  updated: number
  /** Keys that no longer existed. */
  missing: number
  readAt: number
}

export type DeleteKeysPayload = {
  keys: string[]
}

export type DeleteKeysResult = {
  deleted: number
}

/** The first value of a new key, by type. */
export type NewKeyValue =
  | { type: 'string'; value: string }
  | { type: 'hash'; field: string; value: string }
  | { type: 'list'; items: string[] }
  | { type: 'set'; members: string[] }
  | { type: 'zset'; member: string; score: number }
  | { type: 'stream'; fields: [field: string, value: string][] }
  | { type: 'json'; value: string }

export type CreateKeyPayload = {
  key: string
  value: NewKeyValue
  /** Seconds until expiry; null keeps the key until it's deleted. */
  ttlSeconds: number | null
}

export type CreateKeyResult = {
  key: string
}

/**
 * One change to one key. List edits carry the value the browser saw at that
 * index (`expected`), so a list that changed meanwhile isn't edited blindly.
 */
export type KeyEditOp =
  | { type: 'rename'; newKey: string }
  | { type: 'string.set'; value: string }
  | { type: 'hash.set'; field: string; value: string }
  | { type: 'hash.delete'; field: string }
  | { type: 'list.push'; value: string; end: 'head' | 'tail' }
  | { type: 'list.set'; index: number; value: string; expected: string }
  | { type: 'list.remove'; index: number; expected: string }
  | { type: 'set.add'; member: string }
  | { type: 'set.remove'; member: string }
  | { type: 'zset.add'; member: string; score: number }
  | { type: 'zset.remove'; member: string }
  | { type: 'stream.add'; fields: [field: string, value: string][] }
  | { type: 'stream.delete'; id: string }
  | { type: 'json.set'; value: string }

export type EditKeyPayload = {
  key: string
  op: KeyEditOp
}

export type EditKeyResult = {
  /** The key's name after the change (differs after a rename). */
  key: string
  /** False when the change emptied a collection, which removes the key. */
  exists: boolean
}
