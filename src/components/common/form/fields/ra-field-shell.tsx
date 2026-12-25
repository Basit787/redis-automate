import type { ReactNode } from 'react'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export type RAFieldShellProps = {
  id: string
  label: string
  hint?: ReactNode
  error?: string | null
  className?: string
  children: ReactNode
}

/** Label, control, then either the error or the hint. Ids match `describedBy`. */
export const RAFieldShell = ({
  id,
  label,
  hint,
  error,
  className,
  children,
}: RAFieldShellProps) => (
  <div className={cn('space-y-1.5', className)}>
    <Label htmlFor={id}>{label}</Label>
    {children}
    {error ? (
      <p id={`${id}-error`} role="alert" className="text-xs text-critical">
        {error}
      </p>
    ) : hint ? (
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        {hint}
      </p>
    ) : null}
  </div>
)

export const describedBy = (id: string, error: string | null, hint: unknown) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined
