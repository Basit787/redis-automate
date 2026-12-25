'use client'

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

export type BarListItem = {
  id: string
  label: string
  value: number
  /** Shown at the end of the row, e.g. "12.4 MB". */
  valueLabel: string
  /** Scale this bar against its own total (a share) instead of the largest value. */
  total?: number
  /** More detail on hover; also read by screen readers. */
  detail?: string
}

type BarListProps = {
  items: BarListItem[]
  /** Accessible name for the list. */
  label: string
  /** Monospace labels, for key names and prefixes. */
  mono?: boolean
  className?: string
}

/**
 * Horizontal share bars on a fixed 0–100% scale (each item against its own
 * total), with labels and values in text. For bars compared with each other,
 * use BarChart.
 */
export const BarList = ({ items, label, mono, className }: BarListProps) => {
  const largest = Math.max(0, ...items.map((item) => item.value))

  return (
    <ul aria-label={label} className={cn('space-y-3', className)}>
      {items.map((item) => {
        const scale = item.total ?? largest
        const fraction = scale > 0 ? Math.min(1, item.value / scale) : 0
        return (
          <li key={item.id}>
            <Tooltip>
              <TooltipTrigger
                render={
                  <div className="group grid cursor-default grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1.5" />
                }
              >
                <span
                  className={cn(
                    'truncate text-sm',
                    mono && 'font-mono text-xs',
                  )}
                  title={item.label}
                >
                  {item.label}
                </span>
                <span className="tabular text-right text-xs text-muted-foreground">
                  {item.valueLabel}
                </span>
                <span
                  aria-hidden
                  className="col-span-2 block h-2 overflow-hidden rounded-full bg-muted"
                >
                  <span
                    className="block h-full rounded-full bg-signal transition-[width] duration-500 group-hover:bg-signal/80"
                    style={{
                      width: `${fraction * 100}%`,
                      minWidth: item.value > 0 ? 2 : 0,
                    }}
                  />
                </span>
                {item.detail ? (
                  <span className="sr-only">{item.detail}</span>
                ) : null}
              </TooltipTrigger>
              {item.detail ? (
                <TooltipContent>
                  <span className="tabular">{item.detail}</span>
                </TooltipContent>
              ) : null}
            </Tooltip>
          </li>
        )
      })}
    </ul>
  )
}
