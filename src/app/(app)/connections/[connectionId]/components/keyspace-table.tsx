'use client'

import { KeyRoundIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { BarChart } from '@/components/charts/bar-chart'
import { RACard, RATable, type RATableColumn } from '@/components/common'
import { formatDuration, formatNumber, formatPercent } from '@/lib/format'
import type { KeyspaceDb } from '../types/api.types'

const columns: RATableColumn<KeyspaceDb>[] = [
  {
    id: 'db',
    title: 'Database',
    accessor: (row) => row.db,
    cell: (row) => `Database ${row.db}`,
    sortable: true,
  },
  {
    id: 'keys',
    title: 'Keys',
    accessor: (row) => row.keys,
    cell: (row) => <span className="tabular">{formatNumber(row.keys)}</span>,
    sortable: true,
    align: 'right',
  },
  {
    id: 'expires',
    title: 'With a TTL',
    tooltip: 'Keys that will expire on their own',
    accessor: (row) => row.expires,
    cell: (row) => (
      <span className="tabular">
        {formatNumber(row.expires)}{' '}
        <span className="text-muted-foreground">
          ({formatPercent(row.expires / Math.max(row.keys, 1))})
        </span>
      </span>
    ),
    sortable: true,
    align: 'right',
  },
  {
    id: 'avgTtl',
    title: 'Average TTL',
    tooltip: "Redis's sampled estimate across keys that expire",
    accessor: (row) => row.avgTtlMs,
    cell: (row) => (
      <span className="tabular">
        {row.avgTtlMs > 0 ? formatDuration(row.avgTtlMs / 1000) : '–'}
      </span>
    ),
    sortable: true,
    align: 'right',
  },
]

export const KeyspaceTable = ({
  connectionId,
  keyspace,
  isLoading,
}: {
  connectionId: string
  keyspace: KeyspaceDb[]
  isLoading: boolean
}) => {
  const router = useRouter()
  const browse = (db: number) =>
    router.push(`/connections/${connectionId}/keys?db=${db}`)
  const total = keyspace.reduce((sum, row) => sum + row.keys, 0)

  return (
    <RACard
      title="Keyspace"
      description={
        total > 0
          ? `${formatNumber(total)} keys in ${keyspace.length} ${keyspace.length === 1 ? 'database' : 'databases'}`
          : 'Databases that hold keys'
      }
      flush
      tabsLabel="Keyspace view"
      tabs={[
        {
          id: 'chart',
          label: 'Chart',
          content: (
            <div className="px-5 pb-5">
              <BarChart
                orientation="vertical"
                height={180}
                data={keyspace.map((row) => ({
                  id: String(row.db),
                  label: `DB ${row.db}`,
                  value: row.keys,
                }))}
                label="Keys per database"
                format={formatNumber}
                onSelect={(datum) => browse(Number(datum.id))}
                emptyMessage="This server has no keys yet."
              />
              <p className="mt-3 text-xs text-muted-foreground">
                Select a bar to browse that database's keys.
              </p>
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
                  caption: 'Keys per database',
                  rows: keyspace,
                  getRowId: (row) => String(row.db),
                  columns,
                  isLoading,
                  onRowClick: (row) => browse(row.db),
                  singleRowActions: [
                    {
                      id: 'browse',
                      label: 'Browse keys',
                      icon: KeyRoundIcon,
                      onClick: (row) => browse(row.db),
                    },
                  ],
                  emptyMessage: 'This server has no keys yet.',
                }}
              />
            </div>
          ),
        },
      ]}
    />
  )
}
