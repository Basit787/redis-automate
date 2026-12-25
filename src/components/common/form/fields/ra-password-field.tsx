'use client'

import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { useFieldUi } from '../use-field-ui'
import { describedBy, RAFieldShell } from './ra-field-shell'

export type RAPasswordFieldProps = {
  label: string
  hint?: ReactNode
  placeholder?: string
  autoComplete?: string
  mono?: boolean
  className?: string
  /** Wording for the reveal toggle, e.g. "URL" -> "Show URL". */
  revealNoun?: string
}

/** A secret input with a show/hide toggle. Hidden by default. */
export const RAPasswordField = ({
  label,
  hint,
  placeholder,
  autoComplete = 'off',
  mono,
  className,
  revealNoun = 'password',
}: RAPasswordFieldProps) => {
  const { field, id, value, error } = useFieldUi<string>()
  const [shown, setShown] = useState(false)

  return (
    <RAFieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      className={className}
    >
      <div className="relative">
        <Input
          id={id}
          name={field.name}
          type={shown ? 'text' : 'password'}
          value={value}
          onChange={(event) => field.handleChange(event.target.value)}
          onBlur={field.handleBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy(id, error, hint)}
          className={cn('h-10 pr-11', mono && 'font-mono text-sm')}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setShown((value) => !value)}
          aria-label={`${shown ? 'Hide' : 'Show'} ${revealNoun}`}
          aria-pressed={shown}
          className="absolute top-1/2 right-1.5 -translate-y-1/2"
        >
          {shown ? <EyeOffIcon /> : <EyeIcon />}
        </Button>
      </div>
    </RAFieldShell>
  )
}
