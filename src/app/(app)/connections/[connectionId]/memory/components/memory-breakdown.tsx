'use client'

import {
  BoxesIcon,
  RotateCwIcon,
  Table2Icon,
  TagIcon,
  TimerIcon,
  Trash2Icon,
} from 'lucide-react'
import { useState } from 'react'
import { BarChart } from '@/components/charts/bar-chart'
import {
  RABadge,
  RACard,
  RAConfirmDialog,
  RAErrorState,
  RATable,
  type RATableColumn,
} from '@/components/common'
import { TtlBar } from '@/components/redis/ttl'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatBytes, formatPercent, plural } from '@/lib/format'
import { useDeleteKeys, useUpdateTtl } from '../../keys/api/hook'
import { TtlDialog } from '../../keys/components/ttl-dialog'
import { useMemoryKeys } from '../api/hook'
import type { MemoryGroup, MemoryKey } from '../types/api.types'

type MemoryRow = MemoryKey & { readAt: number; share: number }

const columns: RATableColumn<MemoryRow>[] = [
  {
    id: 'key',
    title: 'Key',
    accessor: (row) => row.key,
    cell: (row) => (
      <span
        className="block max-w-[28rem] truncate font-mono text-xs"
        title={row.key}
      >
        {row.key}
      </span>
    ),
    sortable: true,
  },
  {
    id: 'type',
    title: 'Type',
    accessor: (row) => row.type,
    cell: (row) => (
      <RABadge tone="neutral" className="font-mono">
        {row.type}
      </RABadge>
    ),
    sortable: true,
    width: '7rem',
  },
  {
    id: 'bytes',
    title: 'Size',
    tooltip: 'MEMORY USAGE, sampled for large collections.',
    accessor: (row) => row.bytes,
    cell: (row) => (
      <span className="tabular text-xs font-medium">
        {formatBytes(row.bytes)}
      </span>
    ),
    sortable: true,
    searchable: false,
    align: 'right',
    width: '6.5rem',
  },
  {
    id: 'share',
    title: 'Of sample',
    accessor: (row) => row.share,
    cell: (row) => (
      <span className="tabular text-xs text-muted-foreground">
        {formatPercent(row.share)}
      </span>
    ),
    sortable: true,
    searchable: false,
    align: 'right',
    width: '6rem',
  },
  {
    id: 'ttl',
    title: 'Expires in',
    accessor: (row) =>
      row.ttlMs < 0 ? Number.MAX_SAFE_INTEGER : row.readAt + row.ttlMs,
    cell: (row) => <TtlBar ttlMs={row.ttlMs} readAt={row.readAt} />,
    sortable: true,
    searchable: false,
    width: '9.5rem',
  },
]

const toBars = (groups: MemoryGroup[], total: number) =>
  groups.map((group) => ({
    id: group.name,
    label: group.name,
    value: group.bytes,
    hint: `${formatPercent(group.bytes / Math.max(1, total))}, ${plural(group.keys, 'key')}`,
  }))

type MemoryBreakdownProps = { connectionId: string; db: number }

