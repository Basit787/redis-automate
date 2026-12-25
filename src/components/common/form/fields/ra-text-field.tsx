'use client'

import type { ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { useFieldUi } from '../use-field-ui'
import { describedBy, RAFieldShell } from './ra-field-shell'

export type RATextFieldProps = {
  label: string
  hint?: ReactNode
  type?: 'text' | 'email' | 'url' | 'search'
  placeholder?: string
  autoComplete?: string
  maxLength?: number
  /** Monospace input for Redis data such as URLs and key names. */
  mono?: boolean
  className?: string
}

export const RATextField = ({
  label,
  hint,
  type = 'text',
  placeholder,
  autoComplete,
  maxLength,
  mono,
  className,
}: RATextFieldProps) => {
  const { field, id, value, error } = useFieldUi<string>()

  return (
    <RAFieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      className={className}
    >
      <Input
        id={id}
        name={field.name}
        type={type}
        value={value}
        onChange={(event) => field.handleChange(event.target.value)}
        onBlur={field.handleBlur}
        placeholder={placeholder}
        autoComplete={autoComplete}
        maxLength={maxLength}
        spellCheck={mono ? false : undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(id, error, hint)}
        className={cn('h-10', mono && 'font-mono text-sm')}
      />
    </RAFieldShell>
  )
}
