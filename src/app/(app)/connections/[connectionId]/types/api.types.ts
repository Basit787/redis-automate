export type KeyspaceDb = {
  db: number
  keys: number
  expires: number
  avgTtlMs: number
}

export type InfoSnapshot = {
  at: number
  server: {
    version: string
    mode: string
    os: string
    uptimeSeconds: number
    role: string
  }
  clients: {
    connected: number
    blocked: number
  }
  memory: {
    usedBytes: number
    peakBytes: number
    rssBytes: number
    maxBytes: number
    /** Total RAM of the host (INFO total_system_memory); 0 when the server hides it. */
    systemBytes: number
    policy: string
    fragmentationRatio: number
  }
  stats: {
    opsPerSec: number
    totalCommands: number
    totalConnections: number
    hits: number
    misses: number
    expiredKeys: number
    evictedKeys: number
    inputKbps: number
    outputKbps: number
  }
  persistence: {
    lastSaveAt: number | null
    changesSinceSave: number
    aofEnabled: boolean
  }
  keyspace: KeyspaceDb[]
}

export type SlowlogEntry = {
  id: number
  at: number
  durationMicros: number
  command: string[]
  client: string
}

export type ClientEntry = {
  id: string
  addr: string
  name: string
  ageSeconds: number
  idleSeconds: number
  db: number
  cmd: string
}
