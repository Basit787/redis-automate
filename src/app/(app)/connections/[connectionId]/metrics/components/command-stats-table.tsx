'use client'

import { useState } from 'react'
import { BarChart } from '@/components/charts/bar-chart'
import {
  RACard,
  RAErrorState,
  RATable,
  type RATableColumn,
} from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import {
  formatCompact,
  formatMicros,
  formatNumber,
  formatPercent,
} from '@/lib/format'
import { useCommandStats } from '../api/hook'
import type { CommandStatRow } from '../types/api.types'

const TOP = 15

type ChartMetric = 'perMinute' | 'calls' | 'time'

const CHART_METRICS: { id: ChartMetric; label: string }[] = [
  { id: 'perMinute', label: 'Per minute' },
  { id: 'calls', label: 'All calls' },
  { id: 'time', label: 'Avg time' },
]

export const CommandStatsCard = ({
  connectionId,
  db,
  paused,
}: {
  connectionId: string
  db: number
  paused: boolean
}) => {
  const stats = useCommandStats(connectionId, db, paused)
  const [metric, setMetric] = useState<ChartMetric>('perMinute')
  const rows = stats.data?.rows ?? []
  const totalCalls = rows.reduce((sum, row) => sum + row.calls, 0)
  const hasRates = rows.some((row) => row.perMinute !== null)

  const metricValue = (row: CommandStatRow) =>
    metric === 'perMinute'
      ? (row.perMinute ?? 0)
      : metric === 'calls'
        ? row.calls
        : row.usecPerCall
  const formatValue = (value: number) =>
    metric === 'time'
      ? formatMicros(value)
      : metric === 'calls'
        ? formatCompact(value)
        : formatNumber(Math.round(value))

  const chartRows = [...rows]
    .sort((a, b) => metricValue(b) - metricValue(a))
    .filter((row) => metricValue(row) > 0)
    .slice(0, TOP)

  const columns: RATableColumn<CommandStatRow>[] = [
    {
      id: 'command',
      title: 'Command',
      accessor: (row) => row.command,
      cell: (row) => (
        <span className="font-mono text-xs font-medium">{row.command}</span>
      ),
      sortable: true,
    },
    {
      id: 'perMinute',
      title: 'Per minute',
      accessor: (row) => row.perMinute ?? -1,
      cell: (row) =>
        row.perMinute === null ? (
          <span className="text-muted-foreground">–</span>
        ) : (
          <span className="tabular">
            {formatNumber(Math.round(row.perMinute))}
          </span>
        ),
      sortable: true,
      searchable: false,
      align: 'right',
      tooltip: 'Calls since the previous update, every 5 seconds',
    },
    {
      id: 'calls',
      title: 'Calls',
      accessor: (row) => row.calls,
      cell: (row) => (
        <span className="tabular">{formatCompact(row.calls)}</span>
      ),
      sortable: true,
      searchable: false,
      align: 'right',
    },
    {
      id: 'share',
      title: 'Share',
      accessor: (row) => (totalCalls > 0 ? row.calls / totalCalls : 0),
      cell: (row) => (
        <span className="tabular">
          {formatPercent(totalCalls > 0 ? row.calls / totalCalls : 0)}
        </span>
      ),
      sortable: true,
      searchable: false,
      align: 'right',
      tooltip: 'Share of all calls since the server started',
    },
    {
      id: 'usecPerCall',
      title: 'Avg time',
      accessor: (row) => row.usecPerCall,
      cell: (row) => (
        <span className="tabular">{formatMicros(row.usecPerCall)}</span>
      ),
      sortable: true,
      searchable: false,
      align: 'right',
    },
    {
      id: 'usecTotal',
      title: 'Total time',
      accessor: (row) => row.usecTotal,
      cell: (row) => (
        <span className="tabular">{formatMicros(row.usecTotal)}</span>
      ),
      sortable: true,
      searchable: false,
      align: 'right',
    },
    {
      id: 'errors',
      title: 'Errors',
      accessor: (row) => row.failed + row.rejected,
      cell: (row) =>
        row.failed + row.rejected > 0 ? (
          <span className="tabular font-medium text-critical">
            {formatNumber(row.failed + row.rejected)}
          </span>
        ) : (
          <span className="tabular text-muted-foreground">0</span>
        ),
      sortable: true,
      searchable: false,
      align: 'right',
      tooltip: 'Calls that were rejected or failed',
    },
  ]

  const chart = stats.isPending ? (
    <div className="space-y-2 px-5 pb-5">
      {[0, 1, 2, 3, 4].map((row) => (
        <Skeleton key={row} className="h-6 w-full" />
      ))}
    </div>
  ) : (
    <div className="space-y-4 px-5 pb-5">
      <fieldset className="flex flex-wrap items-center gap-2 text-sm">
        <legend className="sr-only">Rank commands by</legend>
        <span aria-hidden className="text-muted-foreground">
          Rank by
        </span>
        {CHART_METRICS.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={metric === option.id}
            onClick={() => setMetric(option.id)}
            className="h-7 rounded-full border border-border px-3 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-transparent aria-pressed:bg-signal-soft aria-pressed:text-foreground"
          >
            {option.label}
          </button>
        ))}
      </fieldset>
      <BarChart
        data={chartRows.map((row) => ({
          id: row.command,
          label: row.command,
          value: metricValue(row),
        }))}
        label={`Top commands by ${CHART_METRICS.find((m) => m.id === metric)?.label.toLowerCase()}`}
        format={formatValue}
        emptyMessage={
          metric === 'perMinute' && !hasRates
            ? 'Rates appear after the second update, in about 5 seconds.'
            : 'No commands in this period.'
        }
      />
    </div>
  )

  return (
    <RACard
      title="Commands"
      description="Calls per command since the server started or stats were last reset. Includes this app's own INFO calls."
      flush
      tabs={[
        { id: 'chart', label: 'Chart', content: chart },
        {
          id: 'table',
          label: 'Table',
          content:
            stats.isError && !stats.data ? (
              <div className="px-5 pb-5">
                <RAErrorState
                  title="Command stats didn't load"
                  error={stats.error}
                  onRetry={() => stats.refetch()}
                  retrying={stats.isFetching}
                />
              </div>
            ) : (
              <div className="border-t border-rule">
                <RATable
                  tableData={{
                    caption: 'Command statistics',
                    rows,
                    getRowId: (row) => row.command,
                    columns,
                    isLoading: stats.isPending,
                    density: 'compact',
                    maxHeight: '30rem',
                    initialSort: { id: 'calls', desc: true },
                    emptyMessage: 'No commands recorded yet.',
                  }}
                  filter={{ search: { placeholder: 'Find a command' } }}
                />
              </div>
            ),
        },
      ]}
      tabsLabel="Commands view"
    />
  )
}
