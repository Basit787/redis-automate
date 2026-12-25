'use client'

import { BarChart3Icon, PlusIcon, TableIcon } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { BarChart } from '@/components/charts/bar-chart'
import {
  RABadge,
  RACard,
  RAConfirmDialog,
  RAErrorState,
  type RAStat,
  RAStatStrip,
} from '@/components/common'
import { remainingMs } from '@/components/redis/ttl'
import { Button } from '@/components/ui/button'
import { useNow } from '@/hooks/use-now'
import { formatNumber, formatPercent, plural } from '@/lib/format'
import { useServerStatus, useWorkspace } from '../../api/hook'
import {
  useCreateKey,
  useDeleteKeys,
  useKeyScan,
  useUpdateTtl,
} from '../api/hook'
import type { KeyRow, KeyTarget } from '../types/keys.types'
import { CreateKeyDialog } from './create-key-dialog'
import { KeyDetail } from './key-detail'
import { KeyTable } from './key-table'
import { findKeyType, KEY_TYPES } from './key-types'
import { TtlDialog } from './ttl-dialog'

const HOUR_MS = 3_600_000
const SEARCH_DELAY_MS = 400

const describeKeys = (keys: string[]) =>
  keys.length === 1 ? `“${keys[0]}”` : `${formatNumber(keys.length)} keys`

/** Plain text searches anywhere in the name; text with *, ? or [ is used as a SCAN pattern as typed. */
const toPattern = (text: string) => {
  const trimmed = text.trim()
  if (!trimmed) return '*'
  return /[*?[]/.test(trimmed) ? trimmed : `*${trimmed}*`
}

/**
 * Pattern, type and the "New key" dialog live in the URL
 * (`?pattern=user:*&type=hash&new=1`), so the top-bar search, the sidebar's
 * type links and the "New key" button can all link straight into this page.
 */
const useKeysUrl = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const update = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams)
    for (const [name, value] of Object.entries(changes)) {
      if (value === null) params.delete(name)
      else params.set(name, value)
    }
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  return {
    pattern: searchParams.get('pattern') || '*',
    type: findKeyType(searchParams.get('type'))?.value ?? '',
    creating: searchParams.get('new') === '1',
    setPattern: (pattern: string) =>
      update({ pattern: pattern === '*' ? null : pattern }),
    setType: (type: string) => update({ type: type || null }),
    setCreating: (open: boolean) => update({ new: open ? '1' : null }),
  }
}

