'use client'

import { PauseIcon, PlayIcon } from 'lucide-react'
import { useState } from 'react'
import { RACard, RAErrorState, RAStatStrip, RATabs } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useInfoHistory, useWorkspace } from '../../api/hook'
import {
  clientsStat,
  evictedStat,
  hitRateStat,
  memoryStat,
  requestsStat,
} from './activity-stats'
import { CommandStatsCard } from './command-stats-table'
import { MetricExplorer } from './metric-explorer'

export const MetricsView = () => {
  const { connectionId, db } = useWorkspace()
  const [paused, setPaused] = useState(false)
  const info = useInfoHistory(connectionId, db, paused)
  const history = info.data ?? []
  const latest = history.at(-1)

  const status = paused ? (
    'Paused. Charts keep the samples collected so far.'
  ) : info.error ? (
    <span className="text-critical">
      Last update failed. Retrying every 2 seconds.
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden
        className="size-1.5 animate-pulse rounded-full bg-signal"
      />
      Updating every 2 seconds, last five minutes
    </span>
  )

  const activity = info.isPending ? (
    <Skeleton className="h-[32rem] rounded-2xl" />
  ) : !latest ? (
    <RACard>
      <RAErrorState
        title="Server stats didn't load"
        error={info.error}
        onRetry={() => info.refetch()}
        retrying={info.isFetching}
      />
    </RACard>
  ) : (
    <RACard flush>
      <RAStatStrip
        stats={[
          requestsStat(history, latest),
          memoryStat(history, latest),
          clientsStat(history, latest),
          hitRateStat(history, latest),
          evictedStat(history, latest),
        ]}
      />
      <div className="border-t border-rule">
        <MetricExplorer
          history={history}
          metrics={[
            'requests',
            'memory',
            'clients',
            'hitRate',
            'networkIn',
            'networkOut',
            'expired',
            'evicted',
          ]}
          height={300}
        />
      </div>
    </RACard>
  )

  return (
    <RATabs
      label="Metrics"
      tabs={[
        { id: 'activity', label: 'Server activity', content: activity },
        {
          id: 'commands',
          label: 'Commands',
          content: (
            <CommandStatsCard
              connectionId={connectionId}
              db={db}
              paused={paused}
            />
          ),
        },
      ]}
      actions={
        <>
          <span className="text-sm text-muted-foreground">{status}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPaused((value) => !value)}
            aria-pressed={paused}
          >
            {paused ? <PlayIcon /> : <PauseIcon />}
            {paused ? 'Resume updates' : 'Pause updates'}
          </Button>
        </>
      }
    />
  )
}
