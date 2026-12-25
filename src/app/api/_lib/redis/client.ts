import 'server-only'
import Redis, { type RedisOptions } from 'ioredis'

const BASE_OPTIONS: RedisOptions = {
  lazyConnect: true,
  connectTimeout: 5_000,
  commandTimeout: 10_000,
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
  // Give up after a few attempts; the pool drops ended clients and the next
  // request reconnects from scratch.
  retryStrategy: (attempt) => (attempt > 3 ? null : attempt * 250),
}

type PoolEntry = {
  client: Redis
  ready: Promise<void>
  lastUsed: number
}

const IDLE_TIMEOUT_MS = 5 * 60_000
const MAX_POOLED_CLIENTS = 100

// Survive hot reloads in development.
const globalForRedis = globalThis as unknown as {
  redisPool?: Map<string, PoolEntry>
}
const pool = globalForRedis.redisPool ?? new Map<string, PoolEntry>()
globalForRedis.redisPool = pool

const createClient = (href: string, db: number, extra?: RedisOptions) => {
  const client = new Redis(href, { ...BASE_OPTIONS, ...extra, db })
  // Errors surface through the failing command; without a listener ioredis
  // also logs every reconnect failure as an unhandled error event.
  client.on('error', () => {})
  return client
}

const sweepIdleClients = () => {
  const now = Date.now()
  for (const [key, entry] of pool) {
    if (
      now - entry.lastUsed > IDLE_TIMEOUT_MS ||
      pool.size > MAX_POOLED_CLIENTS
    ) {
      entry.client.disconnect()
      pool.delete(key)
    }
  }
}

/**
 * Returns a connected, pooled client for one saved connection + db.
 * `poolKey` identifies the saved connection; the URL is only used to open it.
 */
export const getPooledClient = async (
  poolKey: string,
  href: string,
  db: number,
): Promise<Redis> => {
  const key = `${poolKey}:${db}`
  let entry = pool.get(key)

  if (entry && entry.client.status === 'end') {
    pool.delete(key)
    entry = undefined
  }

  if (!entry) {
    const client = createClient(href, db)
    entry = { client, ready: client.connect(), lastUsed: Date.now() }
    pool.set(key, entry)
  }

  try {
    await entry.ready
  } catch (error) {
    entry.client.disconnect()
    pool.delete(key)
    throw error
  }

  entry.lastUsed = Date.now()
  sweepIdleClients()
  return entry.client
}

/** Closes every pooled client for a saved connection (after delete or edit). */
export const evictPooledClients = (poolKey: string) => {
  for (const [key, entry] of pool) {
    if (key.startsWith(`${poolKey}:`)) {
      entry.client.disconnect()
      pool.delete(key)
    }
  }
}

/** A short-lived client for a one-off check. Always disconnected afterwards. */
export const withTemporaryClient = async <T>(
  href: string,
  db: number,
  run: (client: Redis) => Promise<T>,
): Promise<T> => {
  const client = createClient(href, db, { retryStrategy: () => null })
  try {
    await client.connect()
    return await run(client)
  } finally {
    client.disconnect()
  }
}

/** A dedicated client for MONITOR; the caller must disconnect it. */
export const createMonitorClient = (href: string, db: number) =>
  createClient(href, db, {
    commandTimeout: undefined,
    retryStrategy: () => null,
  })
