'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useToast } from '@/hooks/use-toast'
import {
  createConnection,
  deleteConnection,
  getConnections,
  testConnection,
} from './api'

export const useConnections = () =>
  useQuery({
    queryKey: ['connections'],
    queryFn: getConnections,
  })

export const useTestConnection = () => {
  const { errorToast } = useToast()

  return useMutation({
    mutationFn: testConnection,
    onError: (error) => errorToast(error, 'Could not connect'),
  })
}

export const useCreateConnection = () => {
  const queryClient = useQueryClient()
  const router = useRouter()
  const { successToast, errorToast } = useToast()

  return useMutation({
    mutationFn: createConnection,
    onSuccess: ({ connection, server }) => {
      queryClient.invalidateQueries({ queryKey: ['connections'] })
      successToast(
        'Connection saved',
        `Redis ${server.version} answered in ${server.latencyMs} ms.`,
      )
      router.push(`/connections/${connection.id}`)
    },
    onError: (error) => errorToast(error, 'Could not save the connection'),
  })
}

export const useDeleteConnection = () => {
  const queryClient = useQueryClient()
  const { successToast, errorToast } = useToast()

  return useMutation({
    mutationFn: deleteConnection,
    onSuccess: ({ id }) => {
      queryClient.removeQueries({ queryKey: ['connections', id] })
      queryClient.invalidateQueries({ queryKey: ['connections'] })
      successToast('Connection deleted')
    },
    onError: (error) => errorToast(error, 'Could not delete the connection'),
  })
}
