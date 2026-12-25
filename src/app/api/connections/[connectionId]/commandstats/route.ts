import { NextResponse } from 'next/server'
import type {
  CommandStat,
  CommandStatsResult,
} from '../../../../(app)/connections/[connectionId]/metrics/types/api.types'
import { parseInfo } from '../../../_lib/redis/info'
import { withConnection } from '../../../_lib/with-connection'

/** INFO commandstats: calls and time per command since the server started (or CONFIG RESETSTAT). */
export const GET = withConnection(async ({ redis }) => {
  const section = parseInfo(await redis.info('commandstats')).commandstats ?? {}

  const num = (value: string | undefined) => {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
  }

  // Lines look like `cmdstat_client|list:calls=3,usec=120,usec_per_call=40.00,rejected_calls=0,failed_calls=0`.
  const stats: CommandStat[] = Object.entries(section)
    .filter(([name]) => name.startsWith('cmdstat_'))
    .map(([name, value]) => {
      const fields = Object.fromEntries(
        value.split(',').map((pair) => pair.split('=')),
      )
      return {
        command: name.slice('cmdstat_'.length).replace('|', ' ').toUpperCase(),
        calls: num(fields.calls),
        usecTotal: num(fields.usec),
        usecPerCall: num(fields.usec_per_call),
        rejected: num(fields.rejected_calls),
        failed: num(fields.failed_calls),
      }
    })
    .sort((a, b) => b.calls - a.calls)

  const result: CommandStatsResult = { at: Date.now(), stats }
  return NextResponse.json(result)
})
