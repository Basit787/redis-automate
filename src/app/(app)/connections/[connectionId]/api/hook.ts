'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'next/navigation'
import { useSelectedDb } from '@/hooks/use-selected-db'
import type { InfoSnapshot } from '../types/api.types'
import { getClients, getConnection, getInfo, getSlowlog } from './api'

/** 2 s × 150 samples = the last five minutes on the live charts. */
export const POLL_INTERVAL_MS = 2_000
export const HISTORY_SAMPLES = 150

export const useConnection = (connectionId: string) =>
  useQuery({
    queryKey: ['connections', connectionId],
    queryFn: () => getConnection(connectionId),
  })

/**
 * Polls INFO and keeps the last two minutes of snapshots. The query's data is
 * the history itself, so it survives tab switches until the cache expires.
 * INFO is server-wide, so the history isn't keyed by db.
 */
export const useInfoHistory = (
  connectionId: string,
  db: number,
  paused: boolean,
) => {
  const queryClient = useQueryClient()

  return useQuery({
    queryKey: ['connections', connectionId, 'info-history'],
    queryFn: async () => {
      const snapshot = await getInfo({ connectionId, db })
      const previous =
        queryClient.getQueryData<InfoSnapshot[]>([
          'connections',
          connectionId,
          'info-history',
        ]) ?? []
      return [...previous, snapshot].slice(-HISTORY_SAMPLES)
    },
    refetchInterval: paused ? false : POLL_INTERVAL_MS,
    staleTime: 0,
  })
}

/**
 * Keyspace and memory for the sidebar, the database picker and the memory
 * warning. Refreshed every 10 s on every page of a connection.
 */
export const useServerStatus = (connectionId: string, db: number) =>
  useQuery({
    queryKey: ['connections', connectionId, 'status'],
    queryFn: async () => {
      const info = await getInfo({ connectionId, db })
      return {
        keyspace: info.keyspace,
        mode: info.server.mode,
        memory: info.memory,
      }
    },
    staleTime: 5_000,
    refetchInterval: 10_000,
  })

export const useSlowlog = (connectionId: string, db: number) =>
  useQuery({
    queryKey: ['connections', connectionId, 'slowlog', db],
    queryFn: () => getSlowlog({ connectionId, db }),
    staleTime: 15_000,
  })

export const useClients = (connectionId: string, db: number) =>
  useQuery({
    queryKey: ['connections', connectionId, 'clients', db],
    queryFn: () => getClients({ connectionId, db }),
    staleTime: 15_000,
  })

/** The connection this page is about and the database selected in the URL. */
export const useWorkspace = () => {
  const { connectionId } = useParams<{ connectionId: string }>()
  const connection = useConnection(connectionId)
  const db = useSelectedDb(connection.data?.defaultDb ?? 0)
  return { connectionId, connection: connection.data, db }
}
