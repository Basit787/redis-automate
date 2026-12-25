'use client'

import { PlusIcon } from 'lucide-react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ThemeToggleButton } from './theme-switch'

/** The one crimson action in the top bar: a new key inside a connection, else a new connection. */
export const HeaderActions = () => {
  const params = useParams<{ connectionId?: string }>()
  const searchParams = useSearchParams()
  const connectionId = params.connectionId
  const db = searchParams.get('db')

  const href = connectionId
    ? `/connections/${connectionId}/keys?${db !== null ? `db=${db}&` : ''}new=1`
    : '/connections?new=1'

  return (
    <div className="flex items-center gap-2">
      <ThemeToggleButton className="lg:hidden" />
      <Link
        href={href}
        className={cn(
          buttonVariants({ variant: 'brand' }),
          'h-10 rounded-full px-4',
        )}
      >
        <PlusIcon aria-hidden />
        <span className="hidden sm:inline">
          {connectionId ? 'New key' : 'New connection'}
        </span>
        <span className="sr-only sm:hidden">
          {connectionId ? 'New key' : 'New connection'}
        </span>
      </Link>
    </div>
  )
}
