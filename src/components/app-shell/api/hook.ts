'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useToast } from '@/hooks/use-toast'
import { useAuthStore } from '@/store/auth-store'
import { getSession, signOut } from './api'

export const useSession = () =>
  useQuery({
    queryKey: ['session'],
    queryFn: getSession,
    staleTime: 5 * 60 * 1000,
  })

export const useSignOut = () => {
  const logout = useAuthStore((state) => state.logout)
  const queryClient = useQueryClient()
  const router = useRouter()
  const { errorToast } = useToast()

  return useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      logout()
      queryClient.clear()
      router.replace('/sign-in')
    },
    onError: (error) => errorToast(error, 'Could not sign out'),
  })
}
