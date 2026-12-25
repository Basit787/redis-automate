import { NextResponse } from 'next/server'
import type { SlowlogEntry } from '../../../../(app)/connections/[connectionId]/types/api.types'
import { withConnection } from '../../../_lib/with-connection'

const ENTRIES = 25

type RawSlowlogEntry = [
  id: number,
  timestamp: number,
  durationMicros: number,
  args: string[],
  client?: string,
  clientName?: string,
]

/** The most recent slow commands, newest first. */
export const GET = withConnection(async ({ redis }) => {
  const raw = (await redis.call('SLOWLOG', 'GET', ENTRIES)) as RawSlowlogEntry[]

  const entries: SlowlogEntry[] = raw.map(
    ([id, timestamp, durationMicros, args, client = '']) => ({
      id: Number(id),
      at: Number(timestamp) * 1000,
      durationMicros: Number(durationMicros),
      command: args.map(String),
      client,
    }),
  )

  return NextResponse.json(entries)
})
