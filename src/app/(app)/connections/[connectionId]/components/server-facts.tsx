import type { ReactNode } from 'react'
import { RABadge, RACard } from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import {
  formatCompact,
  formatDateTime,
  formatDuration,
  formatRelative,
} from '@/lib/format'
import type { InfoSnapshot } from '../types/api.types'

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="min-w-0 rounded-xl bg-muted/60 px-3 py-2.5">
    <dt className="text-xs text-muted-foreground">{label}</dt>
    <dd className="tabular mt-0.5 truncate text-sm font-medium">{children}</dd>
  </div>
)

export const ServerFacts = ({
  latest,
}: {
  latest: InfoSnapshot | undefined
}) => {
  if (!latest) {
    return (
      <RACard title="Server">
        <div className="grid grid-cols-2 gap-2">
          {[0, 1, 2, 3, 4, 5].map((row) => (
            <Skeleton key={row} className="h-14 rounded-xl" />
          ))}
        </div>
      </RACard>
    )
  }

  const { server, memory, stats, persistence } = latest
  const fragmentationHigh = memory.fragmentationRatio > 1.5

  return (
    <RACard
      title="Server"
      description={
        <span className="flex flex-wrap items-center gap-1.5 pt-1">
          <RABadge tone="dark">Redis {server.version}</RABadge>
          <RABadge tone="outline">{server.role}</RABadge>
          <RABadge tone="outline">{server.mode}</RABadge>
        </span>
      }
    >
      <dl className="grid grid-cols-2 gap-2">
        <Fact label="Uptime">{formatDuration(server.uptimeSeconds)}</Fact>
        <Fact label="Eviction policy">
          <span className="font-mono text-xs">{memory.policy}</span>
        </Fact>
        <Fact label="Fragmentation">
          <span className={fragmentationHigh ? 'text-warn' : undefined}>
            {memory.fragmentationRatio.toFixed(2)}
            {fragmentationHigh ? ' (high)' : ''}
          </span>
        </Fact>
        <Fact label="Network">
          {stats.inputKbps.toFixed(1)} in, {stats.outputKbps.toFixed(1)} out
          KB/s
        </Fact>
        <Fact label="Keys expired">{formatCompact(stats.expiredKeys)}</Fact>
        <Fact label="Keys evicted">
          <span className={stats.evictedKeys > 0 ? 'text-warn' : undefined}>
            {formatCompact(stats.evictedKeys)}
          </span>
        </Fact>
        <Fact label="Last snapshot">
          <span
            title={
              persistence.lastSaveAt
                ? formatDateTime(persistence.lastSaveAt)
                : undefined
            }
          >
            {persistence.lastSaveAt
              ? formatRelative(persistence.lastSaveAt)
              : 'Never'}
          </span>
        </Fact>
        <Fact label="Append-only file">
          <RABadge tone={persistence.aofEnabled ? 'success' : 'neutral'} dot>
            {persistence.aofEnabled ? 'On' : 'Off'}
          </RABadge>
        </Fact>
      </dl>
      <p
        className="mt-3 truncate text-xs text-muted-foreground"
        title={server.os}
      >
        {server.os || 'Operating system not reported'}
      </p>
    </RACard>
  )
}
