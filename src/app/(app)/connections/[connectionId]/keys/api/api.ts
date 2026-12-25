import { apiClient, createApiError, toApiError } from '@/lib/api-client'
import type { ConnectionTarget } from '../../api/api'
import type {
  CreateKeyPayload,
  CreateKeyResult,
  DeleteKeysResult,
  EditKeyPayload,
  EditKeyResult,
  KeyDetail,
  ScanKeysResult,
  UpdateTtlResult,
} from '../types/api.types'

export const KEYS_PAGE_SIZE = 100

export type ScanKeysParams = ConnectionTarget & {
  pattern: string
  type: string
  cursor: string
}

export const scanKeys = async ({
  connectionId,
  db,
  pattern,
  type,
  cursor,
}: ScanKeysParams): Promise<ScanKeysResult> => {
  try {
    const response = await apiClient.get<ScanKeysResult>(
      `/connections/${connectionId}/keys`,
      {
        params: {
          db,
          pattern,
          type: type || undefined,
          cursor,
          count: KEYS_PAGE_SIZE,
        },
      },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to scan keys')
  }
}

export const getKeyDetail = async ({
  connectionId,
  db,
  key,
}: ConnectionTarget & { key: string }): Promise<KeyDetail> => {
  try {
    const response = await apiClient.get<KeyDetail>(
      `/connections/${connectionId}/key`,
      {
        params: { db, key },
      },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to load this key')
  }
}

export const updateKeysTtl = async ({
  connectionId,
  db,
  keys,
  ttlSeconds,
}: ConnectionTarget & {
  keys: string[]
  ttlSeconds: number | null
}): Promise<UpdateTtlResult> => {
  try {
    const response = await apiClient.patch<UpdateTtlResult>(
      `/connections/${connectionId}/keys`,
      { keys, ttlSeconds },
      { params: { db } },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to change the expiry')
  }
}

export const deleteKeys = async ({
  connectionId,
  db,
  keys,
}: ConnectionTarget & { keys: string[] }): Promise<DeleteKeysResult> => {
  try {
    const response = await apiClient.delete<DeleteKeysResult>(
      `/connections/${connectionId}/keys`,
      {
        params: { db },
        data: { keys },
      },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to delete keys')
  }
}

export const createKey = async ({
  connectionId,
  db,
  ...payload
}: ConnectionTarget & CreateKeyPayload): Promise<CreateKeyResult> => {
  try {
    const response = await apiClient.post<CreateKeyResult>(
      `/connections/${connectionId}/key`,
      payload,
      { params: { db } },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to create the key')
  }
}

export const editKey = async ({
  connectionId,
  db,
  ...payload
}: ConnectionTarget & EditKeyPayload): Promise<EditKeyResult> => {
  try {
    const response = await apiClient.patch<EditKeyResult>(
      `/connections/${connectionId}/key`,
      payload,
      { params: { db } },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to save the change')
  }
}