/** Search, list and detail for one connection + database. Remounts when either changes. */
const KeysWorkspace = ({
  connectionId,
  db,
}: {
  connectionId: string
  db: number
}) => {
  const url = useKeysUrl()
  const { pattern, type } = url
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [ttlTarget, setTtlTarget] = useState<KeyTarget | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<KeyTarget | null>(null)

  // What's typed in the search box. It follows the URL when the pattern
  // changes from outside (the top-bar search) and commits after a pause.
  const [draft, setDraft] = useState(pattern === '*' ? '' : pattern)
  const [syncedPattern, setSyncedPattern] = useState(pattern)
  if (syncedPattern !== pattern) {
    setSyncedPattern(pattern)
    setDraft(pattern === '*' ? '' : pattern)
  }
  const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  )
  useEffect(() => () => clearTimeout(searchTimer.current), [])
  const onSearchChange = (text: string) => {
    setDraft(text)
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => {
      const next = toPattern(text)
      if (next === pattern) return
      url.setPattern(next)
      setSelectedKey(null)
    }, SEARCH_DELAY_MS)
  }

  const scan = useKeyScan(connectionId, db, pattern, type)
  const status = useServerStatus(connectionId, db)
  const updateTtl = useUpdateTtl(connectionId, db)
  const deleteKeys = useDeleteKeys(connectionId, db)
  const createKey = useCreateKey(connectionId, db)
  const now = useNow()
  const typeInfo = findKeyType(type)

  // SCAN may return a key twice across pages; keep the first.
  const rows: KeyRow[] = []
  const seen = new Set<string>()
  for (const page of scan.data?.pages ?? []) {
    for (const key of page.keys) {
      if (seen.has(key.key)) continue
      seen.add(key.key)
      rows.push({ ...key, readAt: page.readAt })
    }
  }

  const keyspace = status.data?.keyspace.find((entry) => entry.db === db)
  const totalKeys = keyspace?.keys ?? 0
  const withExpiry = keyspace?.expires ?? 0
  const expiringSoon = rows.filter((row) => {
    const left = remainingMs(row.ttlMs, row.readAt, now)
    return left > 0 && left <= HOUR_MS
  }).length
  const hasMore = Boolean(scan.hasNextPage)

  const stats: RAStat[] = [
    {
      id: 'keys',
      label: `Keys in database ${db}`,
      value: status.data ? formatNumber(totalKeys) : '–',
      hint: totalKeys === 0 ? 'This database is empty' : 'All types',
    },
    {
      id: 'expiry',
      label: 'With an expiry',
      value: status.data ? formatNumber(withExpiry) : '–',
      hint:
        totalKeys > 0
          ? `${formatPercent(withExpiry / totalKeys)} of keys`
          : undefined,
    },
    {
      id: 'soon',
      label: 'Expiring within an hour',
      value: formatNumber(expiringSoon),
      tone: expiringSoon > 0 ? 'warn' : 'default',
      hint: 'Among the keys loaded below',
    },
    {
      id: 'loaded',
      label: typeInfo ? `${typeInfo.plural} loaded` : 'Keys loaded',
      value: formatNumber(rows.length),
      hint: scan.isPending
        ? 'Scanning…'
        : hasMore
          ? 'More left to scan'
          : 'Whole database scanned',
    },
  ]

  const typeCounts = KEY_TYPES.map((option) => ({
    id: option.value,
    label: option.label,
    value: rows.filter((row) => row.type === option.value).length,
  })).filter((datum) => datum.value > 0)

  const removeTtl = (target: KeyTarget) =>
    updateTtl.mutate(
      { keys: target.keys, ttlSeconds: null },
      { onSuccess: () => target.onDone?.() },
    )

  return (
    <div className="space-y-6">
      <RACard flush>
        <RAStatStrip stats={stats} />
      </RACard>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <RACard
          flush
          title={typeInfo ? typeInfo.plural : 'All keys'}
          description={
            pattern === '*' ? (
              'Select a key to see and change its value.'
            ) : (
              <>
                Matching{' '}
                <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                  {pattern}
                </code>
              </>
            )
          }
          actions={
            <Button
              variant="brand"
              size="sm"
              onClick={() => url.setCreating(true)}
            >
              <PlusIcon /> New key
            </Button>
          }
          tabsLabel="Keys view"
          tabs={[
            {
              id: 'table',
              label: 'Keys',
              icon: TableIcon,
              badge: (
                <RABadge tone="neutral" className="h-4 px-1.5 text-[10px]">
                  {formatNumber(rows.length)}
                </RABadge>
              ),
              content: scan.isError ? (
                <div className="px-5 pb-5">
                  <RAErrorState
                    title="Keys couldn't be scanned"
                    error={scan.error}
                    onRetry={() => scan.refetch()}
                    retrying={scan.isFetching}
                  />
                </div>
              ) : (
                <KeyTable
                  rows={rows}
                  pattern={pattern}
                  type={type}
                  onTypeChange={url.setType}
                  search={draft}
                  onSearchChange={onSearchChange}
                  selectedKey={selectedKey}
                  onSelectKey={setSelectedKey}
                  onSetTtl={setTtlTarget}
                  onRemoveTtl={removeTtl}
                  onDelete={setDeleteTarget}
                  isLoading={scan.isPending}
                  isRefreshing={scan.isRefetching}
                  onRefresh={() => scan.refetch()}
                  hasMore={hasMore}
                  isLoadingMore={scan.isFetchingNextPage}
                  onLoadMore={() => scan.fetchNextPage()}
                />
              ),
            },
            {
              id: 'types',
              label: 'By type',
              icon: BarChart3Icon,
              content: (
                <div className="space-y-4 px-5 pt-2 pb-5">
                  <BarChart
                    data={typeCounts}
                    label="Loaded keys by type"
                    format={formatNumber}
                    orientation="vertical"
                    height={220}
                    selectedId={type || null}
                    onSelect={(datum) =>
                      url.setType(datum.id === type ? '' : datum.id)
                    }
                    emptyMessage={
                      scan.isPending
                        ? 'Scanning…'
                        : 'No keys loaded yet, so there is nothing to count.'
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    Counted from the {plural(rows.length, 'key')} loaded so far
                    {hasMore
                      ? '; load more from the Keys tab to count the rest'
                      : ''}
                    . Select a bar to show only that type.
                  </p>
                </div>
              ),
            },
          ]}
        />

        <div className="xl:sticky xl:top-24">
          <KeyDetail
            connectionId={connectionId}
            db={db}
            keyName={selectedKey}
            onSetTtl={(key) => setTtlTarget({ keys: [key] })}
            onRemoveTtl={(key) => removeTtl({ keys: [key] })}
            onDelete={(key) => setDeleteTarget({ keys: [key] })}
            onRenamed={setSelectedKey}
            onKeyGone={() => setSelectedKey(null)}
          />
        </div>
      </div>

      {url.creating ? (
        <CreateKeyDialog
          initialType={type || null}
          pending={createKey.isPending}
          onClose={() => url.setCreating(false)}
          onSubmit={(payload) =>
            createKey.mutateAsync(payload).then((result) => {
              url.setCreating(false)
              setSelectedKey(result.key)
            })
          }
        />
      ) : null}

      {ttlTarget ? (
        <TtlDialog
          keys={ttlTarget.keys}
          pending={updateTtl.isPending}
          onClose={() => setTtlTarget(null)}
          onSubmit={(ttlSeconds) =>
            updateTtl.mutate(
              { keys: ttlTarget.keys, ttlSeconds },
              {
                onSuccess: () => {
                  ttlTarget.onDone?.()
                  setTtlTarget(null)
                },
              },
            )
          }
        />
      ) : null}

      <RAConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget ? describeKeys(deleteTarget.keys) : ''}?`}
        description="The data is removed from Redis straight away. This can't be undone."
        confirmLabel="Delete"
        pendingLabel="Deleting…"
        destructive
        pending={deleteKeys.isPending}
        onConfirm={() => {
          if (!deleteTarget) return
          deleteKeys.mutate(deleteTarget.keys, {
            onSuccess: () => {
              if (selectedKey && deleteTarget.keys.includes(selectedKey))
                setSelectedKey(null)
              deleteTarget.onDone?.()
              setDeleteTarget(null)
            },
          })
        }}
      />
    </div>
  )
}

export const KeysView = () => {
  const { connectionId, db } = useWorkspace()
  return (
    <KeysWorkspace
      key={`${connectionId}:${db}`}
      connectionId={connectionId}
      db={db}
    />
  )
}
