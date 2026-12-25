'use client'

import { HourglassIcon, ScissorsIcon } from 'lucide-react'
import { AreaChart } from '@/components/charts/area-chart'
import { RACard, RAErrorState } from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCompact, formatNumber } from '@/lib/format'
import { HISTORY_SAMPLES, POLL_INTERVAL_MS } from '../../api/hook'
import { rateSeries } from '../../components/info-rates'
import type { InfoSnapshot } from '../../types/api.types'

const WINDOW_MS = POLL_INTERVAL_MS * HISTORY_SAMPLES
const wholeNumber = (value: number) => formatNumber(Math.round(value))

type ExpirationsCardProps = {
  history: InfoSnapshot[]
  isPending: boolean
  error: Error | null
  onRetry: () => void
}

/** Keys expired and evicted per minute, one chart per measure. */
export const ExpirationsCard = ({
  history,
  isPending,
  error,
  onRetry,
}: ExpirationsCardProps) => {
  const latest = history.at(-1)
  const title = 'Expirations and evictions'

  if (isPending) {
    return (
      <RACard title={title}>
        <Skeleton className="h-64 w-full" />
      </RACard>
    )
  }

  if (!latest) {
    return (
      <RACard title={title}>
        <RAErrorState
          title="Couldn't read expiry stats"
          error={error}
          onRetry={onRetry}
        />
      </RACard>
    )
  }

  const expired = rateSeries(history, (sample) => sample.stats.expiredKeys)
  const evicted = rateSeries(history, (sample) => sample.stats.evictedKeys)

  return (
    <RACard
      title={title}
      description="Per minute over the last five minutes, sampled every 2 seconds."
      tabsLabel="Expirations view"
      tabs={[
        {
          id: 'expired',
          label: 'Expired',
          icon: HourglassIcon,
          content: (
            <div className="space-y-3">
              <AreaChart
                data={expired}
                label="Keys expired per minute"
                format={wholeNumber}
                windowMs={WINDOW_MS}
                height={260}
              />
              <p className="text-sm text-muted-foreground">
                {formatCompact(latest.stats.expiredKeys)} keys expired since the
                server started. Redis deletes expired keys when they are read
                and by sampling in the background, so a key can stay in memory
                briefly after its TTL ends.
              </p>
            </div>
          ),
        },
        {
          id: 'evicted',
          label: 'Evicted',
          icon: ScissorsIcon,
          content: (
            <div className="space-y-3">
              <AreaChart
                data={evicted}
                label="Keys evicted per minute"
                format={wholeNumber}
                windowMs={WINDOW_MS}
                height={260}
              />
              <p className="text-sm text-muted-foreground">
                {latest.stats.evictedKeys > 0
                  ? `${formatCompact(latest.stats.evictedKeys)} keys evicted since start: Redis reached its memory limit and removed keys to make room. Raise the limit or set shorter TTLs.`
                  : 'No keys evicted since start. Eviction only happens at the memory limit.'}
              </p>
            </div>
          ),
        },
      ]}
    />
  )
}
