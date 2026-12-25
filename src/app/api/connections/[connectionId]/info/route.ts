import { NextResponse } from 'next/server'
import type { InfoSnapshot } from '../../../../(app)/connections/[connectionId]/types/api.types'
import { parseInfo } from '../../../_lib/redis/info'
import { withConnection } from '../../../_lib/with-connection'

/** One INFO snapshot, shaped for the dashboard. The Overview polls this every 2 s. */
export const GET = withConnection(async ({ redis }) => {
  const info = parseInfo(await redis.info())
  const at = Date.now()

  const num = (value: string | undefined) => {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
  }

  const server = info.server ?? {}
  const clients = info.clients ?? {}
  const memory = info.memory ?? {}
  const stats = info.stats ?? {}
  const persistence = info.persistence ?? {}
  const lastSave = num(persistence.rdb_last_save_time)

  // Keyspace lines look like `db0:keys=12,expires=3,avg_ttl=1000`.
  const keyspace = Object.entries(info.keyspace ?? {})
    .filter(([name]) => /^db\d+$/.test(name))
    .map(([name, value]) => {
      const fields = Object.fromEntries(
        value.split(',').map((pair) => pair.split('=')),
      )
      return {
        db: Number(name.slice(2)),
        keys: num(fields.keys),
        expires: num(fields.expires),
        avgTtlMs: num(fields.avg_ttl),
      }
    })
    .sort((a, b) => a.db - b.db)

  const snapshot: InfoSnapshot = {
    at,
    server: {
      version: server.redis_version ?? server.valkey_version ?? 'unknown',
      mode: server.redis_mode ?? server.server_mode ?? 'standalone',
      os: server.os ?? '',
      uptimeSeconds: num(server.uptime_in_seconds),
      role: info.replication?.role ?? 'master',
    },
    clients: {
      connected: num(clients.connected_clients),
      blocked: num(clients.blocked_clients),
    },
    memory: {
      usedBytes: num(memory.used_memory),
      peakBytes: num(memory.used_memory_peak),
      rssBytes: num(memory.used_memory_rss),
      maxBytes: num(memory.maxmemory),
      systemBytes: num(memory.total_system_memory),
      policy: memory.maxmemory_policy ?? 'unknown',
      fragmentationRatio: num(memory.mem_fragmentation_ratio),
    },
    stats: {
      opsPerSec: num(stats.instantaneous_ops_per_sec),
      totalCommands: num(stats.total_commands_processed),
      totalConnections: num(stats.total_connections_received),
      hits: num(stats.keyspace_hits),
      misses: num(stats.keyspace_misses),
      expiredKeys: num(stats.expired_keys),
      evictedKeys: num(stats.evicted_keys),
      inputKbps: num(stats.instantaneous_input_kbps),
      outputKbps: num(stats.instantaneous_output_kbps),
    },
    persistence: {
      lastSaveAt: lastSave > 0 ? lastSave * 1000 : null,
      changesSinceSave: num(persistence.rdb_changes_since_last_save),
      aofEnabled: persistence.aof_enabled === '1',
    },
    keyspace,
  }

  return NextResponse.json(snapshot)
})
