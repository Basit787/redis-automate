import type { ExpiringKey } from './api.types'

/** An expiring key with the time its TTL was read, so it can count down. */
export type ExpiringRow = ExpiringKey & { readAt: number }
