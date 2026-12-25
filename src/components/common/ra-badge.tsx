import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type RABadgeTone =
  | 'neutral'
  | 'dark'
  | 'brand'
  | 'info'
  | 'success'
  | 'warn'
  | 'critical'
  | 'outline'

const TONES: Record<RABadgeTone, string> = {
  neutral: 'bg-muted text-muted-foreground',
  dark: 'bg-primary text-primary-foreground',
  brand: 'bg-brand-soft text-brand-ink',
  info: 'bg-signal-soft text-foreground',
  success: 'bg-success-soft text-success',
  warn: 'bg-warn-soft text-warn',
  critical: 'bg-critical-soft text-critical',
  outline: 'border border-border text-foreground',
}

const DOTS: Partial<Record<RABadgeTone, string>> = {
  info: 'bg-signal',
  success: 'bg-success',
  warn: 'bg-warn',
  critical: 'bg-critical',
  brand: 'bg-brand',
}

export type RABadgeProps = {
  children: ReactNode
  tone?: RABadgeTone
  icon?: LucideIcon
  /** A status dot before the text. */
  dot?: boolean
  size?: 'sm' | 'md'
  className?: string
  title?: string
}

/** Pill for statuses, counts and deltas. Status tones always carry text, never color alone. */
export const RABadge = ({
  children,
  tone = 'neutral',
  icon: Icon,
  dot,
  size = 'sm',
  className,
  title,
}: RABadgeProps) => (
  <span
    title={title}
    className={cn(
      'tabular inline-flex w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-full font-medium',
      size === 'sm' ? 'h-5 px-2 text-xs' : 'h-6 px-2.5 text-[13px]',
      TONES[tone],
      className,
    )}
  >
    {dot ? (
      <span
        aria-hidden
        className={cn('size-1.5 rounded-full', DOTS[tone] ?? 'bg-current')}
      />
    ) : null}
    {Icon ? <Icon aria-hidden className="size-3" /> : null}
    {children}
  </span>
)
