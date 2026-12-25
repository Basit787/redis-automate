'use client'

import { RotateCcw } from 'lucide-react'
import Link from 'next/link'
import { useEffect } from 'react'
import { Button, buttonVariants } from '@/components/ui/button'

export type RAPageErrorProps = {
  error: unknown
  retry: () => void
  title?: string
  /** Where "Go back" leads. */
  backHref?: string
  backLabel?: string
}

/** Full-section fallback for a route's error.tsx. */
export const RAPageError = ({
  error,
  retry,
  title = 'This page failed to load',
  backHref = '/connections',
  backLabel = 'Back to connections',
}: RAPageErrorProps) => {
  useEffect(() => {
    console.error(error)
  }, [error])

  const digest =
    error instanceof Error && 'digest' in error ? String(error.digest) : null

  return (
    <div
      role="alert"
      className="mx-auto flex max-w-lg flex-col items-start gap-4 py-16"
    >
      <span aria-hidden className="h-1 w-12 rounded-full bg-critical" />
      <h1 className="font-semibold text-2xl tracking-tight">{title}</h1>
      <p className="text-muted-foreground">
        Something broke while rendering it. Try again; if it keeps failing, the
        server log has the details{digest ? ' under the reference below' : ''}.
      </p>
      {digest ? (
        <p className="font-mono text-muted-foreground text-xs">
          Reference {digest}
        </p>
      ) : null}
      <div className="flex gap-3 pt-2">
        <Button onClick={retry}>
          <RotateCcw aria-hidden /> Try again
        </Button>
        <Link
          href={backHref}
          className={buttonVariants({ variant: 'outline' })}
        >
          {backLabel}
        </Link>
      </div>
    </div>
  )
}
