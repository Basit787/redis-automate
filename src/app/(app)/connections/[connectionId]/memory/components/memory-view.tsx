'use client'

import {
  ActivityIcon,
  LayersIcon,
  SlidersHorizontalIcon,
  WrenchIcon,
} from 'lucide-react'
import {
  RACard,
  type RAStat,
  type RAStatDelta,
  RAStatStrip,
  RATabs,
} from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import { formatBytes, formatNumber, formatPercent } from '@/lib/format'
import { useInfoHistory, useWorkspace } from '../../api/hook'
import { memoryUsage } from '../../components/memory-meter'
import type { InfoSnapshot } from '../../types/api.types'
import { useMemoryStats } from '../api/hook'
import { EvictionPolicyCard } from './eviction-policy-card'
import { MemoryBreakdown } from './memory-breakdown'
import { MemoryLimitCard } from './memory-limit-card'
import { MemoryTools } from './memory-tools'
import { MemoryUsagePanel } from './memory-usage-panel'

/** Change in used memory over the last minute. Growth is bad news. */
const usedDelta = (history: InfoSnapshot[]): RAStatDelta | undefined => {
  const latest = history.at(-1)
  const earlier = latest
    ? history.find((sample) => sample.at >= latest.at - 60_000)
    : undefined
  if (!latest || !earlier || earlier === latest) return undefined
  const change = latest.memory.usedBytes - earlier.memory.usedBytes
  if (change === 0) return { label: 'Steady', direction: 'flat' }
  return {
    label: `${formatBytes(Math.abs(change))} in 1 min`,
    direction: change > 0 ? 'up' : 'down',
    sentiment: change > 0 ? 'bad' : 'good',
  }
}

const fragmentationHint = (ratio: number) =>
  ratio === 0
    ? 'Not reported'
    : ratio > 1.5
      ? 'High: the OS holds far more than the data needs'
      : ratio < 1
        ? 'Below 1: part of Redis is swapped to disk'
        : 'Healthy between 1 and 1.5'

export const MemoryView = () => {
  const { connectionId, db } = useWorkspace()
  const info = useInfoHistory(connectionId, db, false)
  const stats = useMemoryStats(connectionId, db)
  const history = info.data ?? []
  const latest = history.at(-1)
  const breakdown = stats.data?.stats

  const strip: RAStat[] = latest
    ? (() => {
        const { memory } = latest
        const usage = memoryUsage(memory)
        return [
          {
            id: 'used',
            label: 'Used',
            value: formatBytes(memory.usedBytes),
            tone:
              usage.level === 'critical'
                ? 'critical'
                : usage.level === 'warn'
                  ? 'warn'
                  : 'default',
            delta: usedDelta(history),
            hint:
              usage.ratio !== null
                ? `${formatPercent(usage.ratio)} of ${usage.source === 'limit' ? 'the limit' : 'server memory'}`
                : 'No limit set',
          },
          {
            id: 'limit',
            label: 'Limit',
            value: memory.maxBytes > 0 ? formatBytes(memory.maxBytes) : 'None',
            hint:
              memory.maxBytes > 0
                ? `Evicts by ${memory.policy}`
                : memory.systemBytes > 0
                  ? `The server has ${formatBytes(memory.systemBytes)}`
                  : 'Redis can grow without bound',
          },
          {
            id: 'peak',
            label: 'Peak',
            value: formatBytes(memory.peakBytes),
            hint: 'Highest since the server started',
          },
          {
            id: 'fragmentation',
            label: 'Fragmentation',
            value: memory.fragmentationRatio.toFixed(2),
            tone: memory.fragmentationRatio > 1.5 ? 'warn' : 'default',
            hint: fragmentationHint(memory.fragmentationRatio),
          },
          {
            id: 'keys',
            label: 'Keys',
            value: breakdown ? formatNumber(breakdown.keysCount) : '–',
            hint:
              breakdown && breakdown.keysCount > 0
                ? `About ${formatBytes(breakdown.bytesPerKey)} per key`
                : undefined,
          },
        ]
      })()
    : []

  return (
    <div className="space-y-6">
      <RACard flush>
        {latest ? (
          <RAStatStrip stats={strip} />
        ) : (
          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
            {['a', 'b', 'c', 'd', 'e'].map((id) => (
              <Skeleton key={id} className="h-16" />
            ))}
          </div>
        )}
      </RACard>

      <RATabs
        label="Memory views"
        tabs={[
          {
            id: 'usage',
            label: 'Usage',
            icon: ActivityIcon,
            content: (
              <MemoryUsagePanel
                history={history}
                stats={stats.data}
                isPending={info.isPending}
                error={info.error}
                onRetry={() => info.refetch()}
              />
            ),
          },
          {
            id: 'breakdown',
            label: 'Where memory goes',
            icon: LayersIcon,
            content: <MemoryBreakdown connectionId={connectionId} db={db} />,
          },
          {
            id: 'limit',
            label: 'Limit & policy',
            icon: SlidersHorizontalIcon,
            content: (
              <div className="grid gap-6 lg:grid-cols-2">
                <MemoryLimitCard
                  connectionId={connectionId}
                  db={db}
                  usedBytes={latest?.memory.usedBytes ?? 0}
                  policy={latest?.memory.policy ?? 'unknown'}
                />
                <EvictionPolicyCard
                  connectionId={connectionId}
                  db={db}
                  keyspace={latest?.keyspace}
                />
              </div>
            ),
          },
          {
            id: 'tools',
            label: 'Tools',
            icon: WrenchIcon,
            content: (
              <MemoryTools
                connectionId={connectionId}
                db={db}
                allocator={stats.data?.allocator ?? null}
              />
            ),
          },
        ]}
      />
    </div>
  )
}
