import { apiClient, createApiError, toApiError } from '@/lib/api-client'
import type { MonitorEvent } from '../types/api.types'
import type { StreamMonitorParams } from '../types/monitor.types'

/** Reads `data: {...}` blocks from a server-sent event stream. */
const readEvents = async (
  stream: ReadableStream<Uint8Array>,
  onEvent: (event: MonitorEvent) => void,
) => {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { value, done } = await reader.read()
    if (done) return
    buffer += decoder.decode(value, { stream: true })

    let boundary = buffer.indexOf('\n\n')
    while (boundary !== -1) {
      const block = buffer.slice(0, boundary)
      buffer = buffer.slice(boundary + 2)
      boundary = buffer.indexOf('\n\n')

      // Lines starting with ":" are keep-alive comments.
      const data = block
        .split('\n')
        .filter((line) => line.startsWith('data: '))
        .map((line) => line.slice(6))
        .join('\n')
      if (data) onEvent(JSON.parse(data) as MonitorEvent)
    }
  }
}

/** An error response arrives as a stream too; pull the server's message out of it. */
const readErrorMessage = async (
  stream: ReadableStream<Uint8Array> | undefined,
  fallback: string,
) => {
  try {
    const text = await new Response(stream).text()
    return (JSON.parse(text) as { message?: string }).message ?? fallback
  } catch {
    return fallback
  }
}

/** Runs until the server ends the session or `signal` aborts it. */
export const streamMonitor = async ({
  connectionId,
  db,
  signal,
  onEvent,
}: StreamMonitorParams): Promise<void> => {
  try {
    const response = await apiClient.get<ReadableStream<Uint8Array>>(
      `/connections/${connectionId}/monitor`,
      { params: { db }, adapter: 'fetch', responseType: 'stream', signal },
    )

    if (!response.ok) {
      throw createApiError(
        await readErrorMessage(response.data, response.message),
        response.status,
      )
    }

    await readEvents(response.data, onEvent)
  } catch (error) {
    // Stopped by the user or by leaving the page: not an error.
    if (signal.aborted) return
    throw toApiError(error, 'Failed to stream commands')
  }
}
