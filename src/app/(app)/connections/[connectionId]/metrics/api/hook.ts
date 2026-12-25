'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { CommandStatRow } from '../types/api.types'
import { getCommandStats } from './api'

type CommandStatsView = { at: number; rows: CommandStatRow[] }

/** Polls INFO commandstats every 5 s and derives calls per minute from the previous poll. */
export const useCommandStats = (
  connectionId: string,
  db: number,
  paused: boolean,
) => {
  const queryClient = useQueryClient()

  return useQuery({
    queryKey: ['connections', connectionId, 'commandstats'],
    queryFn: async (): Promise<CommandStatsView> => {
      const { at, stats } = await getCommandStats({ connectionId, db })
      const previous = queryClient.getQueryData<CommandStatsView>([
        'connections',
        connectionId,
        'commandstats',
      ])
      const previousCalls = new Map(
        previous?.rows.map((row) => [row.command, row.calls]),
      )
      const elapsed = previous ? at - previous.at : 0

      return {
        at,
        rows: stats.map((stat) => {
          const before = previousCalls.get(stat.command) ?? 0
          // A counter that went down means CONFIG RESETSTAT ran; skip that interval.
          const perMinute =
            elapsed > 0 && stat.calls >= before
              ? ((stat.calls - before) / elapsed) * 60_000
              : null
          return { ...stat, perMinute }
        }),
      }
    },
    refetchInterval: paused ? false : 5_000,
    staleTime: 0,
  })
}
