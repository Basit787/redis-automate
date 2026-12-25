'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/hooks/use-toast'
import { formatBytes, plural } from '@/lib/format'
import type { UpdateConfigPayload } from '../types/api.types'
import {
  flushDatabase,
  getMemoryDoctor,
  getMemoryKeys,
  getMemoryStats,
  getRedisConfig,
  purgeMemory,
  updateRedisConfig,
} from './api'

export const useMemoryStats = (connectionId: string, db: number) =>
  useQuery({
    queryKey: ['connections', connectionId, 'memory-stats'],
    queryFn: () => getMemoryStats({ connectionId, db }),
    refetchInterval: 15_000,
  })

/** Only runs while the doctor dialog is open. */
export const useMemoryDoctor = (
  connectionId: string,
  db: number,
  enabled: boolean,
) =>
  useQuery({
    queryKey: ['connections', connectionId, 'memory-doctor'],
    queryFn: () => getMemoryDoctor({ connectionId, db }),
    enabled,
    staleTime: 0,
    retry: false,
  })

/** A 3-second sample of key sizes; refreshed on demand. */
export const useMemoryKeys = (connectionId: string, db: number) =>
  useQuery({
    queryKey: ['connections', connectionId, 'memory-keys', db],
    queryFn: () => getMemoryKeys({ connectionId, db }),
    staleTime: 60_000,
    retry: false,
  })

export const useRedisConfig = (connectionId: string, db: number) =>
  useQuery({
    queryKey: ['connections', connectionId, 'config'],
    queryFn: () => getRedisConfig({ connectionId, db }),
    staleTime: 30_000,
  })

export const useUpdateRedisConfig = (connectionId: string, db: number) => {
  const queryClient = useQueryClient()
  const { successToast, errorToast } = useToast()

  return useMutation({
    mutationFn: (payload: UpdateConfigPayload) =>
      updateRedisConfig({ connectionId, db, ...payload }),
    onSuccess: (config, payload) => {
      queryClient.invalidateQueries({ queryKey: ['connections', connectionId] })
      successToast(
        payload.maxmemoryPolicy
          ? 'Eviction policy changed'
          : 'Memory limit changed',
        payload.maxmemoryPolicy
          ? `Redis now uses ${config.maxmemoryPolicy}. It resets on restart unless it's also set in redis.conf.`
          : `${config.maxmemoryBytes === 0 ? 'No limit' : formatBytes(config.maxmemoryBytes)}. It resets on restart unless it's also set in redis.conf.`,
      )
    },
    onError: (error) => errorToast(error, 'Could not change the setting'),
  })
}

export const usePurgeMemory = (connectionId: string, db: number) => {
  const queryClient = useQueryClient()
  const { successToast, errorToast } = useToast()

  return useMutation({
    mutationFn: () => purgeMemory({ connectionId, db }),
    onSuccess: ({ rssBeforeBytes, rssAfterBytes }) => {
      queryClient.invalidateQueries({ queryKey: ['connections', connectionId] })
      const freed = rssBeforeBytes - rssAfterBytes
      successToast(
        freed > 0 ? `Released ${formatBytes(freed)}` : 'Nothing to release',
        freed > 0
          ? 'The allocator returned unused pages to the operating system.'
          : 'The allocator had no unused pages to return.',
      )
    },
    onError: (error) => errorToast(error, 'Could not release memory'),
  })
}

export const useFlushDatabase = (connectionId: string, db: number) => {
  const queryClient = useQueryClient()
  const { successToast, errorToast } = useToast()

  return useMutation({
    mutationFn: () => flushDatabase({ connectionId, db }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['connections', connectionId] })
      successToast(
        `Database ${result.db} emptied`,
        `${plural(result.keysBefore, 'key')} deleted. Redis frees the memory in the background.`,
      )
    },
    onError: (error) => errorToast(error, 'Could not empty the database'),
  })
}
