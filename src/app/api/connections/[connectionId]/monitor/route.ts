import type {
  MonitorCommand,
  MonitorEvent,
} from '../../../../(app)/connections/[connectionId]/monitor/types/api.types'
import { createMonitorClient } from '../../../_lib/redis/client'
import { withConnection } from '../../../_lib/with-connection'

/** MONITOR slows Redis down, so a session ends on its own after this. */
const MAX_SESSION_MS = 10 * 60_000
const FLUSH_EVERY_MS = 250
/** Per flush; extra commands are counted as dropped instead of sent. */
const MAX_BATCH = 500
const HEARTBEAT_MS = 15_000

/**
 * Streams MONITOR output as server-sent events. The browser reads it with
 * fetch (not EventSource) so the session cookie and abort signal work as usual.
 */
export const GET = withConnection(async ({ request, href, db }) => {
  const base = createMonitorClient(href, db)
  // monitor() opens its own connection; `base` itself never connects.
  const monitor = await base.monitor()
  monitor.on('error', () => {})

  const encoder = new TextEncoder()
  let buffer: MonitorCommand[] = []
  let dropped = 0
  let closed = false
  const timers: ReturnType<typeof setTimeout>[] = []

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (event: MonitorEvent) => {
        if (closed) return
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))
      }

      const close = (final?: MonitorEvent) => {
        if (closed) return
        if (final) send(final)
        closed = true
        for (const timer of timers) clearTimeout(timer)
        monitor.disconnect()
        try {
          controller.close()
        } catch {
          // Already closed by the client.
        }
      }

      monitor.on(
        'monitor',
        (time: string, args: string[], source: string, database: string) => {
          if (buffer.length >= MAX_BATCH) {
            dropped += 1
            return
          }
          buffer.push({
            at: Math.round(Number(time) * 1000),
            db: Number(database),
            source,
            args,
          })
        },
      )

      monitor.on('end', () => close({ type: 'end', reason: 'server-closed' }))
      request.signal.addEventListener('abort', () => close())

      timers.push(
        setInterval(() => {
          if (buffer.length === 0 && dropped === 0) return
          send({ type: 'batch', commands: buffer, dropped })
          buffer = []
          dropped = 0
        }, FLUSH_EVERY_MS),
        setInterval(() => {
          if (!closed) controller.enqueue(encoder.encode(': keep-alive\n\n'))
        }, HEARTBEAT_MS),
        setTimeout(
          () => close({ type: 'end', reason: 'time-limit' }),
          MAX_SESSION_MS,
        ),
      )

      send({ type: 'ready' })
    },
    cancel() {
      closed = true
      for (const timer of timers) clearTimeout(timer)
      monitor.disconnect()
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
})
