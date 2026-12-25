/** A saved Redis connection as the browser sees it. The URL never leaves the server. */
export type ConnectionSummary = {
  id: string
  name: string
  host: string
  port: number
  username: string | null
  tls: boolean
  defaultDb: number
  lastConnectedAt: string | null
  createdAt: string
}

/** What a successful PING + INFO tells us about a server. */
export type ServerHello = {
  version: string
  mode: string
  role: string
  latencyMs: number
  dbSize: number
}

export type CreateConnectionPayload = {
  name: string
  url: string
}

export type TestConnectionPayload = {
  url: string
}

export type CreateConnectionResult = {
  connection: ConnectionSummary
  server: ServerHello
}
