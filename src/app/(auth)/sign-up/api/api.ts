import { apiClient, createApiError, toApiError } from '@/lib/api-client'
import type { AuthResult } from '../../types/auth.types'
import type { SignUpPayload } from '../types/api.types'

export const signUp = async (payload: SignUpPayload): Promise<AuthResult> => {
  try {
    const response = await apiClient.post<AuthResult>(
      '/auth/sign-up/email',
      payload,
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to create your account')
  }
}
