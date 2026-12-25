'use client'

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useToast } from '@/hooks/use-toast'
import { plural } from '@/lib/format'
import type { CreateKeyPayload, KeyEditOp } from '../types/api.types'
import {
  createKey,
  deleteKeys,
  editKey,
  getKeyDetail,
  scanKeys,
  updateKeysTtl,
} from './api'

/** SCAN, one page per "Load more". */
export const useKeyScan = (
  connectionId: string,
  db: number,
  pattern: string,
  type: string,
) =>
  useInfiniteQuery({
    queryKey: ['connections', connectionId, 'keys', db, pattern, type],
    queryFn: ({ pageParam }) =>
      scanKeys({ connectionId, db, pattern, type, cursor: pageParam }),
    initialPageParam: '0',
    getNextPageParam: (lastPage) =>
      lastPage.cursor === '0' ? undefined : lastPage.cursor,
    staleTime: 30_000,
  })

export const useKeyDetail = (
  connectionId: string,
  db: number,
  key: string | null,
) =>
  useQuery({
    queryKey: ['connections', connectionId, 'key', db, key],
    queryFn: () => getKeyDetail({ connectionId, db, key: key ?? '' }),
    enabled: Boolean(key),
  })

export const useUpdateTtl = (connectionId: string, db: number) => {
  const queryClient = useQueryClient()
  const { successToast, errorToast } = useToast()

  return useMutation({
    mutationFn: ({
      keys,
      ttlSeconds,
    }: {
      keys: string[]
      ttlSeconds: number | null
    }) => updateKeysTtl({ connectionId, db, keys, ttlSeconds }),
    onSuccess: (result, { ttlSeconds }) => {
      // Prefix match: refreshes key lists, key details and keyspace counts.
      queryClient.invalidateQueries({ queryKey: ['connections', connectionId] })
      successToast(
        ttlSeconds === null ? 'Expiry removed' : 'Expiry set',
        `${plural(result.updated, 'key')} updated${result.missing > 0 ? `, ${plural(result.missing, 'key')} no longer existed` : ''}.`,
      )
    },
    onError: (error) => errorToast(error, 'Could not change the expiry'),
  })
}

export const useDeleteKeys = (connectionId: string, db: number) => {
  const queryClient = useQueryClient()
  const { successToast, errorToast } = useToast()

  return useMutation({
    mutationFn: (keys: string[]) => deleteKeys({ connectionId, db, keys }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['connections', connectionId] })
      successToast(`Deleted ${plural(result.deleted, 'key')}`)
    },
    onError: (error) => errorToast(error, 'Could not delete keys'),
  })
}

export const useCreateKey = (connectionId: string, db: number) => {
  const queryClient = useQueryClient()
  const { successToast, errorToast } = useToast()

  return useMutation({
    mutationFn: (payload: CreateKeyPayload) =>
      createKey({ connectionId, db, ...payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['connections', connectionId] })
      successToast('Key created')
    },
    onError: (error) => errorToast(error, 'Could not create the key'),
  })
}

/**
 * One change to a key. `doneTitle` is the toast shown on success, named after
 * the button that made the change ("Save value" -> "Value saved").
 */
export const useEditKey = (connectionId: string, db: number) => {
  const queryClient = useQueryClient()
  const { successToast, errorToast } = useToast()

  return useMutation({
    mutationFn: ({
      key,
      op,
    }: {
      key: string
      op: KeyEditOp
      doneTitle: string
    }) => editKey({ connectionId, db, key, op }),
    onSuccess: (result, { doneTitle }) => {
      queryClient.invalidateQueries({ queryKey: ['connections', connectionId] })
      successToast(
        doneTitle,
        result.exists
          ? undefined
          : 'That was the last item, so Redis removed the key.',
      )
    },
    onError: (error) => errorToast(error, 'Could not save the change'),
  })
}
