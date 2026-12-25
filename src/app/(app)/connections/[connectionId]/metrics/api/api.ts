import { apiClient, createApiError, toApiError } from '@/lib/api-client'
import type { ConnectionTarget } from '../../api/api'
import type { CommandStatsResult } from '../types/api.types'

export const getCommandStats = async ({
  connectionId,
  db,
}: ConnectionTarget): Promise<CommandStatsResult> => {
  try {
    const response = await apiClient.get<CommandStatsResult>(
      `/connections/${connectionId}/commandstats`,
      { params: { db } },
    )

    if (!response.ok) {
      throw createApiError(response.message, response.status)
    }

    return response.data
  } catch (error) {
    throw toApiError(error, 'Failed to load command stats')
  }
}
