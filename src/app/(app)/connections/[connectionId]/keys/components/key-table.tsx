'use client'

import {
  CopyIcon,
  RotateCwIcon,
  TimerIcon,
  TimerOffIcon,
  Trash2Icon,
} from 'lucide-react'
import { RABadge, RATable, type RATableColumn } from '@/components/common'
import { TtlBar } from '@/components/redis/ttl'
import { Button } from '@/components/ui/button'
import { useCopy } from '@/hooks/use-copy'
import { plural } from '@/lib/format'
import type { KeyRow, KeyTarget } from '../types/keys.types'
import { findKeyType, KEY_TYPES } from './key-types'

const TYPE_OPTIONS = KEY_TYPES.map(({ label, value }) => ({ label, value }))

const columns: RATableColumn<KeyRow>[] = [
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
      <RABadge tone="neutral">
        {findKeyType(row.type)?.label ?? row.type}
      </RABadge>
    ),
    sortable: true,
    width: '7rem',
  },
  {
    id: 'ttl',
    title: 'Expires in',
    tooltip: 'Log scale from 1 second to 30 days. Dashed means no expiry.',
    // Sort by expiry time; keys without one go last.
    accessor: (row) =>
      row.ttlMs < 0 ? Number.MAX_SAFE_INTEGER : row.readAt + row.ttlMs,
    cell: (row) => <TtlBar ttlMs={row.ttlMs} readAt={row.readAt} />,
    sortable: true,
    searchable: false,
    width: '9.5rem',
  },
]

type KeyTableProps = {
  rows: KeyRow[]
  pattern: string
  type: string
  onTypeChange: (type: string) => void
  /** Text in the search box; plain text matches anywhere in the key name. */
  search: string
  onSearchChange: (text: string) => void
  selectedKey: string | null
  onSelectKey: (key: string) => void
  onSetTtl: (target: KeyTarget) => void
  onRemoveTtl: (target: KeyTarget) => void
  onDelete: (target: KeyTarget) => void
  isLoading: boolean
  isRefreshing: boolean
  onRefresh: () => void
  hasMore: boolean
  isLoadingMore: boolean
  onLoadMore: () => void
}

export const KeyTable = ({
  rows,
  pattern,
  type,
  onTypeChange,
  search,
  onSearchChange,
  selectedKey,
  onSelectKey,
  onSetTtl,
  onRemoveTtl,
  onDelete,
  isLoading,
  isRefreshing,
  onRefresh,
  hasMore,
  isLoadingMore,
  onLoadMore,
}: KeyTableProps) => {
  const copy = useCopy()
  const keysOf = (selected: KeyRow[]) => selected.map((row) => row.key)

  return (
    <RATable
      tableData={{
        caption: 'Keys',
        rows,
        getRowId: (row) => row.key,
        columns,
        multiSelect: true,
        onRowClick: (row) => onSelectKey(row.key),
        activeRowId: selectedKey,
        isLoading,
        maxHeight: '36rem',
        emptyMessage:
          pattern === '*' && !type
            ? 'This database has no keys. Use “New key” to add one.'
            : `No ${findKeyType(type)?.plural.toLowerCase() ?? 'keys'} match this search in the part of the database scanned so far.`,
        singleRowActions: [
          {
            id: 'copy',
            label: 'Copy key name',
            icon: CopyIcon,
            onClick: (row) => copy(row.key, 'Key name'),
          },
          {
            id: 'ttl',
            label: 'Set expiry',
            icon: TimerIcon,
            onClick: (row) => onSetTtl({ keys: [row.key] }),
          },
          {
            id: 'delete',
            label: 'Delete key',
            icon: Trash2Icon,
            variant: 'destructive',
            onClick: (row) => onDelete({ keys: [row.key] }),
          },
        ],
        multiRowActions: [
          {
            id: 'ttl',
            label: 'Set expiry',
            icon: TimerIcon,
            onClick: (selected, clear) =>
              onSetTtl({ keys: keysOf(selected), onDone: clear }),
          },
          {
            id: 'persist',
            label: 'Remove expiry',
            icon: TimerOffIcon,
            disabled: (selected) => selected.every((row) => row.ttlMs < 0),
            onClick: (selected, clear) =>
              onRemoveTtl({ keys: keysOf(selected), onDone: clear }),
          },
          {
            id: 'delete',
            label: 'Delete',
            icon: Trash2Icon,
            variant: 'destructive',
            onClick: (selected, clear) =>
              onDelete({ keys: keysOf(selected), onDone: clear }),
          },
        ],
        tableActions: [
          {
            id: 'refresh',
            label: 'Scan again',
            icon: RotateCwIcon,
            iconOnly: true,
            pending: isRefreshing,
            onClick: onRefresh,
          },
        ],
        footer: isLoading ? null : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <span className="tabular">
              {plural(rows.length, 'key')} loaded
              {hasMore ? '' : ', whole database scanned'}
            </span>
            {hasMore ? (
              <Button
                variant="outline"
                size="sm"
                onClick={onLoadMore}
                disabled={isLoadingMore}
              >
                {isLoadingMore ? 'Scanning…' : 'Load more'}
              </Button>
            ) : null}
          </div>
        ),
      }}
      filter={{
        search: {
          placeholder: 'Search keys, or a pattern like user:*',
          label: 'Search keys',
          // Searched by Redis (SCAN … MATCH) after a short pause.
          value: search,
          onChange: onSearchChange,
        },
        selects: [
          {
            id: 'type',
            label: 'Type',
            allLabel: 'All types',
            options: TYPE_OPTIONS,
            // Filtered by Redis (SCAN … TYPE), not on the loaded rows.
            value: type,
            onChange: onTypeChange,
          },
        ],
      }}
    />
  )
}
