'use client'

import { CircleAlertIcon, RotateCwIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type RAErrorStateProps = {
  title: string
  error?: unknown
  onRetry?: () => void
  retrying?: boolean
  className?: string
}

/** Inline error for a card or page section: what failed, why, and a retry. */
export const RAErrorState = ({
  title,
  error,
  onRetry,
  retrying,
  className,
}: RAErrorStateProps) => {
  const reason =
    error instanceof Error && error.message
      ? error.message
      : 'Try again in a moment.'

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-start gap-3 rounded-lg border border-critical/25 bg-critical-soft/50 p-4',
        className,
      )}
    >
      <div className="flex items-start gap-2.5">
        <CircleAlertIcon
          aria-hidden
          className="mt-0.5 size-4 shrink-0 text-critical"
        />
        <div className="space-y-0.5">
          <p className="font-medium text-foreground">{title}</p>
          <p className="text-sm text-muted-foreground">{reason}</p>
        </div>
      </div>
      {onRetry ? (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={retrying}
        >
          <RotateCwIcon className={cn(retrying && 'animate-spin')} />
          Try again
        </Button>
      ) : null}
    </div>
  )
}
