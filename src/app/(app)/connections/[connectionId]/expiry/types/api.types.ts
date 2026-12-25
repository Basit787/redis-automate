import type { RedisKeyType, TtlMs } from '../../keys/types/api.types'

export type ExpiringKey = {
  key: string
  type: RedisKeyType
  ttlMs: TtlMs
}

export type ExpiringKeysResult = {
  keys: ExpiringKey[]
  /** Keys looked at; may be less than the database when `complete` is false. */
  scanned: number
  complete: boolean
  readAt: number
}

export type BulkExpiryPayload = {
  pattern: string
  /** null removes the expiry. */
  ttlSeconds: number | null
  onlyWithoutTtl: boolean
  dryRun: boolean
}

export type BulkExpiryResult = {
  /** Keys the change applies to (or would, on a dry run). */
  matched: number
  updated: number
  /** False when the 100,000-key or 10-second limit stopped the scan early. */
  complete: boolean
  dryRun: boolean
}
