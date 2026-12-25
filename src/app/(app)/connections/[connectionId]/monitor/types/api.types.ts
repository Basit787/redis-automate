export type MonitorCommand = {
  at: number
  db: number
  source: string
  args: string[]
}

export type MonitorEvent =
  | { type: 'ready' }
  | { type: 'batch'; commands: MonitorCommand[]; dropped: number }
  | { type: 'end'; reason: 'time-limit' | 'server-closed' }
  | { type: 'error'; message: string }
