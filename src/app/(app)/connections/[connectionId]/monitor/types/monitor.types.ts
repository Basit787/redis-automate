import type { MonitorCommand, MonitorEvent } from './api.types'

/** One line of the feed: a command plus a stable row id. */
export type MonitorRow = MonitorCommand & { id: string }

export type MonitorStatus = 'idle' | 'connecting' | 'live' | 'ended'

export type StreamMonitorParams = {
  connectionId: string
  db: number
  signal: AbortSignal
  onEvent: (event: MonitorEvent) => void
}
