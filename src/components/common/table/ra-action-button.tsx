'use client'

import type { LucideIcon } from 'lucide-react'
import type { MouseEvent } from 'react'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

export type RAActionButtonProps = {
  label: string
  icon?: LucideIcon
  tooltip?: string
  onClick: (event: MouseEvent<HTMLButtonElement>) => void
  disabled?: boolean
  destructive?: boolean
  iconOnly?: boolean
  active?: boolean
  pending?: boolean
  size?: 'xs' | 'sm'
  variant?: 'ghost' | 'outline'
}

/** One button for every table action: icon and/or label, tooltip, pressed and busy states. */
export const RAActionButton = ({
  label,
  icon: Icon,
  tooltip,
  onClick,
  disabled,
  destructive,
  iconOnly,
  active,
  pending,
  size = 'sm',
  variant = 'ghost',
}: RAActionButtonProps) => {
  const showLabel = !iconOnly || !Icon
  const button = (
    <Button
      type="button"
      variant={active ? 'secondary' : variant}
      size={showLabel ? size : size === 'xs' ? 'icon-xs' : 'icon-sm'}
      onClick={onClick}
      disabled={disabled}
      aria-label={showLabel ? undefined : label}
      aria-pressed={active === undefined ? undefined : active}
      className={cn(
        destructive &&
          'text-critical hover:bg-critical-soft hover:text-critical',
      )}
    >
      {Icon ? <Icon className={cn(pending && 'animate-spin')} /> : null}
      {showLabel ? label : null}
    </Button>
  )

  const hint = tooltip ?? (showLabel ? undefined : label)
  if (!hint) return button

  return (
    <Tooltip>
      <TooltipTrigger render={button} />
      <TooltipContent>{hint}</TooltipContent>
    </Tooltip>
  )
}
