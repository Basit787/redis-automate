'use client'

import {
  ActivityIcon,
  ListChecksIcon,
  PieChartIcon,
  ShieldIcon,
  TimerIcon,
} from 'lucide-react'
import {
  RACard,
  type RAStat,
  type RAStatDelta,
  RAStatStrip,
  RATabs,
} from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import {
  formatBytes,
  formatCompact,
  formatNumber,
  formatPercent,
  plural,
} from '@/lib/format'
import { useInfoHistory, useWorkspace } from '../../api/hook'
import { recentRate } from '../../components/info-rates'
import { useRedisConfig } from '../../memory/api/hook'
import { EvictionPolicyCard } from '../../memory/components/eviction-policy-card'
import type { InfoSnapshot } from '../../types/api.types'
import { BulkExpiryCard } from './bulk-expiry-card'
import { ExpirationsCard } from './expirations-card'
import { ExpiringSoonCard } from './expiring-soon-card'
import { TtlCoverageCard } from './ttl-coverage-card'

type Counter = (sample: InfoSnapshot) => number

/** How a per-minute rate moved: the last 30 s against the 30 s before. */
const rateDelta = (
  history: InfoSnapshot[],
  counter: Counter,
  sentimentWhenUp: RAStatDelta['sentiment'],
): RAStatDelta | undefined => {
  const latest = history.at(-1)
  if (!latest) return undefined
  const middle = history.find((sample) => sample.at >= latest.at - 30_000)
  const oldest = history.find((sample) => sample.at >= latest.at - 60_000)
  if (!middle || !oldest || middle === latest || oldest === middle)
    return undefined
  const rate = (from: InfoSnapshot, to: InfoSnapshot) =>
    (counter(to) - counter(from)) / (to.at - from.at)
  const now = rate(middle, latest)
  const before = rate(oldest, middle)
  if (before <= 0 || now < 0) return undefined
  const change = (now - before) / before
  const direction =
    Math.abs(change) < 0.005 ? 'flat' : change > 0 ? 'up' : 'down'
  return {
    label: formatPercent(Math.abs(change)),
    direction,
    sentiment:
      direction === 'flat'
        ? 'neutral'
        : direction === 'up'
          ? sentimentWhenUp
          : sentimentWhenUp === 'bad'
            ? 'good'
            : 'neutral',
  }
}

const perMinute = (value: number | null) =>
  value === null ? '–' : formatNumber(Math.round(value))

export const ExpiryView = () => {
  const { connectionId, db } = useWorkspace()
  const info = useInfoHistory(connectionId, db, false)
  const config = useRedisConfig(connectionId, db)
  const history = info.data ?? []
  const latest = history.at(-1)

  const totals = (latest?.keyspace ?? []).reduce(
    (sum, entry) => ({
      keys: sum.keys + entry.keys,
      expires: sum.expires + entry.expires,
    }),
    { keys: 0, expires: 0 },
  )
  const expired: Counter = (sample) => sample.stats.expiredKeys
  const evicted: Counter = (sample) => sample.stats.evictedKeys
  const expiredRate = recentRate(history, expired, 60_000)
  const evictedRate = recentRate(history, evicted, 60_000)

  const stats: RAStat[] = [
    {
      id: 'ttl',
      label: 'Keys with a TTL',
      value:
        totals.keys > 0 ? formatPercent(totals.expires / totals.keys) : '–',
      hint:
        totals.keys > 0
          ? `${formatNumber(totals.expires)} of ${plural(totals.keys, 'key')}`
          : 'No keys stored yet',
    },
    {
      id: 'expired',
      label: 'Expired per minute',
      value: perMinute(expiredRate),
      delta: rateDelta(history, expired, 'neutral'),
      hint: latest
        ? `${formatCompact(latest.stats.expiredKeys)} since start`
        : undefined,
    },
    {
      id: 'evicted',
      label: 'Evicted per minute',
      value: perMinute(evictedRate),
      tone: evictedRate ? 'warn' : 'default',
      delta: rateDelta(history, evicted, 'bad'),
      hint: latest
        ? latest.stats.evictedKeys > 0
          ? `${formatCompact(latest.stats.evictedKeys)} removed to make room since start`
          : 'None since start'
        : undefined,
    },
    {
      id: 'policy',
      label: 'Eviction policy',
      value: config.data ? (
        <span className="font-mono text-lg font-medium">
          {config.data.maxmemoryPolicy}
        </span>
      ) : (
        '–'
      ),
      hint: config.data
        ? config.data.maxmemoryBytes === 0
          ? 'No memory limit, so nothing is evicted'
          : `Applies at the ${formatBytes(config.data.maxmemoryBytes)} limit`
        : undefined,
    },
  ]

  return (
    <div className="space-y-6">
      <RACard flush>
        {info.isPending ? (
          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
            {['a', 'b', 'c', 'd'].map((id) => (
              <Skeleton key={id} className="h-16" />
            ))}
          </div>
        ) : (
          <RAStatStrip stats={stats} />
        )}
      </RACard>

      <RATabs
        label="Expiry views"
        tabs={[
          {
            id: 'soon',
            label: 'Expiring soon',
            icon: TimerIcon,
            content: <ExpiringSoonCard connectionId={connectionId} db={db} />,
          },
          {
            id: 'coverage',
            label: 'Coverage',
            icon: PieChartIcon,
            content: (
              <TtlCoverageCard
                keyspace={latest?.keyspace}
                isPending={info.isPending}
              />
            ),
          },
          {
            id: 'expirations',
            label: 'Expirations',
            icon: ActivityIcon,
            content: (
              <ExpirationsCard
                history={history}
                isPending={info.isPending}
                error={info.error}
                onRetry={() => info.refetch()}
              />
            ),
          },
          {
            id: 'bulk',
            label: 'Bulk expiry',
            icon: ListChecksIcon,
            content: <BulkExpiryCard connectionId={connectionId} db={db} />,
          },
          {
            id: 'policy',
            label: 'Policy',
            icon: ShieldIcon,
            content: (
              <EvictionPolicyCard
                connectionId={connectionId}
                db={db}
                keyspace={latest?.keyspace}
              />
            ),
          },
        ]}
      />
    </div>
  )
}
