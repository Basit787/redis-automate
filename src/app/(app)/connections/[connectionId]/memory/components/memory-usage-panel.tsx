'use client'

import {
  CircleCheckIcon,
  OctagonAlertIcon,
  TriangleAlertIcon,
} from 'lucide-react'
import { AreaChart } from '@/components/charts/area-chart'
import { RACard, RAErrorState } from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import { formatBytes, formatPercent } from '@/lib/format'
import { cn } from '@/lib/utils'
import { HISTORY_SAMPLES, POLL_INTERVAL_MS } from '../../api/hook'
import {
  MEMORY_WARN_RATIO,
  MemoryMeter,
  memoryUsage,
} from '../../components/memory-meter'
import type { InfoSnapshot } from '../../types/api.types'
import type { MemoryStatsResult } from '../types/api.types'
import { BarList } from './bar-list'

const WINDOW_MS = POLL_INTERVAL_MS * HISTORY_SAMPLES

type MemoryUsagePanelProps = {
  history: InfoSnapshot[]
  stats?: MemoryStatsResult
  isPending: boolean
  error: Error | null
  onRetry: () => void
}

/** Used memory over time beside how much room is left and what it holds. */
export const MemoryUsagePanel = ({
  history,
  stats,
  isPending,
  error,
  onRetry,
}: MemoryUsagePanelProps) => {
  const latest = history.at(-1)

  if (isPending) {
    return (
      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    )
  }

  if (!latest) {
    return (
      <RACard title="Memory used">
        <RAErrorState
          title="Couldn't read memory use"
          error={error}
          onRetry={onRetry}
        />
      </RACard>
    )
  }

  const { memory } = latest
  const usage = memoryUsage(memory)
  const breakdown = stats?.stats
  const outcome =
    memory.policy === 'noeviction' ? 'rejects writes' : 'starts evicting keys'

  const status =
    usage.level === 'critical'
      ? {
          icon: OctagonAlertIcon,
          tone: 'text-critical',
          text:
            usage.source === 'limit'
              ? `Almost full. At the limit Redis ${outcome}. Raise the limit or free memory now.`
              : 'Redis is using almost all of the server’s memory. The OS may stop it. Set a limit.',
        }
      : usage.level === 'warn'
        ? {
            icon: TriangleAlertIcon,
            tone: 'text-warn',
            text:
              usage.source === 'limit'
                ? `Over ${formatPercent(MEMORY_WARN_RATIO)} of the limit. At 100% Redis ${outcome}.`
                : 'Redis is using most of the server’s memory. Set a limit.',
          }
        : {
            icon: CircleCheckIcon,
            tone: 'text-success',
            text:
              usage.source === 'limit'
                ? 'Plenty of room below the limit.'
                : 'No limit is set. Without one, Redis can grow until the server runs out of memory.',
          }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <RACard
        title="Memory used"
        description="The last five minutes, sampled every 2 seconds."
      >
        <AreaChart
          data={history.map((sample) => ({
            t: sample.at,
            v: sample.memory.usedBytes,
          }))}
          label="Memory used"
          format={formatBytes}
          windowMs={WINDOW_MS}
          height={280}
          limit={
            memory.maxBytes > 0
              ? {
                  value: memory.maxBytes,
                  label: `Limit ${formatBytes(memory.maxBytes)}`,
                }
              : undefined
          }
        />
      </RACard>

      <RACard title="Room left">
        <div className="space-y-5">
          <MemoryMeter memory={memory} />
          <p className="flex items-start gap-2 text-sm">
            <status.icon
              aria-hidden
              className={cn('mt-0.5 size-4 shrink-0', status.tone)}
            />
            <span>{status.text}</span>
          </p>
          {usage.ratio !== null ? (
            <p className="tabular text-sm text-muted-foreground">
              {formatBytes(Math.max(0, usage.ceilingBytes - memory.usedBytes))}{' '}
              free, RSS {formatBytes(memory.rssBytes)}
            </p>
          ) : null}

          {breakdown ? (
            <div className="border-t border-rule pt-4">
              <h3 className="mb-3 text-sm font-medium">Data and overhead</h3>
              <BarList
                label="Data and overhead"
                items={[
                  {
                    id: 'dataset',
                    label: 'Your data',
                    value: breakdown.datasetBytes,
                    total: breakdown.totalAllocatedBytes,
                    valueLabel: formatBytes(breakdown.datasetBytes),
                    detail: `${formatPercent(breakdown.datasetBytes / Math.max(1, breakdown.totalAllocatedBytes))} of allocated memory`,
                  },
                  {
                    id: 'overhead',
                    label: 'Redis overhead',
                    value: breakdown.overheadBytes,
                    total: breakdown.totalAllocatedBytes,
                    valueLabel: formatBytes(breakdown.overheadBytes),
                    detail: `Client buffers ${formatBytes(breakdown.clientsBytes)}, replication backlog ${formatBytes(breakdown.replicationBacklogBytes)}, AOF buffer ${formatBytes(breakdown.aofBufferBytes)}, startup ${formatBytes(breakdown.startupBytes)}`,
                  },
                ]}
              />
            </div>
          ) : stats?.unavailable ? (
            <p className="border-t border-rule pt-4 text-sm text-muted-foreground">
              {stats.unavailable}
            </p>
          ) : null}
        </div>
      </RACard>
    </div>
  )
}
