'use client'

import { DatabaseIcon, LockIcon, PlusIcon } from 'lucide-react'
import Link from 'next/link'
import { RABadge, RAEmptyState, RAErrorState } from '@/components/common'
import { BlurFade } from '@/components/ui/blur-fade'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatRelative } from '@/lib/format'
import { useConnections } from '../api/hook'
import type { ConnectionSummary } from '../types/api.types'
import { DeleteConnectionButton } from './delete-connection-button'

const ConnectionCard = ({ connection }: { connection: ConnectionSummary }) => (
  <div className="group relative flex h-full flex-col gap-5 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-foreground/20">
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground"
        >
          <DatabaseIcon className="size-5" />
        </span>
        <div className="min-w-0">
          {/* The link stretches over the whole card; the delete button sits above it. */}
          <Link
            href={`/connections/${connection.id}`}
            className="block truncate font-semibold outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
          >
            {connection.name}
          </Link>
          <p className="truncate font-mono text-xs text-muted-foreground">
            {connection.host}:{connection.port}
          </p>
        </div>
      </div>
      <div className="relative z-10 -mt-1 -mr-1">
        <DeleteConnectionButton connection={connection} />
      </div>
    </div>

    <div className="mt-auto flex flex-wrap items-center gap-1.5">
      {connection.tls ? (
        <RABadge tone="success" icon={LockIcon}>
          TLS
        </RABadge>
      ) : (
        <RABadge tone="neutral">Plain TCP</RABadge>
      )}
      <RABadge tone="outline">Database {connection.defaultDb}</RABadge>
      {connection.username ? (
        <RABadge tone="outline">User {connection.username}</RABadge>
      ) : null}
      <span className="ml-auto text-xs text-muted-foreground">
        {connection.lastConnectedAt
          ? `Opened ${formatRelative(connection.lastConnectedAt)}`
          : 'Never opened'}
      </span>
    </div>
  </div>
)

export const ConnectionList = ({
  query = '',
  onAdd,
}: {
  /** Filters by name or host. */
  query?: string
  onAdd: () => void
}) => {
  const connections = useConnections()
  const needle = query.trim().toLowerCase()
  const visible = (connections.data ?? []).filter(
    (connection) =>
      !needle ||
      connection.name.toLowerCase().includes(needle) ||
      `${connection.host}:${connection.port}`.toLowerCase().includes(needle),
  )

  if (connections.isPending) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-36 rounded-2xl" />
        ))}
      </div>
    )
  }

  if (connections.isError) {
    return (
      <RAErrorState
        title="Your saved connections didn't load"
        error={connections.error}
        onRetry={() => connections.refetch()}
        retrying={connections.isFetching}
      />
    )
  }

  if (connections.data.length === 0) {
    return (
      <RAEmptyState
        title="No saved connections yet"
        description="Add a server by its Redis URL. It's tested before it's saved, so you'll know straight away if the host, port or password is wrong."
        action={
          <Button variant="brand" onClick={onAdd}>
            <PlusIcon aria-hidden /> Add a server
          </Button>
        }
      />
    )
  }

  if (visible.length === 0) {
    return (
      <RAEmptyState
        title={`No connection matches “${query}”`}
        description="Search looks at connection names and hosts."
      />
    )
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {visible.map((connection, index) => (
        <li key={connection.id}>
          <BlurFade delay={Math.min(index, 8) * 0.04} className="h-full">
            <ConnectionCard connection={connection} />
          </BlurFade>
        </li>
      ))}
    </ul>
  )
}
