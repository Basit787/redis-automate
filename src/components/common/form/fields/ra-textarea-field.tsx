'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useFieldUi } from '../use-field-ui'
import { describedBy, RAFieldShell } from './ra-field-shell'

export type RATextareaFieldProps = {
  label: string
  hint?: ReactNode
  placeholder?: string
  rows?: number
  /** Monospace text for Redis data such as values and JSON. */
  mono?: boolean
  className?: string
}

export const RATextareaField = ({
  label,
  hint,
  placeholder,
  rows = 4,
  mono,
  className,
}: RATextareaFieldProps) => {
  const { field, id, value, error } = useFieldUi<string>()

  return (
    <RAFieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      className={className}
    >
      <textarea
        id={id}
        name={field.name}
        value={value}
        onChange={(event) => field.handleChange(event.target.value)}
        onBlur={field.handleBlur}
        placeholder={placeholder}
        rows={rows}
        spellCheck={mono ? false : undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(
          'block max-h-[60vh] min-h-20 w-full min-w-0 resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-base outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm',
          mono && 'font-mono text-xs leading-relaxed md:text-xs',
        )}
      />
    </RAFieldShell>
  )
}
