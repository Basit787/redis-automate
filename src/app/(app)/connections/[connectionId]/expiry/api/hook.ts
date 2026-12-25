'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/hooks/use-toast'
import { plural } from '@/lib/format'
import type { BulkExpiryPayload } from '../types/api.types'
import { applyBulkExpiry, getExpiringKeys } from './api'

export const useExpiringKeys = (connectionId: string, db: number) =>
  useQuery({
    queryKey: ['connections', connectionId, 'expiring', db],
    queryFn: () => getExpiringKeys({ connectionId, db }),
    refetchInterval: 15_000,
  })

export const useBulkExpiry = (connectionId: string, db: number) => {
  const queryClient = useQueryClient()
  const { successToast, errorToast } = useToast()

  return useMutation({
    mutationFn: (payload: BulkExpiryPayload) =>
      applyBulkExpiry({ connectionId, db, ...payload }),
    onSuccess: (result, payload) => {
      if (result.dryRun) return
      queryClient.invalidateQueries({ queryKey: ['connections', connectionId] })
      successToast(
        payload.ttlSeconds === null ? 'Expiry removed' : 'Expiry set',
        `${plural(result.updated, 'key')} updated${result.complete ? '' : '. The limit stopped it early; run it again to continue'}.`,
      )
    },
    onError: (error) => errorToast(error, 'Could not change expiries'),
  })
}
