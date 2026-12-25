import type { SessionResult } from '@/components/app-shell/types/api.types'
import { apiClient, createApiError, toApiError } from '@/lib/api-client'

export const getSession = async (): Promise<SessionResult> => {
  try {
    const response = await apiClient.get<SessionResult>('/auth/get-session')

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to load your session')
  }
}

export const signOut = async (): Promise<{ success: boolean }> => {
  try {
    const response = await apiClient.post<{ success: boolean }>(
      '/auth/sign-out',
      {},
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to sign out')
  }
}
