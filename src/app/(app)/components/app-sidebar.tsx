'use client'

import { useParams } from 'next/navigation'
import {
  ConnectionNav,
  SidebarMemoryCard,
} from '../connections/[connectionId]/components/connection-nav'
import { ConnectionsNav } from './connections-nav'
import { ThemeSwitch } from './theme-switch'
import { UserCard } from './user-card'

/** Sidebar cards: navigation (for a connection, or the list), memory, the user. */
export const AppSidebar = () => {
  const params = useParams<{ connectionId?: string }>()
  const inConnection = Boolean(params.connectionId)

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-border bg-card p-3">
        <div className="min-h-0 flex-1 overflow-y-auto">
          {inConnection ? <ConnectionNav /> : <ConnectionsNav />}
        </div>
        <div className="mt-3 border-t border-rule pt-3">
          <ThemeSwitch />
        </div>
      </div>
      {inConnection ? <SidebarMemoryCard /> : null}
      <UserCard />
    </div>
  )
}
