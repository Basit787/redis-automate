'use client'

import { ChevronDownIcon, LockIcon } from 'lucide-react'
import Link from 'next/link'
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from 'next/navigation'
import { useState } from 'react'
import { RABadge } from '@/components/common'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useSelectedDb } from '@/hooks/use-selected-db'
import { formatCompact } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useConnections } from '../../api/hook'
import { useConnection, useServerStatus } from '../api/hook'
import { CONNECTION_NAV, type ConnectionNavItem } from './connection-nav-items'
import { MemoryMeter, memoryUsage } from './memory-meter'

/** Switches to another saved connection, staying on the same view. */
const ConnectionSwitcher = ({ connectionId }: { connectionId: string }) => {
  const connections = useConnections()
  const pathname = usePathname()
  const router = useRouter()
  const current = useConnection(connectionId)
  const subPath = pathname.split('/').slice(3).join('/')

  const items = (connections.data ?? []).map((connection) => ({
    value: connection.id,
    label: connection.name,
    host: `${connection.host}:${connection.port}`,
  }))
  if (!items.some((item) => item.value === connectionId) && current.data) {
    items.push({
      value: connectionId,
      label: current.data.name,
      host: `${current.data.host}:${current.data.port}`,
    })
  }

  if (items.length === 0) return <Skeleton className="h-11 w-full rounded-xl" />

  return (
    <Select
      items={items}
      value={connectionId}
      onValueChange={(value) =>
        value &&
        value !== connectionId &&
        router.push(`/connections/${value}${subPath ? `/${subPath}` : ''}`)
      }
    >
      <SelectTrigger
        aria-label="Connection"
        className="h-auto w-full rounded-xl px-3 py-2 text-left"
      >
        <SelectValue>
          {(value: string) => {
            const item = items.find((entry) => entry.value === value)
            return (
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-semibold">{item?.label}</span>
                <span className="truncate font-mono text-[11px] text-muted-foreground">
                  {item?.host}
                </span>
              </span>
            )
          }}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{item.label}</span>
              <span className="truncate font-mono text-[11px] text-muted-foreground">
                {item.host}
              </span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Tree navigation: groups with a guide line, the current page in crimson. */
export const ConnectionNav = () => {
  const { connectionId } = useParams<{ connectionId: string }>()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const connection = useConnection(connectionId)
  const db = useSelectedDb(connection.data?.defaultDb ?? 0)
  const status = useServerStatus(connectionId, db)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  const base = `/connections/${connectionId}`
  const activeType = searchParams.get('type')
  const dbParam = searchParams.get('db')

  const hrefOf = (item: ConnectionNavItem) => {
    const params = new URLSearchParams()
    if (item.type) params.set('type', item.type)
    if (dbParam !== null) params.set('db', dbParam)
    const query = params.toString()
    return `${base}${item.path}${query ? `?${query}` : ''}`
  }

  const isActive = (item: ConnectionNavItem) => {
    if (pathname !== `${base}${item.path}`) return false
    if (item.path !== '/keys') return true
    return item.type ? activeType === item.type : !activeType
  }

  const keysInDb = status.data?.keyspace.find((entry) => entry.db === db)?.keys
  const memoryLevel = status.data ? memoryUsage(status.data.memory) : null

  const badgeFor = (item: ConnectionNavItem) => {
    if (item.path === '/keys' && !item.type && keysInDb !== undefined) {
      return <RABadge tone="neutral">{formatCompact(keysInDb)}</RABadge>
    }
    if (
      item.path === '/memory' &&
      memoryLevel &&
      memoryLevel.level !== 'ok' &&
      memoryLevel.ratio !== null
    ) {
      return (
        <RABadge tone={memoryLevel.level === 'critical' ? 'critical' : 'warn'}>
          {Math.round(memoryLevel.ratio * 100)}%
        </RABadge>
      )
    }
    return null
  }

  return (
    <div className="space-y-4">
      <ConnectionSwitcher connectionId={connectionId} />
      {connection.data?.tls ? (
        <p className="-mt-2 flex items-center gap-1 px-1 text-xs text-muted-foreground">
          <LockIcon aria-hidden className="size-3" /> Encrypted with TLS
        </p>
      ) : null}

      <nav aria-label="Connection" className="space-y-1">
        {CONNECTION_NAV.map((group) => {
          const Icon = group.icon
          const open = !collapsed[group.label]
          const listId = `nav-${group.label.toLowerCase()}`
          return (
            <div key={group.label}>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={listId}
                onClick={() =>
                  setCollapsed((state) => ({
                    ...state,
                    [group.label]: open,
                  }))
                }
                className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Icon aria-hidden className="size-4 text-muted-foreground" />
                {group.label}
                <ChevronDownIcon
                  aria-hidden
                  className={cn(
                    'ml-auto size-4 text-muted-foreground transition-transform',
                    !open && '-rotate-90',
                  )}
                />
              </button>
              {open ? (
                <ul
                  id={listId}
                  className="relative mt-0.5 mb-2 ml-[17px] space-y-0.5 border-l border-border pl-3"
                >
                  {group.items.map((item) => {
                    const active = isActive(item)
                    return (
                      <li key={`${item.path}:${item.type ?? ''}`}>
                        <Link
                          href={hrefOf(item)}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            'relative flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
                            active &&
                              'bg-brand-soft font-medium text-brand-ink hover:bg-brand-soft hover:text-brand-ink before:absolute before:top-1/2 before:-left-[13px] before:h-4 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-brand',
                          )}
                        >
                          <span className="truncate">{item.label}</span>
                          <span className="ml-auto">{badgeFor(item)}</span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              ) : null}
            </div>
          )
        })}
      </nav>
    </div>
  )
}

/** The memory meter in its own sidebar card, linking to the Memory page. */
export const SidebarMemoryCard = () => {
  const { connectionId } = useParams<{ connectionId: string }>()
  const connection = useConnection(connectionId)
  const db = useSelectedDb(connection.data?.defaultDb ?? 0)
  const status = useServerStatus(connectionId, db)

  return (
    <Link
      href={`/connections/${connectionId}/memory?db=${db}`}
      className="block rounded-2xl border border-border bg-card p-4 outline-none transition-colors hover:border-foreground/20 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex items-center justify-between text-sm font-medium">
        Memory
        <span className="text-xs font-normal text-muted-foreground">
          {status.data ? `Policy ${status.data.memory.policy}` : null}
        </span>
      </span>
      <span className="mt-3 block">
        {status.data ? (
          <MemoryMeter memory={status.data.memory} compact />
        ) : (
          <Skeleton className="h-8 w-full" />
        )}
      </span>
    </Link>
  )
}
