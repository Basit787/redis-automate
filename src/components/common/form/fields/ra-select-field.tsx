'use client'

import type { ReactNode } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useFieldUi } from '../use-field-ui'
import { describedBy, RAFieldShell } from './ra-field-shell'

export type RASelectOption = { label: string; value: string }

export type RASelectFieldProps = {
  label: string
  options: RASelectOption[]
  hint?: ReactNode
  placeholder?: string
  className?: string
}

export const RASelectField = ({
  label,
  options,
  hint,
  placeholder,
  className,
}: RASelectFieldProps) => {
  const { field, id, value, error } = useFieldUi<string>()

  return (
    <RAFieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      className={className}
    >
      <Select
        items={options}
        value={value}
        onValueChange={(next) => {
          if (next !== null) field.handleChange(next)
        }}
      >
        <SelectTrigger
          id={id}
          onBlur={field.handleBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy(id, error, hint)}
          className="h-10 w-full"
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </RAFieldShell>
  )
}
