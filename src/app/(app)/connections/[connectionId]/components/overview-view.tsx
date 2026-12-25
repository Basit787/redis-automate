'use client'

import { RACard, RAErrorState, RAStatStrip } from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import { useInfoHistory, useWorkspace } from '../api/hook'
import {
  clientsStat,
  hitRateStat,
  keysStat,
  memoryStat,
  requestsStat,
} from '../metrics/components/activity-stats'
import { MetricExplorer } from '../metrics/components/metric-explorer'
import { KeyspaceTable } from './keyspace-table'
import { ServerFacts } from './server-facts'

export const OverviewView = () => {
  const { connectionId, db } = useWorkspace()
  const info = useInfoHistory(connectionId, db, false)
  const history = info.data ?? []
  const latest = history.at(-1)

  if (info.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-96 rounded-2xl" />
        <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    )
  }

  if (!latest) {
    return (
      <RACard>
        <RAErrorState
          title="Server stats didn't load"
          error={info.error}
          onRetry={() => info.refetch()}
          retrying={info.isFetching}
        />
      </RACard>
    )
  }

  return (
    <div className="space-y-4">
      <RACard flush>
        <RAStatStrip
          stats={[
            memoryStat(history, latest),
            requestsStat(history, latest),
            keysStat(history, latest),
            hitRateStat(history, latest),
            clientsStat(history, latest),
          ]}
        />
        <div className="border-t border-rule">
          <MetricExplorer
            history={history}
            metrics={['requests', 'memory', 'clients', 'hitRate']}
            title="Activity"
            height={240}
          />
        </div>
      </RACard>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <KeyspaceTable
          connectionId={connectionId}
          keyspace={latest.keyspace}
          isLoading={false}
        />
        <ServerFacts latest={latest} />
      </div>
    </div>
  )
}
