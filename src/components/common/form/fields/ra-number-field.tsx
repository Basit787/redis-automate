'use client'

import type { ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { useFieldUi } from '../use-field-ui'
import { describedBy, RAFieldShell } from './ra-field-shell'

export type RANumberFieldProps = {
  label: string
  hint?: ReactNode
  min?: number
  max?: number
  step?: number
  className?: string
}

export const RANumberField = ({
  label,
  hint,
  min,
  max,
  step = 1,
  className,
}: RANumberFieldProps) => {
  const { field, id, value, error } = useFieldUi<number>()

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
        type="number"
        inputMode="numeric"
        value={Number.isFinite(value) ? value : ''}
        onChange={(event) => field.handleChange(event.target.valueAsNumber)}
        onBlur={field.handleBlur}
        min={min}
        max={max}
        step={step}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(id, error, hint)}
        className="tabular h-10"
      />
    </RAFieldShell>
  )
}
