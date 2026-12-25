'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useToast } from '@/hooks/use-toast'
import { useAuthStore } from '@/store/auth-store'
import { signUp } from './api'

export const useSignUp = () => {
  const login = useAuthStore((state) => state.login)
  const queryClient = useQueryClient()
  const router = useRouter()
  const { successToast, errorToast } = useToast()

  return useMutation({
    mutationFn: signUp,
    onSuccess: (data) => {
      login(data.user)
      queryClient.removeQueries({ queryKey: ['session'] })
      successToast(
        'Account created',
        'Add your first Redis connection to get started.',
      )
      router.replace('/connections')
    },
    onError: (error) => errorToast(error, 'Could not create your account'),
  })
}
