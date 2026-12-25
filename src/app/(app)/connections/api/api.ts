import { apiClient, createApiError, toApiError } from '@/lib/api-client'
import type {
  ConnectionSummary,
  CreateConnectionPayload,
  CreateConnectionResult,
  ServerHello,
  TestConnectionPayload,
} from '../types/api.types'

export const getConnections = async (): Promise<ConnectionSummary[]> => {
  try {
    const response = await apiClient.get<ConnectionSummary[]>('/connections')

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to load your connections')
  }
}

export const createConnection = async (
  payload: CreateConnectionPayload,
): Promise<CreateConnectionResult> => {
  try {
    const response = await apiClient.post<CreateConnectionResult>(
      '/connections',
      payload,
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to save the connection')
  }
}

export const testConnection = async (
  payload: TestConnectionPayload,
): Promise<ServerHello> => {
  try {
    const response = await apiClient.post<ServerHello>(
      '/connections/test',
      payload,
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to reach Redis')
  }
}

export const deleteConnection = async (
  connectionId: string,
): Promise<{ id: string }> => {
  try {
    const response = await apiClient.delete<{ id: string }>(
      `/connections/${connectionId}`,
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to delete the connection')
  }
}
