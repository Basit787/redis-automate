import type { ReactNode } from 'react'
import { Logo } from '@/components/brand/logo'
import { SecurityDiagram } from './components/security-diagram'

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Always the dark palette, whatever the theme: the `dark` class rescopes the tokens. */}
      <aside className="dark relative hidden flex-col justify-between gap-12 overflow-hidden bg-background p-10 text-foreground lg:flex xl:p-14">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 -right-40 size-[480px] rounded-full bg-brand/25 blur-3xl"
        />
        <Logo className="relative" />
        <div className="relative max-w-md space-y-10">
          <h1 className="text-balance text-4xl font-semibold leading-[1.1] tracking-tight">
            See what&apos;s inside your Redis, and what it&apos;s doing right
            now.
          </h1>
          <SecurityDiagram />
        </div>
        <p className="relative max-w-md text-sm text-muted-foreground">
          Keys and values, TTLs counting down live, server stats and a MONITOR
          feed, for any Redis this server can reach.
        </p>
      </aside>
      <main className="flex flex-col justify-center bg-card px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Logo className="mb-10 lg:hidden" />
          {children}
        </div>
      </main>
    </div>
  )
}
