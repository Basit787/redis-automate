import { apiClient, createApiError, toApiError } from '@/lib/api-client'
import type { ConnectionTarget } from '../../api/api'
import type {
  FlushDatabaseResult,
  MemoryDoctorResult,
  MemoryKeysResult,
  MemoryStatsResult,
  PurgeMemoryResult,
  RedisConfig,
  UpdateConfigPayload,
} from '../types/api.types'

export const getRedisConfig = async ({
  connectionId,
  db,
}: ConnectionTarget): Promise<RedisConfig> => {
  try {
    const response = await apiClient.get<RedisConfig>(
      `/connections/${connectionId}/config`,
      { params: { db } },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to read the memory settings')
  }
}

export const updateRedisConfig = async ({
  connectionId,
  db,
  ...payload
}: ConnectionTarget & UpdateConfigPayload): Promise<RedisConfig> => {
  try {
    const response = await apiClient.patch<RedisConfig>(
      `/connections/${connectionId}/config`,
      payload,
      { params: { db } },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to change the memory settings')
  }
}

export const getMemoryStats = async ({
  connectionId,
  db,
}: ConnectionTarget): Promise<MemoryStatsResult> => {
  try {
    const response = await apiClient.get<MemoryStatsResult>(
      `/connections/${connectionId}/memory`,
      { params: { db } },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to read memory stats')
  }
}

export const getMemoryDoctor = async ({
  connectionId,
  db,
}: ConnectionTarget): Promise<MemoryDoctorResult> => {
  try {
    const response = await apiClient.get<MemoryDoctorResult>(
      `/connections/${connectionId}/memory`,
      { params: { db, doctor: 1 } },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to run the memory doctor')
  }
}

export const purgeMemory = async ({
  connectionId,
  db,
}: ConnectionTarget): Promise<PurgeMemoryResult> => {
  try {
    const response = await apiClient.post<PurgeMemoryResult>(
      `/connections/${connectionId}/memory`,
      { action: 'purge' },
      { params: { db } },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to release memory')
  }
}

export const getMemoryKeys = async ({
  connectionId,
  db,
}: ConnectionTarget): Promise<MemoryKeysResult> => {
  try {
    const response = await apiClient.get<MemoryKeysResult>(
      `/connections/${connectionId}/memory/keys`,
      { params: { db } },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to measure key sizes')
  }
}

export const flushDatabase = async ({
  connectionId,
  db,
}: ConnectionTarget): Promise<FlushDatabaseResult> => {
  try {
    const response = await apiClient.post<FlushDatabaseResult>(
      `/connections/${connectionId}/flush`,
      { confirmDb: db },
      { params: { db } },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to empty the database')
  }
}
