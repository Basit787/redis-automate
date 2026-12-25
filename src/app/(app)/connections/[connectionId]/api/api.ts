import { apiClient, createApiError, toApiError } from '@/lib/api-client'
import type { ConnectionSummary } from '../../types/api.types'
import type {
  ClientEntry,
  InfoSnapshot,
  SlowlogEntry,
} from '../types/api.types'

export type ConnectionTarget = { connectionId: string; db: number }

export const getConnection = async (
  connectionId: string,
): Promise<ConnectionSummary> => {
  try {
    const response = await apiClient.get<ConnectionSummary>(
      `/connections/${connectionId}`,
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to load this connection')
  }
}

export const getInfo = async ({
  connectionId,
  db,
}: ConnectionTarget): Promise<InfoSnapshot> => {
  try {
    const response = await apiClient.get<InfoSnapshot>(
      `/connections/${connectionId}/info`,
      {
        params: { db },
      },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to read server stats')
  }
}

export const getSlowlog = async ({
  connectionId,
  db,
}: ConnectionTarget): Promise<SlowlogEntry[]> => {
  try {
    const response = await apiClient.get<SlowlogEntry[]>(
      `/connections/${connectionId}/slowlog`,
      {
        params: { db },
      },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to read the slow log')
  }
}

export const getClients = async ({
  connectionId,
  db,
}: ConnectionTarget): Promise<ClientEntry[]> => {
  try {
    const response = await apiClient.get<ClientEntry[]>(
      `/connections/${connectionId}/clients`,
      {
        params: { db },
      },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to list connected clients')
  }
}
