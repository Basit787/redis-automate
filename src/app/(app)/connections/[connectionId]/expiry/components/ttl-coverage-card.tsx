'use client'

import { BarChart3Icon, Table2Icon } from 'lucide-react'
import {
  RABadge,
  RACard,
  RATable,
  type RATableColumn,
} from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import {
  formatDuration,
  formatNumber,
  formatPercent,
  plural,
} from '@/lib/format'
import { BarList } from '../../memory/components/bar-list'
import type { KeyspaceDb } from '../../types/api.types'

type CoverageRow = KeyspaceDb & { share: number }

const columns: RATableColumn<CoverageRow>[] = [
  {
    id: 'db',
    title: 'Database',
    accessor: (row) => row.db,
    cell: (row) => <span className="font-medium">Database {row.db}</span>,
    sortable: true,
  },
  {
    id: 'keys',
    title: 'Keys',
    accessor: (row) => row.keys,
    cell: (row) => <span className="tabular">{formatNumber(row.keys)}</span>,
    sortable: true,
    searchable: false,
    align: 'right',
  },
  {
    id: 'expires',
    title: 'With a TTL',
    accessor: (row) => row.expires,
    cell: (row) => <span className="tabular">{formatNumber(row.expires)}</span>,
    sortable: true,
    searchable: false,
    align: 'right',
  },
  {
    id: 'persistent',
    title: 'Without',
    accessor: (row) => row.keys - row.expires,
    cell: (row) => (
      <span className="tabular">{formatNumber(row.keys - row.expires)}</span>
    ),
    sortable: true,
    searchable: false,
    align: 'right',
  },
  {
    id: 'share',
    title: 'Coverage',
    accessor: (row) => row.share,
    cell: (row) => (
      <RABadge
        tone={row.share >= 0.5 ? 'success' : row.share > 0 ? 'warn' : 'neutral'}
      >
        {formatPercent(row.share)}
      </RABadge>
    ),
    sortable: true,
    searchable: false,
    align: 'right',
    tooltip: 'Share of keys that expire on their own',
  },
  {
    id: 'avg',
    title: 'Average TTL',
    accessor: (row) => row.avgTtlMs,
    cell: (row) => (
      <span className="tabular text-muted-foreground">
        {row.avgTtlMs > 0 ? formatDuration(row.avgTtlMs / 1000) : '–'}
      </span>
    ),
    sortable: true,
    searchable: false,
    align: 'right',
  },
]

type TtlCoverageCardProps = {
  keyspace?: KeyspaceDb[]
  isPending: boolean
}

/** Per database: how many keys will expire on their own. */
export const TtlCoverageCard = ({
  keyspace,
  isPending,
}: TtlCoverageCardProps) => {
  const rows: CoverageRow[] = (keyspace ?? [])
    .filter((entry) => entry.keys > 0)
    .map((entry) => ({ ...entry, share: entry.expires / entry.keys }))

  const title = 'Keys with a TTL'
  const description =
    'Keys without a TTL stay until they are deleted or evicted.'

  if (isPending || rows.length === 0) {
    return (
      <RACard title={title} description={description}>
        {isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No database holds any keys yet.
          </p>
        )}
      </RACard>
    )
  }

  return (
    <RACard
      title={title}
      description={description}
      flush
      tabsLabel="TTL coverage view"
      tabs={[
        {
          id: 'chart',
          label: 'Chart',
          icon: BarChart3Icon,
          content: (
            <div className="px-5 pb-5">
              <BarList
                label="Share of keys with a TTL, by database"
                items={rows.map((row) => ({
                  id: String(row.db),
                  label: `Database ${row.db}`,
                  value: row.expires,
                  total: row.keys,
                  valueLabel: `${formatPercent(row.share)} (${formatNumber(row.expires)} of ${formatNumber(row.keys)})`,
                  detail: `${plural(row.expires, 'key')} with a TTL, ${formatNumber(row.keys - row.expires)} without.${row.avgTtlMs > 0 ? ` Average TTL ${formatDuration(row.avgTtlMs / 1000)}.` : ''}`,
                }))}
              />
            </div>
          ),
        },
        {
          id: 'table',
          label: 'Table',
          icon: Table2Icon,
          content: (
            <RATable
              tableData={{
                caption: 'TTL coverage by database',
                rows,
                getRowId: (row) => String(row.db),
                columns,
                initialSort: { id: 'db' },
              }}
            />
          ),
        },
      ]}
    />
  )
}
