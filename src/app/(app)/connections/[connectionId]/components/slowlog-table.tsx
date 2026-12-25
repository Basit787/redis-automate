'use client'

import { RotateCwIcon } from 'lucide-react'
import { BarChart } from '@/components/charts/bar-chart'
import {
  RACard,
  RAErrorState,
  RATable,
  type RATableColumn,
} from '@/components/common'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateTime, formatMicros } from '@/lib/format'
import { useSlowlog } from '../api/hook'
import type { SlowlogEntry } from '../types/api.types'

const columns: RATableColumn<SlowlogEntry>[] = [
  {
    id: 'at',
    title: 'When',
    accessor: (row) => row.at,
    cell: (row) => (
      <span className="tabular whitespace-nowrap">
        {formatDateTime(row.at)}
      </span>
    ),
    sortable: true,
    searchable: false,
    width: '9rem',
  },
  {
    id: 'duration',
    title: 'Took',
    accessor: (row) => row.durationMicros,
    cell: (row) => (
      <span className="tabular whitespace-nowrap">
        {formatMicros(row.durationMicros)}
      </span>
    ),
    sortable: true,
    searchable: false,
    align: 'right',
    width: '7rem',
  },
  {
    id: 'command',
    title: 'Command',
    accessor: (row) => row.command.join(' '),
    cell: (row) => (
      <code
        className="block max-w-xl truncate font-mono text-xs"
        title={row.command.join(' ')}
      >
        <span className="font-medium">{row.command[0]?.toUpperCase()}</span>{' '}
        {row.command.slice(1).join(' ')}
      </code>
    ),
  },
  {
    id: 'client',
    title: 'Client',
    accessor: (row) => row.client,
    cell: (row) => (
      <span className="font-mono text-xs text-muted-foreground">
        {row.client || '–'}
      </span>
    ),
  },
]

export const SlowlogTable = ({
  connectionId,
  db,
}: {
  connectionId: string
  db: number
}) => {
  const slowlog = useSlowlog(connectionId, db)
  const entries = slowlog.data ?? []
  const slowest = entries.reduce(
    (max, entry) => Math.max(max, entry.durationMicros),
    0,
  )

  const refresh = (
    <Button
      variant="outline"
      size="sm"
      onClick={() => slowlog.refetch()}
      disabled={slowlog.isFetching}
    >
      <RotateCwIcon
        className={slowlog.isFetching ? 'animate-spin' : undefined}
      />
      Refresh
    </Button>
  )

  if (slowlog.isError) {
    return (
      <RACard title="Slow commands">
        <RAErrorState
          title="The slow log couldn't be read"
          error={slowlog.error}
          onRetry={() => slowlog.refetch()}
          retrying={slowlog.isFetching}
        />
      </RACard>
    )
  }

  return (
    <RACard
      title="Slow commands"
      description={
        entries.length > 0
          ? `The last ${entries.length} commands slower than the slowlog-log-slower-than setting. Slowest took ${formatMicros(slowest)}.`
          : "Commands slower than the server's slowlog-log-slower-than setting"
      }
      flush
      actions={refresh}
      tabsLabel="Slow log view"
      tabs={[
        {
          id: 'chart',
          label: 'Chart',
          content: (
            <div className="px-5 pb-5">
              {slowlog.isPending ? (
                <Skeleton className="h-56 rounded-xl" />
              ) : (
                <BarChart
                  orientation="vertical"
                  height={200}
                  data={[...entries].reverse().map((entry) => ({
                    id: String(entry.id),
                    label: entry.command[0]?.toUpperCase() ?? '?',
                    value: entry.durationMicros,
                  }))}
                  label="Duration of recent slow commands, oldest first"
                  format={formatMicros}
                  emptyMessage="No slow commands recorded."
                />
              )}
            </div>
          ),
        },
        {
          id: 'table',
          label: 'Table',
          content: (
            <div className="border-t border-rule">
              <RATable
                tableData={{
                  caption: 'Slow commands',
                  rows: entries,
                  getRowId: (row) => String(row.id),
                  columns,
                  isLoading: slowlog.isPending,
                  maxHeight: '28rem',
                  emptyMessage: 'No slow commands recorded.',
                }}
                filter={{
                  search: { placeholder: 'Search commands or clients' },
                }}
              />
            </div>
          ),
        },
      ]}
    />
  )
}
