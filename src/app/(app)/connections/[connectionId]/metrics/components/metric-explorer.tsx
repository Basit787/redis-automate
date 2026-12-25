'use client'

import { useState } from 'react'
import { AreaChart, type ChartPoint } from '@/components/charts/area-chart'
import {
  type RATab,
  RATabList,
  RATable,
  type RATableColumn,
  RATabPanels,
  RATabsRoot,
} from '@/components/common'
import { formatClock } from '@/lib/format'
import { cn } from '@/lib/utils'
import { HISTORY_SAMPLES, POLL_INTERVAL_MS } from '../../api/hook'
import type { InfoSnapshot } from '../../types/api.types'
import { METRICS, type MetricDef, type MetricId } from './metric-defs'
import { type ChartView, ViewToggle } from './view-toggle'

const WINDOW_MS = POLL_INTERVAL_MS * HISTORY_SAMPLES

const SamplesTable = ({
  points,
  def,
}: {
  points: ChartPoint[]
  def: MetricDef
}) => {
  const columns: RATableColumn<ChartPoint>[] = [
    {
      id: 't',
      title: 'Time',
      accessor: (row) => row.t,
      cell: (row) => <span className="tabular">{formatClock(row.t)}</span>,
      sortable: true,
      searchable: false,
    },
    {
      id: 'v',
      title: def.title,
      accessor: (row) => row.v,
      cell: (row) => (
        <span className="tabular font-medium">{def.format(row.v)}</span>
      ),
      sortable: true,
      searchable: false,
      align: 'right',
    },
  ]
  return (
    <div className="overflow-hidden rounded-xl border border-rule">
      <RATable
        tableData={{
          caption: `${def.title}, recent samples`,
          rows: [...points].reverse(),
          getRowId: (row) => String(row.t),
          columns,
          density: 'compact',
          maxHeight: '18rem',
          emptyMessage: 'Collecting samples…',
        }}
      />
    </div>
  )
}

const MetricPanel = ({
  def,
  history,
  latest,
  view,
  height,
}: {
  def: MetricDef
  history: InfoSnapshot[]
  latest: InfoSnapshot
  view: ChartView
  height: number
}) => {
  const points = def.series(history)
  const current = points.at(-1)?.v
  return (
    <div className="space-y-4">
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="tabular text-3xl font-semibold tracking-tight">
          {current === undefined ? '–' : def.format(current)}
        </span>
        <span
          className={cn(
            'text-sm text-muted-foreground',
            def.isWarning?.(latest) && 'text-warn',
          )}
        >
          {def.caption(latest)}
        </span>
      </p>
      {view === 'chart' ? (
        <AreaChart
          data={points}
          label={def.title}
          format={def.format}
          windowMs={WINDOW_MS}
          height={height}
          limit={def.limit?.(latest)}
        />
      ) : (
        <SamplesTable points={points} def={def} />
      )}
    </div>
  )
}

/**
 * One chart at a time: tabs pick the metric, the toggle shows it as a chart
 * or as a table of samples.
 */
export const MetricExplorer = ({
  history,
  metrics,
  title,
  height = 260,
}: {
  history: InfoSnapshot[]
  metrics: MetricId[]
  title?: string
  height?: number
}) => {
  const [view, setView] = useState<ChartView>('chart')
  const latest = history.at(-1)
  if (!latest) return null

  const tabs: RATab[] = metrics.map((id) => ({
    id,
    label: METRICS[id].label,
    content: (
      <MetricPanel
        def={METRICS[id]}
        history={history}
        latest={latest}
        view={view}
        height={height}
      />
    ),
  }))

  return (
    <RATabsRoot tabs={tabs}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          {title ? (
            <h2 className="font-semibold tracking-tight">{title}</h2>
          ) : null}
          <ViewToggle value={view} onChange={setView} />
        </div>
        <RATabList tabs={tabs} label="Metric" size="sm" />
      </div>
      <RATabPanels tabs={tabs} className="px-5 pb-5" />
    </RATabsRoot>
  )
}
