'use client'

import { useStore } from '@tanstack/react-form'
import type { ComponentProps, ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { useFormContext } from './form-context'

export type RASubmitButtonProps = {
  label: string
  pendingLabel?: string
  /** Extra busy state from outside the form, e.g. a mutation. */
  pending?: boolean
  icon?: ReactNode
} & Pick<ComponentProps<typeof Button>, 'variant' | 'size' | 'className'>

export const RASubmitButton = ({
  label,
  pendingLabel,
  pending,
  icon,
  variant,
  size = 'lg',
  className,
}: RASubmitButtonProps) => {
  const form = useFormContext()
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting)
  const busy = isSubmitting || pending

  return (
    <Button
      type="submit"
      variant={variant}
      size={size}
      className={className}
      disabled={busy}
    >
      {icon}
      {busy && pendingLabel ? pendingLabel : label}
    </Button>
  )
}
