'use client'

import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useToast } from '@/hooks/use-toast'
import type { MonitorEvent } from '../types/api.types'
import type { MonitorRow, MonitorStatus } from '../types/monitor.types'
import { streamMonitor } from './api'

/** The feed keeps the newest commands only, so a busy server can't freeze the tab. */
export const MAX_ROWS = 1_000

export const useMonitorStream = (connectionId: string, db: number) => {
  const { errorToast, infoToast } = useToast()
  const controller = useRef<AbortController | null>(null)
  const sequence = useRef(0)

  const [rows, setRows] = useState<MonitorRow[]>([])
  const [total, setTotal] = useState(0)
  const [dropped, setDropped] = useState(0)
  const [isReady, setIsReady] = useState(false)
  const [endReason, setEndReason] = useState<string | null>(null)

  const onEvent = (event: MonitorEvent) => {
    if (event.type === 'ready') setIsReady(true)
    if (event.type === 'end') {
      setEndReason(
        event.reason === 'time-limit'
          ? 'Stopped after 10 minutes to keep the server fast.'
          : 'The Redis server closed the connection.',
      )
    }
    if (event.type === 'batch') {
      const incoming = event.commands.map((command) => {
        sequence.current += 1
        return { ...command, id: String(sequence.current) }
      })
      setRows((current) =>
        [...incoming.reverse(), ...current].slice(0, MAX_ROWS),
      )
      setTotal((count) => count + event.commands.length)
      setDropped((count) => count + event.dropped)
    }
  }

  const stream = useMutation({
    mutationFn: (signal: AbortSignal) =>
      streamMonitor({ connectionId, db, signal, onEvent }),
    onSettled: () => setIsReady(false),
    onError: (error) => errorToast(error, 'Monitoring stopped'),
  })

  // Leaving the page ends the MONITOR session on the server too.
  useEffect(() => () => controller.current?.abort(), [])

  const start = () => {
    controller.current?.abort()
    controller.current = new AbortController()
    setEndReason(null)
    stream.mutate(controller.current.signal)
  }

  const stop = () => {
    controller.current?.abort()
    controller.current = null
    infoToast('Monitoring stopped')
  }

  const clear = () => {
    setRows([])
    setTotal(0)
    setDropped(0)
  }

  const status: MonitorStatus = stream.isPending
    ? isReady
      ? 'live'
      : 'connecting'
    : total > 0 || endReason
      ? 'ended'
      : 'idle'

  return { rows, total, dropped, status, endReason, start, stop, clear }
}
