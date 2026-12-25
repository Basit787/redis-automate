import { QueryCache, QueryClient } from '@tanstack/react-query'
import { ApiError } from './api-client'

const MAX_RETRIES = 2

const isUnauthorized = (error: unknown) =>
  error instanceof ApiError && error.status === 401

/** A query got 401: the session expired. Send the user back to sign in. */
const redirectToSignIn = () => {
  if (typeof window === 'undefined') return
  if (window.location.pathname.startsWith('/sign-in')) return
  const next = `${window.location.pathname}${window.location.search}`
  window.location.assign(`/sign-in?next=${encodeURIComponent(next)}`)
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      if (isUnauthorized(error)) redirectToSignIn()
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      gcTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status && error.status < 500) {
          return false
        }
        return failureCount < MAX_RETRIES
      },
    },
    mutations: {
      retry: false,
    },
  },
})
