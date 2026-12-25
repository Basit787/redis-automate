'use client'

import {
  BarChart3Icon,
  RotateCwIcon,
  Table2Icon,
  TimerIcon,
  TimerOffIcon,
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
import { formatClock, formatNumber, plural } from '@/lib/format'
import { useDeleteKeys, useUpdateTtl } from '../../keys/api/hook'
import { TtlDialog } from '../../keys/components/ttl-dialog'
import { useExpiringKeys } from '../api/hook'
import type { ExpiringRow } from '../types/expiry.types'

const BUCKETS = [
  { id: 'minute', label: 'Under 1 min', maxMs: 60_000 },
  { id: 'ten', label: '1–10 min', maxMs: 600_000 },
  { id: 'hour', label: '10 min–1 h', maxMs: 3_600_000 },
  { id: 'day', label: '1 h–1 day', maxMs: 86_400_000 },
  { id: 'later', label: 'Over 1 day', maxMs: Number.POSITIVE_INFINITY },
]

const columns: RATableColumn<ExpiringRow>[] = [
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
    id: 'ttl',
    title: 'Expires in',
    tooltip: 'Counts down live. Log scale from 1 second to 30 days.',
    accessor: (row) => row.readAt + row.ttlMs,
    cell: (row) => <TtlBar ttlMs={row.ttlMs} readAt={row.readAt} />,
    sortable: true,
    searchable: false,
    width: '9.5rem',
  },
  {
    id: 'at',
    title: 'Expires at',
    accessor: (row) => row.readAt + row.ttlMs,
    cell: (row) => (
      <span className="tabular text-xs text-muted-foreground">
        {formatClock(row.readAt + row.ttlMs)}
      </span>
    ),
    searchable: false,
    width: '7rem',
  },
]

type ExpiringSoonCardProps = { connectionId: string; db: number }

/** The keys closest to expiring, as a live table or grouped by time left. */
export const ExpiringSoonCard = ({
  connectionId,
  db,
}: ExpiringSoonCardProps) => {
  const expiring = useExpiringKeys(connectionId, db)
  const updateTtl = useUpdateTtl(connectionId, db)
  const deleteKeys = useDeleteKeys(connectionId, db)
  const [ttlKeys, setTtlKeys] = useState<string[] | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<string[] | null>(null)

  const data = expiring.data
  const rows: ExpiringRow[] = (data?.keys ?? []).map((key) => ({
    ...key,
    readAt: data?.readAt ?? 0,
  }))
  const persist = (keys: string[]) =>
    updateTtl.mutate({ keys, ttlSeconds: null })

  const buckets = BUCKETS.map((bucket, index) => {
    const floor = index === 0 ? 0 : BUCKETS[index - 1].maxMs
    return {
      id: bucket.id,
      label: bucket.label,
      value: rows.filter(
        (row) => row.ttlMs >= floor && row.ttlMs < bucket.maxMs,
      ).length,
    }
  })

  const scanNote = data
    ? `Looked at ${plural(data.scanned, 'key')}${data.complete ? ', the whole database.' : `. The database is larger, so these are the soonest among the ${formatNumber(data.scanned)} scanned.`}`
    : null

  const table = (
    <RATable
      tableData={{
        caption: 'Keys expiring soon',
        rows,
        getRowId: (row) => row.key,
        columns,
        isLoading: expiring.isPending,
        initialSort: { id: 'ttl' },
        multiSelect: true,
        maxHeight: '32rem',
        emptyMessage: data?.complete
          ? 'No key in this database has a TTL.'
          : 'No key with a TTL in the part of the database scanned.',
        footer: scanNote ? (
          <p className="text-sm text-muted-foreground">{scanNote}</p>
        ) : null,
        singleRowActions: [
          {
            id: 'ttl',
            label: 'Change expiry',
            icon: TimerIcon,
            onClick: (row) => setTtlKeys([row.key]),
          },
          {
            id: 'persist',
            label: 'Remove expiry',
            icon: TimerOffIcon,
            onClick: (row) => persist([row.key]),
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
            label: 'Change expiry',
            icon: TimerIcon,
            onClick: (selected) => setTtlKeys(selected.map((row) => row.key)),
          },
          {
            id: 'persist',
            label: 'Remove expiry',
            icon: TimerOffIcon,
            onClick: (selected, clear) => {
              persist(selected.map((row) => row.key))
              clear()
            },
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

  const chart = (
    <div className="space-y-3 px-5 pb-5">
      <BarChart
        label="Keys expiring soon, by time left"
        orientation="vertical"
        height={220}
        format={(value) => plural(value, 'key')}
        data={buckets}
        emptyMessage="No key with a TTL found."
      />
      <p className="text-sm text-muted-foreground">
        Grouped by time left when they were read, across the{' '}
        {plural(rows.length, 'key')} listed. {scanNote}
      </p>
    </div>
  )

  const refresh = (
    <Button
      variant="outline"
      size="icon-sm"
      aria-label="Refresh"
      onClick={() => expiring.refetch()}
      disabled={expiring.isFetching}
    >
      <RotateCwIcon className={expiring.isFetching ? 'animate-spin' : ''} />
    </Button>
  )

  return (
    <>
      {expiring.isError ? (
        <RACard title="Expiring soon">
          <RAErrorState
            title="Couldn't find expiring keys"
            error={expiring.error}
            onRetry={() => expiring.refetch()}
            retrying={expiring.isFetching}
          />
        </RACard>
      ) : (
        <RACard
          title="Expiring soon"
          description={`The 100 keys in database ${db} closest to expiring. Refreshed every 15 seconds.`}
          flush
          actions={refresh}
          tabsLabel="Expiring soon view"
          tabs={[
            { id: 'table', label: 'Table', icon: Table2Icon, content: table },
            {
              id: 'chart',
              label: 'Chart',
              icon: BarChart3Icon,
              content: chart,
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
