'use client'

import { ArrowLeftIcon } from 'lucide-react'
import Link from 'next/link'
import { useParams, usePathname, useSearchParams } from 'next/navigation'
import type { ReactNode } from 'react'
import { RAErrorState } from '@/components/common'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useSelectDb, useSelectedDb } from '@/hooks/use-selected-db'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useConnection, useServerStatus } from '../api/hook'
import ConnectionLoading from '../loading'
import { findNavItem } from './connection-nav-items'
import { MemoryAlert } from './memory-alert'

const STANDARD_DATABASES = 16

export const ConnectionShellSkeleton = () => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
    <div className="space-y-2">
      <Skeleton className="h-4 w-56" />
      <Skeleton className="h-8 w-48" />
    </div>
    <Skeleton className="h-10 w-56 rounded-full" />
  </div>
)

const StatusPill = ({
  connectionId,
  db,
}: {
  connectionId: string
  db: number
}) => {
  const status = useServerStatus(connectionId, db)
  const state = status.isError ? 'down' : status.isSuccess ? 'up' : 'pending'

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden
        className={cn(
          'size-2 rounded-full',
          state === 'up' && 'bg-success shadow-[0_0_0_3px_var(--success-soft)]',
          state === 'down' && 'bg-critical',
          state === 'pending' && 'animate-pulse bg-muted-foreground/40',
        )}
      />
      {state === 'up'
        ? 'Connected'
        : state === 'down'
          ? "Can't reach Redis"
          : 'Connecting…'}
    </span>
  )
}

const DatabasePicker = ({
  connectionId,
  db,
}: {
  connectionId: string
  db: number
}) => {
  const status = useServerStatus(connectionId, db)
  const selectDb = useSelectDb()
  const counts = new Map(
    status.data?.keyspace.map((entry) => [entry.db, entry.keys]),
  )
  const isCluster = status.data?.mode === 'cluster'
  const highest = Math.max(STANDARD_DATABASES - 1, db, ...counts.keys())

  const items = Array.from(
    { length: isCluster ? 1 : highest + 1 },
    (_, index) => ({
      value: String(index),
      label: `Database ${index}${counts.has(index) ? ` (${formatNumber(counts.get(index) ?? 0)} keys)` : ''}`,
    }),
  )

  return (
    <Select
      items={items}
      value={String(db)}
      onValueChange={(value) => value !== null && selectDb(Number(value))}
      disabled={isCluster}
    >
      <SelectTrigger
        aria-label="Database"
        className="h-10 min-w-56 rounded-full bg-card px-4"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/**
 * Every connection page renders its view inside this gate, so views read the
 * connection's default db only once it has loaded. It sits in the page, not
 * the layout, so Next always renders the page segment (instant navigation).
 */
export const ConnectionGate = ({ children }: { children: ReactNode }) => {
  const { connectionId } = useParams<{ connectionId: string }>()
  const connection = useConnection(connectionId)

  if (connection.isPending) return <ConnectionLoading />

  if (connection.isError) {
    return (
      <div className="space-y-6">
        <Link
          href="/connections"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" /> All connections
        </Link>
        <RAErrorState
          title="This connection couldn't be opened"
          error={connection.error}
          onRetry={() => connection.refetch()}
          retrying={connection.isFetching}
        />
      </div>
    )
  }

  return children
}

/**
 * Page header for every connection view (connection, status, title, database
 * picker) and the memory warning. Navigation lives in the app sidebar.
 */
export const ConnectionShell = () => {
  const { connectionId } = useParams<{ connectionId: string }>()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const connection = useConnection(connectionId)
  const db = useSelectedDb(connection.data?.defaultDb ?? 0)

  if (connection.isPending) return <ConnectionShellSkeleton />
  // ConnectionGate shows the error in the page.
  if (connection.isError) return null

  const subPath = pathname.slice(`/connections/${connectionId}`.length)
  const page = findNavItem(subPath, searchParams.get('type'))
  const { name, host, port } = connection.data

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{name}</span>
            <span className="font-mono text-xs">
              {host}:{port}
            </span>
            <StatusPill connectionId={connectionId} db={db} />
          </p>
          <h1 className="mt-1 truncate text-3xl font-semibold tracking-tight">
            {page?.label ?? 'Overview'}
          </h1>
        </div>
        <DatabasePicker connectionId={connectionId} db={db} />
      </div>
      <MemoryAlert connectionId={connectionId} db={db} />
    </>
  )
}
