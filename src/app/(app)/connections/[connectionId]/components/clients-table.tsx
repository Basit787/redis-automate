'use client'

import { RotateCwIcon } from 'lucide-react'
import { useState } from 'react'
import { BarChart } from '@/components/charts/bar-chart'
import {
  RACard,
  RAErrorState,
  RAStatStrip,
  RATable,
  type RATableColumn,
} from '@/components/common'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDuration, formatNumber } from '@/lib/format'
import { useClients, useInfoHistory } from '../api/hook'
import type { ClientEntry } from '../types/api.types'

const columns: RATableColumn<ClientEntry>[] = [
  {
    id: 'addr',
    title: 'Address',
    accessor: (row) => row.addr,
    cell: (row) => <span className="font-mono text-xs">{row.addr}</span>,
    sortable: true,
  },
  {
    id: 'name',
    title: 'Name',
    accessor: (row) => row.name,
    cell: (row) =>
      row.name || <span className="text-muted-foreground">Unnamed</span>,
    sortable: true,
  },
  {
    id: 'db',
    title: 'Database',
    accessor: (row) => String(row.db),
    sortable: true,
    align: 'right',
  },
  {
    id: 'age',
    title: 'Connected for',
    accessor: (row) => row.ageSeconds,
    cell: (row) => (
      <span className="tabular">{formatDuration(row.ageSeconds)}</span>
    ),
    sortable: true,
    searchable: false,
    align: 'right',
  },
  {
    id: 'idle',
    title: 'Idle',
    accessor: (row) => row.idleSeconds,
    cell: (row) => (
      <span className="tabular">{formatDuration(row.idleSeconds)}</span>
    ),
    sortable: true,
    searchable: false,
    align: 'right',
  },
  {
    id: 'cmd',
    title: 'Last command',
    accessor: (row) => row.cmd,
    cell: (row) => <span className="font-mono text-xs">{row.cmd}</span>,
  },
]

const IDLE_SECONDS = 5 * 60
const ALL = 'all'

export const ClientsTable = ({
  connectionId,
  db,
}: {
  connectionId: string
  db: number
}) => {
  const clients = useClients(connectionId, db)
  // One INFO read for the blocked count; reuses the live history when it's cached.
  const info = useInfoHistory(connectionId, db, true)
  const [tab, setTab] = useState('chart')
  const [dbFilter, setDbFilter] = useState(ALL)

  const all = clients.data ?? []
  const dbs = [...new Set(all.map((client) => client.db))].sort((a, b) => a - b)
  const rows =
    dbFilter === ALL
      ? all
      : all.filter((client) => String(client.db) === dbFilter)
  const idle = all.filter((client) => client.idleSeconds >= IDLE_SECONDS).length
  const blocked = info.data?.at(-1)?.clients.blocked

  const showDb = (value: string) => {
    setDbFilter(value)
    setTab('table')
  }

  if (clients.isError) {
    return (
      <RACard title="Connected clients">
        <RAErrorState
          title="The client list couldn't be read"
          error={clients.error}
          onRetry={() => clients.refetch()}
          retrying={clients.isFetching}
        />
      </RACard>
    )
  }

  return (
    <RACard
      flush
      title="Connected clients"
      description="Most recently active first"
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => clients.refetch()}
          disabled={clients.isFetching}
        >
          <RotateCwIcon
            className={clients.isFetching ? 'animate-spin' : undefined}
          />
          Refresh
        </Button>
      }
      tabsLabel="Clients view"
      value={tab}
      onValueChange={setTab}
      tabs={[
        {
          id: 'chart',
          label: 'By database',
          content: (
            <div>
              <RAStatStrip
                className="border-y border-rule"
                stats={[
                  {
                    id: 'connected',
                    label: 'Connected',
                    value: clients.isPending ? '–' : formatNumber(all.length),
                  },
                  {
                    id: 'blocked',
                    label: 'Blocked',
                    value: blocked === undefined ? '–' : formatNumber(blocked),
                    hint: 'Waiting on a list or stream',
                    tone: blocked ? 'warn' : 'default',
                  },
                  {
                    id: 'idle',
                    label: 'Idle over 5 minutes',
                    value: clients.isPending ? '–' : formatNumber(idle),
                  },
                ]}
              />
              <div className="p-5">
                {clients.isPending ? (
                  <Skeleton className="h-52 rounded-xl" />
                ) : (
                  <BarChart
                    orientation="vertical"
                    height={180}
                    data={dbs.map((value) => ({
                      id: String(value),
                      label: `DB ${value}`,
                      value: all.filter((client) => client.db === value).length,
                    }))}
                    label="Clients per database"
                    format={formatNumber}
                    onSelect={(datum) => showDb(datum.id)}
                    emptyMessage="No clients are connected."
                  />
                )}
                <p className="mt-3 text-xs text-muted-foreground">
                  Select a bar to list the clients using that database.
                </p>
              </div>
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
                  caption: 'Connected clients',
                  rows,
                  getRowId: (row) => row.id,
                  columns,
                  isLoading: clients.isPending,
                  maxHeight: '28rem',
                  emptyMessage: 'No clients are connected.',
                }}
                filter={{
                  search: { placeholder: 'Search address, name or command' },
                  selects: [
                    {
                      id: 'db',
                      label: 'Database',
                      allLabel: 'All databases',
                      value: dbFilter,
                      onChange: (value) => setDbFilter(value || ALL),
                      options: dbs.map((value) => ({
                        label: `Database ${value}`,
                        value: String(value),
                      })),
                    },
                  ],
                }}
              />
            </div>
          ),
        },
      ]}
    />
  )
}
