'use client'

import { LogOutIcon } from 'lucide-react'
import { useSession, useSignOut } from '@/components/app-shell/api/hook'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuthStore } from '@/store/auth-store'

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || '?'

export const UserCard = () => {
  const session = useSession()
  const storedUser = useAuthStore((state) => state.user)
  const user = session.data?.user ?? storedUser
  const signOut = useSignOut()

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
      {user ? (
        <>
          <span
            aria-hidden
            className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand-ink"
          >
            {initials(user.name || user.email)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">
              {user.name || 'Signed in'}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {user.email}
            </span>
          </span>
        </>
      ) : (
        <span className="flex flex-1 items-center gap-3">
          <Skeleton className="size-9 rounded-full" />
          <Skeleton className="h-8 flex-1" />
        </span>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={signOut.isPending ? 'Signing out' : 'Sign out'}
        onClick={() => signOut.mutate()}
        disabled={signOut.isPending}
      >
        <LogOutIcon />
      </Button>
    </div>
  )
}
