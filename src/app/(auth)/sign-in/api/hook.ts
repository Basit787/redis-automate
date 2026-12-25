'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useToast } from '@/hooks/use-toast'
import { useAuthStore } from '@/store/auth-store'
import { signIn } from './api'

/** Where to go after signing in: the page the proxy bounced us from, if it's ours. */
const nextPath = () => {
  const next = new URLSearchParams(window.location.search).get('next')
  return next?.startsWith('/') && !next.startsWith('//') ? next : '/connections'
}

export const useSignIn = () => {
  const login = useAuthStore((state) => state.login)
  const queryClient = useQueryClient()
  const router = useRouter()
  const { errorToast } = useToast()

  return useMutation({
    mutationFn: signIn,
    onSuccess: (data) => {
      login(data.user)
      queryClient.removeQueries({ queryKey: ['session'] })
      router.replace(nextPath())
    },
    onError: (error) => errorToast(error, 'Could not sign in'),
  })
}