/** The biggest keys and memory by type and prefix, from a sample of the database. */
export const MemoryBreakdown = ({ connectionId, db }: MemoryBreakdownProps) => {
  const sample = useMemoryKeys(connectionId, db)
  const updateTtl = useUpdateTtl(connectionId, db)
  const deleteKeys = useDeleteKeys(connectionId, db)
  const [ttlKeys, setTtlKeys] = useState<string[] | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<string[] | null>(null)

  const data = sample.data
  const rows: MemoryRow[] = (data?.keys ?? []).map((key) => ({
    ...key,
    readAt: data?.readAt ?? 0,
    share: key.bytes / Math.max(1, data?.sampledBytes ?? 1),
  }))

  const title = 'Where memory goes'
  const description = data
    ? `Measured ${plural(data.sampled, 'key')} in database ${db} (${formatBytes(data.sampledBytes)})${data.complete ? ', the whole database.' : '. The database has more keys; totals cover the sample only.'}`
    : `A sample of up to 5,000 keys in database ${db}.`

  const measureAgain = (
    <Button
      variant="outline"
      size="sm"
      onClick={() => sample.refetch()}
      disabled={sample.isFetching}
    >
      <RotateCwIcon className={sample.isFetching ? 'animate-spin' : ''} />
      {sample.isFetching ? 'Measuring…' : 'Measure again'}
    </Button>
  )

  const table = (
    <RATable
      tableData={{
        caption: 'Biggest keys',
        rows,
        getRowId: (row) => row.key,
        columns,
        initialSort: { id: 'bytes', desc: true },
        maxHeight: '28rem',
        multiSelect: true,
        emptyMessage: 'No keys in the sample.',
        singleRowActions: [
          {
            id: 'ttl',
            label: 'Set expiry',
            icon: TimerIcon,
            onClick: (row) => setTtlKeys([row.key]),
          },
          {
            id: 'delete',
            label: 'Delete key',
            icon: Trash2Icon,
            variant: 'destructive',
            onClick: (row) => setDeleteTarget([row.key]),
          },
        ],
        multiRowActions: [
          {
            id: 'ttl',
            label: 'Set expiry',
            icon: TimerIcon,
            onClick: (selected) => setTtlKeys(selected.map((row) => row.key)),
          },
          {
            id: 'delete',
            label: 'Delete',
            icon: Trash2Icon,
            variant: 'destructive',
            onClick: (selected) =>
              setDeleteTarget(selected.map((row) => row.key)),
          },
        ],
      }}
      filter={{ search: { placeholder: 'Filter keys' } }}
    />
  )

  return (
    <>
      {sample.isPending || sample.isError || !data || data.sampled === 0 ? (
        <RACard title={title} description={description} actions={measureAgain}>
          {sample.isPending ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-56" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : sample.isError ? (
            <RAErrorState
              title="Couldn't measure key sizes"
              error={sample.error}
              onRetry={() => sample.refetch()}
              retrying={sample.isFetching}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Database {db} has no keys.
            </p>
          )}
        </RACard>
      ) : (
        <RACard
          title={title}
          description={description}
          actions={measureAgain}
          flush
          tabsLabel="Memory breakdown view"
          tabs={[
            {
              id: 'prefix',
              label: 'By prefix',
              icon: TagIcon,
              content: (
                <div className="px-5 pb-5">
                  <BarChart
                    label="Memory by key prefix"
                    format={formatBytes}
                    data={toBars(data.byPrefix, data.sampledBytes)}
                  />
                </div>
              ),
            },
            {
              id: 'type',
              label: 'By type',
              icon: BoxesIcon,
              content: (
                <div className="px-5 pb-5">
                  <BarChart
                    label="Memory by key type"
                    format={formatBytes}
                    data={toBars(data.byType, data.sampledBytes)}
                  />
                </div>
              ),
            },
            {
              id: 'keys',
              label: 'Biggest keys',
              icon: Table2Icon,
              content: table,
            },
          ]}
        />
      )}

      {ttlKeys ? (
        <TtlDialog
          keys={ttlKeys}
          pending={updateTtl.isPending}
          onClose={() => setTtlKeys(null)}
          onSubmit={(ttlSeconds) =>
            updateTtl.mutate(
              { keys: ttlKeys, ttlSeconds },
              { onSuccess: () => setTtlKeys(null) },
            )
          }
        />
      ) : null}

      <RAConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={
          deleteTarget?.length === 1
            ? 'Delete this key?'
            : `Delete ${plural(deleteTarget?.length ?? 0, 'key')}?`
        }
        description={
          deleteTarget?.length === 1 ? (
            <span className="break-all font-mono text-xs">
              {deleteTarget[0]}
            </span>
          ) : (
            'They are removed from Redis right away. This cannot be undone.'
          )
        }
        confirmLabel="Delete"
        pendingLabel="Deleting…"
        destructive
        pending={deleteKeys.isPending}
        onConfirm={() =>
          deleteTarget &&
          deleteKeys.mutate(deleteTarget, {
            onSuccess: () => setDeleteTarget(null),
          })
        }
      />
    </>
  )
}
