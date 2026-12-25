import { type ReactNode, Suspense } from 'react'
import {
  ConnectionShell,
  ConnectionShellSkeleton,
} from './components/connection-shell'

// The shell reads the route params and ?db= on the client, so it renders inside
// Suspense. The page stays outside it so Next can render it on instant navigation.
export default function ConnectionLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <>
      <Suspense fallback={<ConnectionShellSkeleton />}>
        <ConnectionShell />
      </Suspense>
      {children}
    </>
  )
}
