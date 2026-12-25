'use client'

import { HourglassIcon, InfinityIcon, TimerOffIcon } from 'lucide-react'
import type { TtlMs } from '@/app/(app)/connections/[connectionId]/keys/types/api.types'
import { useNow } from '@/hooks/use-now'
import { formatClock, formatDuration } from '@/lib/format'
import { cn } from '@/lib/utils'

/**
 * Live TTLs. The server reports PTTL at `readAt`; we count down locally from
 * there instead of polling Redis every second.
 */

const NO_EXPIRY = -1
/** The bar uses a log scale from 1 second to 30 days. */
const BAR_MAX_SECONDS = 30 * 24 * 3600

export type TtlTone = 'persistent' | 'expired' | 'critical' | 'warn' | 'live'

export const remainingMs = (ttlMs: TtlMs, readAt: number, now: number) =>
  ttlMs < 0 ? ttlMs : Math.max(0, ttlMs - (now - readAt))

export const ttlTone = (remaining: number): TtlTone => {
  if (remaining === NO_EXPIRY) return 'persistent'
  if (remaining <= 0) return 'expired'
  if (remaining < 60_000) return 'critical'
  if (remaining < 3_600_000) return 'warn'
  return 'live'
}

const toneText: Record<TtlTone, string> = {
  persistent: 'text-muted-foreground',
  expired: 'text-critical',
  critical: 'text-critical',
  warn: 'text-warn',
  live: 'text-foreground',
}

const toneFill: Record<TtlTone, string> = {
  persistent: 'bg-transparent',
  expired: 'bg-critical',
  critical: 'bg-critical',
  warn: 'bg-warn',
  live: 'bg-signal',
}

const describe = (remaining: number) => {
  if (remaining === NO_EXPIRY) return 'No expiry'
  if (remaining <= 0) return 'Expired'
  return formatDuration(remaining / 1000)
}

type TtlProps = {
  ttlMs: TtlMs
  readAt: number
  className?: string
}

/** Compact TTL for list rows: a draining log-scale bar and the time left. */
export const TtlBar = ({ ttlMs, readAt, className }: TtlProps) => {
  const now = useNow()
  const remaining = remainingMs(ttlMs, readAt, now)
  const tone = ttlTone(remaining)
  const fraction =
    remaining > 0
      ? Math.min(
          1,
          Math.log10(remaining / 1000 + 1) / Math.log10(BAR_MAX_SECONDS + 1),
        )
      : 0

  return (
    <span className={cn('flex items-center gap-2', className)}>
      <span
        aria-hidden
        className={cn(
          'relative h-1.5 w-16 shrink-0 overflow-hidden rounded-full',
          tone === 'persistent'
            ? 'bg-[repeating-linear-gradient(90deg,var(--border)_0_3px,transparent_3px_6px)]'
            : 'bg-muted',
        )}
      >
        <span
          className={cn(
            'absolute inset-y-0 left-0 rounded-full transition-[width] duration-1000 ease-linear',
            toneFill[tone],
          )}
          style={{ width: `${fraction * 100}%` }}
        />
      </span>
      <span className={cn('tabular w-16 truncate text-xs', toneText[tone])}>
        {describe(remaining)}
      </span>
    </span>
  )
}

/** Large countdown for the key detail view, with the exact expiry time. */
export const TtlCountdown = ({ ttlMs, readAt, className }: TtlProps) => {
  const now = useNow()
  const remaining = remainingMs(ttlMs, readAt, now)
  const tone = ttlTone(remaining)
  const Icon =
    tone === 'persistent'
      ? InfinityIcon
      : tone === 'expired'
        ? TimerOffIcon
        : HourglassIcon

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <Icon aria-hidden className={cn('size-5 shrink-0', toneText[tone])} />
      <div className="min-w-0">
        <p
          className={cn(
            'tabular font-mono text-xl font-medium leading-tight',
            toneText[tone],
          )}
          aria-live={tone === 'critical' ? 'polite' : 'off'}
        >
          {describe(remaining)}
        </p>
        <p className="text-xs text-muted-foreground">
          {tone === 'persistent'
            ? 'This key stays until it is deleted.'
            : tone === 'expired'
              ? 'Redis has removed this key.'
              : `Expires at ${formatClock(readAt + ttlMs)}`}
        </p>
      </div>
    </div>
  )
}
