import type { RedisKeyType, TtlMs } from '../../keys/types/api.types'

export type EvictionPolicy =
  | 'noeviction'
  | 'allkeys-lru'
  | 'allkeys-lfu'
  | 'allkeys-random'
  | 'volatile-lru'
  | 'volatile-lfu'
  | 'volatile-random'
  | 'volatile-ttl'

export type RedisConfig = {
  /** 0 means no limit. */
  maxmemoryBytes: number
  maxmemoryPolicy: EvictionPolicy | string
  /** False when the server blocks CONFIG for this client. */
  editable: boolean
  reason?: string
}

export type UpdateConfigPayload = {
  maxmemoryBytes?: number
  maxmemoryPolicy?: EvictionPolicy
}

export type MemoryStats = {
  totalAllocatedBytes: number
  startupBytes: number
  datasetBytes: number
  datasetPercent: number
  overheadBytes: number
  keysCount: number
  bytesPerKey: number
  replicationBacklogBytes: number
  clientsBytes: number
  aofBufferBytes: number
}

export type MemoryStatsResult = {
  stats: MemoryStats | null
  allocator: string | null
  unavailable?: string
}

export type MemoryDoctorResult = { report: string }

export type PurgeMemoryResult = {
  rssBeforeBytes: number
  rssAfterBytes: number
}

export type MemoryKey = {
  key: string
  type: RedisKeyType
  ttlMs: TtlMs
  bytes: number
}

export type MemoryGroup = { name: string; bytes: number; keys: number }

export type MemoryKeysResult = {
  keys: MemoryKey[]
  byType: MemoryGroup[]
  byPrefix: MemoryGroup[]
  sampled: number
  sampledBytes: number
  complete: boolean
  readAt: number
}

export type FlushDatabasePayload = { confirmDb: number }

export type FlushDatabaseResult = { db: number; keysBefore: number }
