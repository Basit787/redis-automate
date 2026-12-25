'use client'

import { KeyRoundIcon, LayoutGridIcon, PlusIcon, XIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { RABadge, RACard, RAStatStrip, RATabs } from '@/components/common'
import { formatNumber, formatRelative } from '@/lib/format'
import { useConnections } from '../api/hook'
import { ConnectionForm } from './connection-form'
import { ConnectionList } from './connection-list'

const StorageNotes = () => (
  <RACard title="How your URL is stored">
    <div className="space-y-4 text-sm text-muted-foreground">
      <p className="flex gap-3">
        <KeyRoundIcon
          aria-hidden
          className="mt-0.5 size-4 shrink-0 text-foreground"
        />
        The URL, password included, is encrypted with AES-256-GCM before it's
        saved, and only ever decrypted on the server. Your browser gets an id,
        never the URL.
      </p>
      <div>
        <p className="font-medium text-foreground">Accepted formats</p>
        <ul className="mt-2 space-y-1.5 font-mono text-xs">
          <li>redis://host:6379</li>
          <li>redis://:password@host:6379/2</li>
          <li>redis://user:password@host:6379</li>
          <li>rediss://host:6380 (TLS)</li>
        </ul>
      </div>
    </div>
  </RACard>
)

/** Saved connections and the add form, as two tabs instead of one long page. */
export const ConnectionsView = () => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const connections = useConnections()
  const query = searchParams.get('q') ?? ''
  const tab = searchParams.get('new') === '1' ? 'add' : 'saved'

  const setParam = (name: string, value: string | null) => {
    const params = new URLSearchParams(searchParams)
    if (value === null) params.delete(name)
    else params.set(name, value)
    const next = params.toString()
    router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false })
  }

  const saved = connections.data ?? []
  const lastOpened = saved
    .map((connection) => connection.lastConnectedAt)
    .filter((value): value is string => value !== null)
    .sort()
    .at(-1)

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Connections</h1>
        <p className="mt-1 text-muted-foreground">
          Add a server by its URL, then browse its keys and watch it live.
        </p>
      </header>

      <RACard flush>
        <RAStatStrip
          stats={[
            {
              id: 'saved',
              label: 'Saved connections',
              value: connections.isPending ? '–' : formatNumber(saved.length),
            },
            {
              id: 'tls',
              label: 'Using TLS',
              value: connections.isPending
                ? '–'
                : formatNumber(saved.filter((c) => c.tls).length),
              hint:
                saved.length > 0 && saved.some((c) => !c.tls)
                  ? 'Plain TCP sends passwords unencrypted'
                  : undefined,
            },
            {
              id: 'last',
              label: 'Last opened',
              value: lastOpened ? formatRelative(lastOpened) : 'Never',
            },
          ]}
        />
      </RACard>

      <RATabs
        label="Connections"
        value={tab}
        onValueChange={(id) => setParam('new', id === 'add' ? '1' : null)}
        actions={
          query ? (
            <RABadge tone="outline" size="md">
              Matching “{query}”
              <Link
                href="/connections"
                aria-label="Clear search"
                className="-mr-1 rounded-full p-0.5 hover:bg-muted"
              >
                <XIcon className="size-3" />
              </Link>
            </RABadge>
          ) : null
        }
        tabs={[
          {
            id: 'saved',
            label: 'Saved',
            icon: LayoutGridIcon,
            badge: saved.length ? (
              <RABadge tone="neutral" className="ml-0.5">
                {saved.length}
              </RABadge>
            ) : undefined,
            content: (
              <ConnectionList
                query={query}
                onAdd={() => setParam('new', '1')}
              />
            ),
          },
          {
            id: 'add',
            label: 'Add a server',
            icon: PlusIcon,
            content: (
              <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <ConnectionForm />
                <StorageNotes />
              </div>
            ),
          },
        ]}
      />
    </div>
  )
}
