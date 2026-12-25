import { type ReactNode, Suspense } from 'react'
import { AppShell } from '@/components/app-shell/app-shell'
import { Skeleton } from '@/components/ui/skeleton'
import { AppSidebar } from './components/app-sidebar'
import { HeaderActions } from './components/header-actions'
import { HeaderSearch } from './components/header-search'

// The sidebar, search and actions read the route and ?db= on the client, so each renders inside Suspense.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell
      sidebar={
        <Suspense fallback={<Skeleton className="h-full w-full rounded-2xl" />}>
          <AppSidebar />
        </Suspense>
      }
      search={
        <Suspense fallback={<Skeleton className="h-10 w-full rounded-full" />}>
          <HeaderSearch />
        </Suspense>
      }
      actions={
        <Suspense fallback={<Skeleton className="h-10 w-36 rounded-full" />}>
          <HeaderActions />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  )
}
