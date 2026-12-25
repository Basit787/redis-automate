import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { ConnectionsView } from './components/connections-view'

export const metadata: Metadata = { title: 'Connections' }

// The view reads ?new= and ?q= on the client, so it renders inside Suspense.
export default function ConnectionsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <ConnectionsView />
    </Suspense>
  )
}
