import { NextResponse } from 'next/server'
import type { ClientEntry } from '../../../../(app)/connections/[connectionId]/types/api.types'
import { withConnection } from '../../../_lib/with-connection'

/** Connected clients from CLIENT LIST, most recently active first. */
export const GET = withConnection(async ({ redis }) => {
  const raw = (await redis.call('CLIENT', 'LIST')) as string

  // One client per line, as space-separated `field=value` pairs.
  const clients: ClientEntry[] = raw
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const fields: Record<string, string> = {}
      for (const part of line.split(' ')) {
        const separator = part.indexOf('=')
        if (separator > 0)
          fields[part.slice(0, separator)] = part.slice(separator + 1)
      }
      return {
        id: fields.id ?? '',
        addr: fields.addr ?? '',
        name: fields.name ?? '',
        ageSeconds: Number(fields.age ?? 0),
        idleSeconds: Number(fields.idle ?? 0),
        db: Number(fields.db ?? 0),
        cmd: fields.cmd ?? '',
      }
    })
    .sort((a, b) => a.idleSeconds - b.idleSeconds)

  return NextResponse.json(clients)
})
