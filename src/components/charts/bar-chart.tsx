'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'

export type BarDatum = {
  id: string
  label: string
  value: number
  /** Extra text in the tooltip or after the value. */
  hint?: string
}

export type BarChartProps = {
  data: BarDatum[]
  /** Accessible name, e.g. "Memory by key prefix". */
  label: string
  format: (value: number) => string
  /** Horizontal suits long labels (key prefixes, commands); vertical suits short ones (databases). */
  orientation?: 'vertical' | 'horizontal'
  /** Height of the plot in vertical mode. */
  height?: number
  /** Makes bars clickable, e.g. to filter a table. */
  onSelect?: (datum: BarDatum) => void
  selectedId?: string | null
  emptyMessage?: string
  className?: string
}

/**
 * Single-series bar chart in the data color. Horizontal bars carry direct
 * labels; vertical bars show their value on hover or focus.
 */
export const BarChart = ({
  data,
  label,
  format,
  orientation = 'horizontal',
  height = 200,
  onSelect,
  selectedId,
  emptyMessage = 'Nothing to chart yet.',
  className,
}: BarChartProps) => {
  const [hovered, setHovered] = useState<string | null>(null)
  const max = Math.max(...data.map((datum) => datum.value), 0)
  const share = (value: number) => (max > 0 ? (value / max) * 100 : 0)

  if (data.length === 0) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-xl border border-dashed border-border py-10 text-sm text-muted-foreground',
          className,
        )}
      >
        {emptyMessage}
      </div>
    )
  }

  if (orientation === 'horizontal') {
    return (
      <ul aria-label={label} className={cn('space-y-1', className)}>
        {data.map((datum) => {
          const selected = selectedId === datum.id
          const row = (
            <>
              <span
                className="min-w-0 truncate font-mono text-xs"
                title={datum.label}
              >
                {datum.label}
              </span>
              <span
                aria-hidden
                className="h-2 overflow-hidden rounded-full bg-muted"
              >
                <span
                  className="block h-full rounded-full bg-signal transition-[width] duration-500"
                  style={{ width: `${Math.max(share(datum.value), 1.5)}%` }}
                />
              </span>
              <span className="tabular text-right text-xs font-medium">
                {format(datum.value)}
                {datum.hint ? (
                  <span className="ml-1.5 font-normal text-muted-foreground">
                    {datum.hint}
                  </span>
                ) : null}
              </span>
            </>
          )
          const rowClass = cn(
            'grid w-full grid-cols-[minmax(6rem,12rem)_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-1.5 text-left',
            selected && 'bg-muted',
          )
          return (
            <li key={datum.id}>
              {onSelect ? (
                <button
                  type="button"
                  onClick={() => onSelect(datum)}
                  aria-pressed={selected}
                  className={cn(
                    rowClass,
                    'outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
                  )}
                >
                  {row}
                </button>
              ) : (
                <div className={rowClass}>{row}</div>
              )}
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <div className={className}>
      <div
        role="img"
        aria-label={`${label}: ${data.map((d) => `${d.label} ${format(d.value)}`).join(', ')}`}
        className="flex items-end gap-2 border-b border-border"
        style={{ height }}
      >
        {data.map((datum) => {
          const showValue = hovered === datum.id || selectedId === datum.id
          return (
            <div
              key={datum.id}
              className="relative flex h-full min-w-0 flex-1 flex-col justify-end"
              onPointerEnter={() => setHovered(datum.id)}
              onPointerLeave={() => setHovered(null)}
            >
              {showValue ? (
                <span
                  className="tabular absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground"
                  style={{ bottom: `calc(${share(datum.value)}% + 6px)` }}
                >
                  {format(datum.value)}
                </span>
              ) : null}
              <button
                type="button"
                tabIndex={onSelect ? 0 : -1}
                aria-hidden={!onSelect}
                aria-label={`${datum.label}: ${format(datum.value)}`}
                onClick={() => onSelect?.(datum)}
                onFocus={() => setHovered(datum.id)}
                onBlur={() => setHovered(null)}
                className={cn(
                  'w-full rounded-t-lg bg-signal outline-none transition-[height,opacity] duration-500 focus-visible:ring-3 focus-visible:ring-ring/50',
                  onSelect ? 'cursor-pointer' : 'cursor-default',
                  selectedId && selectedId !== datum.id && 'opacity-45',
                )}
                style={{ height: `${Math.max(share(datum.value), 1)}%` }}
              />
            </div>
          )
        })}
      </div>
      <div className="mt-2 flex gap-2">
        {data.map((datum) => (
          <span
            key={datum.id}
            className="min-w-0 flex-1 truncate text-center text-xs text-muted-foreground"
            title={datum.label}
          >
            {datum.label}
          </span>
        ))}
      </div>
    </div>
  )
}
