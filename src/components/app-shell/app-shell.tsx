'use client'

import { Dialog } from '@base-ui/react/dialog'
import { MenuIcon, XIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { type ReactNode, useEffect, useState } from 'react'
import { Logo } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'

type AppShellProps = {
  children: ReactNode
  /** Sidebar cards (navigation, user). Also shown in the mobile drawer. */
  sidebar: ReactNode
  /** Search field in the top bar. */
  search: ReactNode
  /** Buttons on the right of the top bar. */
  actions: ReactNode
}

/**
 * Top bar (logo, search, actions) over a sidebar of cards and the page.
 * Below the lg breakpoint the sidebar moves into a drawer.
 */
export const AppShell = ({
  children,
  sidebar,
  search,
  actions,
}: AppShellProps) => {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const pathname = usePathname()

  // Close the drawer after navigating.
  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname is the trigger, not a value read inside
  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-card/85 backdrop-blur supports-backdrop-filter:bg-card/70">
        <div className="flex h-16 items-center gap-3 px-4 lg:gap-6 lg:px-6">
          <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
            <Dialog.Trigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  aria-label="Open navigation"
                />
              }
            >
              <MenuIcon />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/30 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
              <Dialog.Popup className="fixed inset-y-0 left-0 z-50 flex w-80 max-w-[85vw] flex-col gap-4 overflow-y-auto bg-background p-4 shadow-xl outline-none transition-transform data-ending-style:-translate-x-full data-starting-style:-translate-x-full">
                <div className="flex items-center justify-between">
                  <Dialog.Title className="sr-only">Navigation</Dialog.Title>
                  <Logo />
                  <Dialog.Close
                    render={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Close navigation"
                      />
                    }
                  >
                    <XIcon />
                  </Dialog.Close>
                </div>
                <div className="min-h-0 flex-1">{sidebar}</div>
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>

          <Link
            href="/connections"
            className="shrink-0 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:w-64"
          >
            <Logo />
          </Link>
          <div className="min-w-0 flex-1 lg:max-w-xl">{search}</div>
          <div className="ml-auto">{actions}</div>
        </div>
      </header>

      <div className="flex gap-6 p-4 lg:p-6">
        <aside className="sticky top-[88px] hidden h-[calc(100dvh-112px)] w-64 shrink-0 lg:block">
          {sidebar}
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  )
}
