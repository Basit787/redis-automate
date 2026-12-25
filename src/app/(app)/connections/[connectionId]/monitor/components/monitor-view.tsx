'use client'

import {
  ChartBarIcon,
  Eraser,
  FlameIcon,
  ListIcon,
  Play,
  Square,
} from 'lucide-react'
import { BarChart, type BarDatum } from '@/components/charts/bar-chart'
import {
  RABadge,
  RACard,
  RAEmptyState,
  RAStatStrip,
  RATable,
  type RATableColumn,
} from '@/components/common'
import { BorderBeam } from '@/components/ui/border-beam'
import { Button } from '@/components/ui/button'
import { formatClockMs, formatNumber } from '@/lib/format'
import { useWorkspace } from '../../api/hook'
import { MAX_ROWS, useMonitorStream } from '../api/hook'
import type { MonitorRow, MonitorStatus } from '../types/monitor.types'

const STATUS_LABEL: Record<MonitorStatus, string> = {
  idle: 'Not running',
  connecting: 'Connecting…',
  live: 'Live',
  ended: 'Stopped',
}

const columns: RATableColumn<MonitorRow>[] = [
  {
    id: 'at',
    title: 'Time',
    accessor: (row) => row.at,
    cell: (row) => (
      <span className="tabular font-mono text-xs">{formatClockMs(row.at)}</span>
    ),
    searchable: false,
    width: '8.5rem',
  },
  {
    id: 'command',
    title: 'Command',
    accessor: (row) => row.args[0]?.toUpperCase() ?? '',
    cell: (row) => (
      <span className="font-mono text-xs font-medium">
        {row.args[0]?.toUpperCase()}
      </span>
    ),
    width: '9rem',
  },
  {
    id: 'args',
    title: 'Arguments',
    accessor: (row) => row.args.slice(1).join(' '),
    cell: (row) => (
      <span
        className="block max-w-[48ch] truncate font-mono text-xs"
        title={row.args.slice(1).join(' ')}
      >
        {row.args.slice(1).join(' ') || (
          <span className="text-muted-foreground">—</span>
        )}
      </span>
    ),
  },
  {
    id: 'db',
    title: 'DB',
    accessor: (row) => String(row.db),
    cell: (row) => <span className="tabular font-mono text-xs">{row.db}</span>,
    align: 'right',
    width: '4rem',
  },
  {
    id: 'source',
    title: 'Client',
    accessor: (row) => row.source,
    cell: (row) => (
      <span className="font-mono text-xs text-muted-foreground">
        {row.source}
      </span>
    ),
    tooltip: 'Address of the client that sent the command',
    width: '11rem',
  },
]

const distinct = (values: string[]) =>
  [...new Set(values)].sort().map((value) => ({ label: value, value }))

/** Most frequent values first, as bar chart data. */
const topCounts = (values: string[], limit = 15): BarDatum[] => {
  const counts = new Map<string, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, value]) => ({ id: label, label, value }))
}

// Commands whose first argument isn't a key.
const KEYLESS = new Set([
  'PING',
  'INFO',
  'SELECT',
  'AUTH',
  'HELLO',
  'CLIENT',
  'CONFIG',
  'MULTI',
  'EXEC',
  'DISCARD',
  'SCAN',
  'DBSIZE',
  'MONITOR',
  'COMMAND',
  'SLOWLOG',
  'MEMORY',
  'FLUSHDB',
  'FLUSHALL',
  'PUBLISH',
  'SUBSCRIBE',
  'EVAL',
  'EVALSHA',
  'SCRIPT',
  'ECHO',
  'TIME',
  'LATENCY',
  'QUIT',
])

const STATUS_BADGE: Record<
  MonitorStatus,
  { tone: 'success' | 'warn' | 'neutral'; label: string }
> = {
  live: { tone: 'success', label: STATUS_LABEL.live },
  connecting: { tone: 'warn', label: STATUS_LABEL.connecting },
  ended: { tone: 'neutral', label: STATUS_LABEL.ended },
  idle: { tone: 'neutral', label: STATUS_LABEL.idle },
}

