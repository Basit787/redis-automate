import { apiClient, createApiError, toApiError } from '@/lib/api-client'
import type { AuthResult } from '../../types/auth.types'
import type { SignInPayload } from '../types/api.types'

export const signIn = async (payload: SignInPayload): Promise<AuthResult> => {
  try {
    const response = await apiClient.post<AuthResult>(
      '/auth/sign-in/email',
      payload,
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to sign in')
  }
}
