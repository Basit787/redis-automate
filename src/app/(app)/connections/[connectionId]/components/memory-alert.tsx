'use client'

import { TriangleAlertIcon, XIcon } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { formatBytes, formatPercent } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useServerStatus } from '../api/hook'
import type { InfoSnapshot } from '../types/api.types'
import { type MemoryLevel, memoryUsage } from './memory-meter'

const RANK: Record<MemoryLevel, number> = { ok: 0, warn: 1, critical: 2 }

const describe = (memory: InfoSnapshot['memory']) => {
  const usage = memoryUsage(memory)
  const percent = formatPercent(usage.ratio ?? 0)
  const amounts = `${formatBytes(memory.usedBytes)} of ${formatBytes(usage.ceilingBytes)}`

  if (usage.source === 'system') {
    return {
      title: `Redis is using ${percent} of the server's memory`,
      body: `${amounts}, and no memory limit is set. If the server runs out, the operating system may stop Redis. Set a limit and an eviction policy.`,
    }
  }
  if (memory.policy === 'noeviction') {
    return {
      title: `Memory is ${percent} full`,
      body: `${amounts}. The eviction policy is noeviction, so at 100% Redis refuses writes. Free memory, raise the limit or choose an eviction policy.`,
    }
  }
  return {
    title: `Memory is ${percent} full`,
    body: `${amounts}. At the limit Redis evicts keys using ${memory.policy}, which can remove data your app still needs.`,
  }
}

/** Warns on every page of a connection when memory passes 80%, and again at 95%. */
export const MemoryAlert = ({
  connectionId,
  db,
}: {
  connectionId: string
  db: number
}) => {
  const status = useServerStatus(connectionId, db)
  const { warningToast } = useToast()
  const memory = status.data?.memory
  const level = memory ? memoryUsage(memory).level : 'ok'
  const [dismissedLevel, setDismissedLevel] = useState<MemoryLevel | null>(null)
  const previousLevel = useRef<MemoryLevel | null>(null)

  // Toast when usage crosses into a worse level while the page is open.
  // The first reading only sets the baseline; the banner covers that case.
  useEffect(() => {
    if (!memory) return
    const previous = previousLevel.current
    previousLevel.current = level
    if (previous !== null && RANK[level] > RANK[previous]) {
      const { title, body } = describe(memory)
      warningToast(title, body)
    }
  }, [level, memory, warningToast])

  const visible =
    memory !== undefined && level !== 'ok' && dismissedLevel !== level
  const text = memory ? describe(memory) : null

  return (
    <div aria-live="polite">
      {visible && text ? (
        <div
          className={cn(
            'mb-6 flex items-start gap-3 rounded-xl border px-4 py-3',
            level === 'critical'
              ? 'border-critical/30 bg-critical-soft'
              : 'border-warn/30 bg-warn-soft',
          )}
        >
          <TriangleAlertIcon
            aria-hidden
            className={cn(
              'mt-0.5 size-4 shrink-0',
              level === 'critical' ? 'text-critical' : 'text-warn',
            )}
          />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-medium text-sm">{text.title}</p>
            <p className="text-muted-foreground text-sm">{text.body}</p>
            <Link
              href={`/connections/${connectionId}/memory?db=${db}`}
              className="inline-block font-medium text-foreground text-sm underline underline-offset-4"
            >
              Manage memory
            </Link>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Hide this warning"
            onClick={() => setDismissedLevel(level)}
          >
            <XIcon />
          </Button>
        </div>
      ) : null}
    </div>
  )
}
