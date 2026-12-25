import { formatBytes, formatPercent } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { InfoSnapshot } from '../types/api.types'

export const MEMORY_WARN_RATIO = 0.8
export const MEMORY_CRITICAL_RATIO = 0.95

export type MemoryLevel = 'ok' | 'warn' | 'critical'

/**
 * How full memory is. With maxmemory set that's the limit; without it, the
 * host's RAM is the only ceiling left, so usage is compared with that.
 */
export const memoryUsage = (memory: InfoSnapshot['memory']) => {
  const source: 'limit' | 'system' | 'none' =
    memory.maxBytes > 0 ? 'limit' : memory.systemBytes > 0 ? 'system' : 'none'
  const ceilingBytes =
    source === 'limit'
      ? memory.maxBytes
      : source === 'system'
        ? memory.systemBytes
        : 0
  const ratio = ceilingBytes > 0 ? memory.usedBytes / ceilingBytes : null
  const level: MemoryLevel =
    ratio === null
      ? 'ok'
      : ratio >= MEMORY_CRITICAL_RATIO
        ? 'critical'
        : ratio >= MEMORY_WARN_RATIO
          ? 'warn'
          : 'ok'
  return { source, ceilingBytes, ratio, level }
}

const FILL: Record<MemoryLevel, string> = {
  ok: 'bg-signal',
  warn: 'bg-warn',
  critical: 'bg-critical',
}

/** Used memory against the limit, with the 80% warning mark on the track. */
export const MemoryMeter = ({
  memory,
  className,
  compact,
}: {
  memory: InfoSnapshot['memory']
  className?: string
  compact?: boolean
}) => {
  const usage = memoryUsage(memory)
  const percent = Math.min(100, (usage.ratio ?? 0) * 100)

  const caption =
    usage.source === 'none'
      ? `${formatBytes(memory.usedBytes)} used, no limit set`
      : `${formatBytes(memory.usedBytes)} of ${formatBytes(usage.ceilingBytes)}${usage.source === 'system' ? ' server RAM' : ''}`

  return (
    <div className={cn('space-y-1.5', className)}>
      {usage.source === 'none' ? null : (
        <div
          aria-hidden
          className={cn(
            'relative w-full overflow-hidden rounded-full bg-muted',
            compact ? 'h-1.5' : 'h-2',
          )}
        >
          <div
            className={cn(
              'h-full rounded-full transition-[width] duration-500',
              FILL[usage.level],
            )}
            style={{ width: `${percent}%` }}
          />
          <span
            aria-hidden
            className="absolute inset-y-0 w-px bg-background"
            style={{ left: `${MEMORY_WARN_RATIO * 100}%` }}
          />
        </div>
      )}
      {usage.ratio !== null ? (
        <meter
          className="sr-only"
          aria-label={
            usage.source === 'limit'
              ? 'Memory used of the limit'
              : 'Memory used of server RAM'
          }
          min={0}
          max={1}
          low={MEMORY_WARN_RATIO}
          high={MEMORY_CRITICAL_RATIO}
          optimum={0}
          value={Math.min(1, usage.ratio)}
        >
          {formatPercent(usage.ratio)}
        </meter>
      ) : null}
      <p
        className={cn(
          'tabular text-muted-foreground',
          compact ? 'text-xs' : 'text-sm',
        )}
      >
        {usage.ratio !== null ? (
          <span
            className={cn(
              'font-medium',
              usage.level === 'ok'
                ? 'text-foreground'
                : usage.level === 'warn'
                  ? 'text-warn'
                  : 'text-critical',
            )}
          >
            {formatPercent(usage.ratio)}{' '}
          </span>
        ) : null}
        {caption}
      </p>
    </div>
  )
}
