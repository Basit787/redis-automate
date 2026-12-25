import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type RAEmptyStateProps = {
  title: string
  description?: ReactNode
  action?: ReactNode
  className?: string
}

export const RAEmptyState = ({
  title,
  description,
  action,
  className,
}: RAEmptyStateProps) => (
  <div
    className={cn(
      'flex flex-col items-start gap-2 rounded-lg border border-dashed border-border px-5 py-8',
      className,
    )}
  >
    <p className="font-medium">{title}</p>
    {description ? (
      <p className="max-w-prose text-sm text-muted-foreground">{description}</p>
    ) : null}
    {action ? <div className="pt-2">{action}</div> : null}
  </div>
)
