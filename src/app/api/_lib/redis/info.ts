import 'server-only'
import type Redis from 'ioredis'
import type { ServerHello } from '../../../(app)/connections/types/api.types'

export type InfoSections = Record<string, Record<string, string>>

/** Parses the text reply of INFO into `{ section: { field: value } }`. */
export const parseInfo = (raw: string): InfoSections => {
  const sections: InfoSections = {}
  let current = 'default'
  for (const line of raw.split(/\r?\n/)) {
    if (line.startsWith('#')) {
      current = line.slice(1).trim().toLowerCase()
      sections[current] ??= {}
      continue
    }
    const separator = line.indexOf(':')
    if (separator <= 0) continue
    sections[current] ??= {}
    sections[current][line.slice(0, separator)] = line
      .slice(separator + 1)
      .trim()
  }
  return sections
}

/** PING + INFO server, used to verify a URL before saving it. */
export const helloServer = async (redis: Redis): Promise<ServerHello> => {
  const started = performance.now()
  await redis.ping()
  const latencyMs = Math.round((performance.now() - started) * 10) / 10
  const [serverRaw, dbSize] = await Promise.all([
    redis.info('server'),
    redis.dbsize(),
  ])
  const server = parseInfo(serverRaw).server ?? {}
  let role = 'master'
  try {
    role = parseInfo(await redis.info('replication')).replication?.role ?? role
  } catch {
    // Some managed services hide replication info.
  }
  return {
    version: server.redis_version ?? server.valkey_version ?? 'unknown',
    mode: server.redis_mode ?? server.server_mode ?? 'standalone',
    role,
    latencyMs,
    dbSize,
  }
}
