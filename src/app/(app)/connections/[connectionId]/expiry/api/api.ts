import { apiClient, createApiError, toApiError } from '@/lib/api-client'
import type { ConnectionTarget } from '../../api/api'
import type {
  BulkExpiryPayload,
  BulkExpiryResult,
  ExpiringKeysResult,
} from '../types/api.types'

export const getExpiringKeys = async ({
  connectionId,
  db,
}: ConnectionTarget): Promise<ExpiringKeysResult> => {
  try {
    const response = await apiClient.get<ExpiringKeysResult>(
      `/connections/${connectionId}/expiry`,
      { params: { db } },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to find expiring keys')
  }
}

export const applyBulkExpiry = async ({
  connectionId,
  db,
  ...payload
}: ConnectionTarget & BulkExpiryPayload): Promise<BulkExpiryResult> => {
  try {
    const response = await apiClient.post<BulkExpiryResult>(
      `/connections/${connectionId}/expiry`,
      payload,
      { params: { db } },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to change expiries')
  }
}
