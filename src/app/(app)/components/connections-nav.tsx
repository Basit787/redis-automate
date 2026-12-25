'use client'

import { DatabaseIcon, PlusIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useConnections } from '../connections/api/hook'

/** Sidebar outside a connection: every saved connection, plus "New connection". */
export const ConnectionsNav = () => {
  const connections = useConnections()
  const pathname = usePathname()

  return (
    <nav aria-label="Connections" className="space-y-1">
      <Link
        href="/connections"
        aria-current={pathname === '/connections' ? 'page' : undefined}
        className={cn(
          'flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
          pathname === '/connections' &&
            'bg-brand-soft text-brand-ink hover:bg-brand-soft',
        )}
      >
        <DatabaseIcon aria-hidden className="size-4" />
        Connections
      </Link>
      <ul className="relative mt-0.5 ml-[17px] space-y-0.5 border-l border-border pl-3">
        {connections.isPending
          ? [0, 1, 2].map((row) => (
              <li key={row}>
                <Skeleton className="h-8 w-full" />
              </li>
            ))
          : connections.data?.map((connection) => (
              <li key={connection.id}>
                <Link
                  href={`/connections/${connection.id}`}
                  className="flex flex-col rounded-lg px-2 py-1.5 outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="truncate text-sm">{connection.name}</span>
                  <span className="truncate font-mono text-[11px] text-muted-foreground">
                    {connection.host}:{connection.port}
                  </span>
                </Link>
              </li>
            ))}
        <li>
          <Link
            href="/connections?new=1"
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <PlusIcon aria-hidden className="size-4" />
            New connection
          </Link>
        </li>
      </ul>
    </nav>
  )
}