export const MonitorView = () => {
  const { connectionId, db } = useWorkspace()
  const monitor = useMonitorStream(connectionId, db)
  const running = monitor.status === 'live' || monitor.status === 'connecting'
  const rows = monitor.rows
  const truncated = rows.length >= MAX_ROWS

  const newest = rows[0]?.at ?? 0
  const lastMinute = rows.filter((row) => row.at >= newest - 60_000).length
  const commands = rows.map((row) => row.args[0]?.toUpperCase() ?? '')
  const byCommand = topCounts(commands)
  const hotKeys = topCounts(
    rows
      .filter(
        (row) =>
          row.args.length > 1 && !KEYLESS.has(row.args[0]?.toUpperCase() ?? ''),
      )
      .map((row) => row.args[1]),
  )
  const status = STATUS_BADGE[monitor.status]

  const feed = (
    <RATable
      tableData={{
        caption: 'Commands received',
        rows,
        getRowId: (row) => row.id,
        columns,
        density: 'compact',
        maxHeight: '34rem',
        emptyMessage: running
          ? 'Waiting for the first command…'
          : 'No commands were recorded.',
        footer: truncated ? (
          <p className="text-xs text-muted-foreground">
            Showing the newest {formatNumber(MAX_ROWS)} commands.
          </p>
        ) : null,
      }}
      filter={{
        search: { placeholder: 'Filter commands, keys or clients' },
        selects: [
          {
            id: 'command',
            label: 'Command',
            allLabel: 'All commands',
            options: distinct(commands),
          },
          {
            id: 'db',
            label: 'Database',
            allLabel: 'All databases',
            options: distinct(rows.map((row) => String(row.db))).map(
              (option) => ({ ...option, label: `Database ${option.value}` }),
            ),
          },
        ],
      }}
    />
  )

  const fromFeed = truncated
    ? `Counted from the newest ${formatNumber(MAX_ROWS)} commands in the feed.`
    : 'Counted from the commands in the feed.'

  return (
    <div className="space-y-4">
      <RACard
        flush
        title="Live command feed"
        description="MONITOR can halve throughput on a busy server, so a session stops on its own after 10 minutes."
        decoration={
          monitor.status === 'live' ? (
            <BorderBeam
              size={140}
              duration={5}
              colorFrom="var(--signal)"
              colorTo="var(--signal-soft)"
            />
          ) : null
        }
        actions={
          <>
            {rows.length > 0 ? (
              <Button variant="ghost" onClick={monitor.clear}>
                <Eraser aria-hidden /> Clear feed
              </Button>
            ) : null}
            {running ? (
              <Button variant="outline" onClick={monitor.stop}>
                <Square aria-hidden /> Stop
              </Button>
            ) : (
              <Button variant="brand" onClick={monitor.start}>
                <Play aria-hidden />
                {monitor.status === 'ended'
                  ? 'Start again'
                  : 'Start monitoring'}
              </Button>
            )}
          </>
        }
      >
        <div className="border-t border-rule">
          <RAStatStrip
            stats={[
              {
                id: 'status',
                label: 'Status',
                value: (
                  <RABadge tone={status.tone} dot size="md">
                    {status.label}
                  </RABadge>
                ),
                hint: monitor.endReason ?? undefined,
              },
              {
                id: 'seen',
                label: 'Commands seen',
                value: formatNumber(monitor.total),
              },
              {
                id: 'minute',
                label: 'In the last minute',
                value: `${truncated ? 'At least ' : ''}${formatNumber(lastMinute)}`,
                hint: 'Of the commands in the feed',
              },
              {
                id: 'skipped',
                label: 'Skipped',
                value: formatNumber(monitor.dropped),
                tone: monitor.dropped > 0 ? 'warn' : 'default',
                hint:
                  monitor.dropped > 0
                    ? 'Arrived faster than the page can show; counts stay exact'
                    : undefined,
              },
              {
                id: 'top',
                label: 'Busiest command',
                value: byCommand[0] ? (
                  <span className="font-mono text-xl">
                    {byCommand[0].label}
                  </span>
                ) : (
                  '–'
                ),
                hint: byCommand[0]
                  ? `${formatNumber(byCommand[0].value)} calls in the feed`
                  : undefined,
              },
            ]}
          />
        </div>
      </RACard>

      {monitor.status === 'idle' ? (
        <RACard>
          <RAEmptyState
            title="Nothing recorded yet"
            description="Start monitoring to watch commands arrive. The newest show first."
            action={
              <Button variant="brand" onClick={monitor.start}>
                <Play aria-hidden /> Start monitoring
              </Button>
            }
          />
        </RACard>
      ) : (
        <RACard
          flush
          title="Commands"
          tabsLabel="Command feed view"
          tabs={[
            {
              id: 'feed',
              label: 'Feed',
              icon: ListIcon,
              badge: rows.length ? (
                <RABadge tone="neutral">{formatNumber(rows.length)}</RABadge>
              ) : undefined,
              content: feed,
            },
            {
              id: 'commands',
              label: 'Commands',
              icon: ChartBarIcon,
              content: (
                <div className="px-5 pb-5">
                  <p className="mb-3 text-xs text-muted-foreground">
                    {fromFeed}
                  </p>
                  <BarChart
                    data={byCommand}
                    label="Calls per command"
                    format={formatNumber}
                    emptyMessage="No commands yet."
                  />
                </div>
              ),
            },
            {
              id: 'keys',
              label: 'Hot keys',
              icon: FlameIcon,
              content: (
                <div className="px-5 pb-5">
                  <p className="mb-3 text-xs text-muted-foreground">
                    Keys touched most often. {fromFeed}
                  </p>
                  <BarChart
                    data={hotKeys}
                    label="Calls per key"
                    format={formatNumber}
                    emptyMessage="No key commands yet."
                  />
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  )
}
