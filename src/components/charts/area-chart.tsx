'use client'

import {
  type KeyboardEvent,
  type PointerEvent,
  useId,
  useRef,
  useState,
} from 'react'
import { useElementWidth } from '@/hooks/use-element-width'
import { formatClock } from '@/lib/format'
import { cn } from '@/lib/utils'
import { monotonePath, niceMax } from './chart-path'

export type ChartPoint = { t: number; v: number }

export type AreaChartProps = {
  data: ChartPoint[]
  /** Accessible name and tooltip legend, e.g. "Requests per minute". */
  label: string
  format: (value: number) => string
  /** Time span of the x axis; the newest sample sits at the right edge. Defaults to the data's span. */
  windowMs?: number
  height?: number
  /** Sparkline mode: no axes, a single top gridline. */
  compact?: boolean
  /** Dashed reference line, e.g. the memory limit. Drawn once the data reaches half of it. */
  limit?: { value: number; label: string }
  formatTime?: (t: number) => string
  className?: string
}

const AXIS_HEIGHT = 22

/**
 * Live single-series area chart. Hover or arrow keys move a crosshair and a
 * tooltip card with the exact value; a hidden table carries the data for
 * screen readers.
 */
export const AreaChart = ({
  data,
  label,
  format,
  windowMs,
  height = 240,
  compact = false,
  limit,
  formatTime = formatClock,
  className,
}: AreaChartProps) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const width = useElementWidth(containerRef)
  const [active, setActive] = useState<number | null>(null)
  const gradientId = useId()

  const padTop = compact ? 14 : 24
  const padBottom = compact ? 2 : AXIS_HEIGHT
  const plotHeight = height - padTop - padBottom

  const end = data.at(-1)?.t ?? 0
  const span = windowMs ?? Math.max(1, end - (data[0]?.t ?? end))
  const start = end - span
  const visible = data.filter((point) => point.t >= start)
  const ready = visible.length >= 2 && width > 0

  const dataMax = Math.max(...visible.map((point) => point.v), 0)
  const showLimit = limit !== undefined && dataMax >= limit.value * 0.5
  const max = showLimit
    ? Math.max(limit.value, niceMax(dataMax))
    : niceMax(dataMax)

  const x = (t: number) => ((t - start) / span) * width
  const y = (v: number) => padTop + (1 - v / max) * plotHeight

  const points = visible.map((point) => ({ x: x(point.t), y: y(point.v) }))
  const line = monotonePath(points)
  const first = points[0]
  const last = points.at(-1)
  const baseline = height - padBottom
  const area =
    first && last
      ? `${line}L${last.x.toFixed(1)},${baseline}L${first.x.toFixed(1)},${baseline}Z`
      : ''

  const point = active !== null ? visible[active] : null
  const gridValues = compact ? [max] : [max, max / 2]
  const ticks = compact
    ? []
    : Array.from({ length: 5 }, (_, i) => start + (span * (i + 0.5)) / 5)

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const left = event.currentTarget.getBoundingClientRect().left
    const t = start + ((event.clientX - left) / width) * span
    let nearest = 0
    for (let i = 1; i < visible.length; i++) {
      if (Math.abs(visible[i].t - t) < Math.abs(visible[nearest].t - t))
        nearest = i
    }
    setActive(nearest)
  }

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const current = active ?? visible.length - 1
    const next = event.key === 'ArrowLeft' ? current - 1 : current + 1
    setActive(Math.min(visible.length - 1, Math.max(0, next)))
  }

  const tooltipOnLeft = point ? x(point.t) > width - 180 : false

  return (
    <div
      ref={containerRef}
      className={cn('relative w-full', className)}
      style={{ height }}
    >
      {!ready ? (
        <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border text-xs text-muted-foreground">
          Collecting samples…
        </div>
      ) : (
        <>
          <svg
            width={width}
            height={height}
            role="img"
            aria-label={`${label}. Latest ${format(visible.at(-1)?.v ?? 0)}.`}
            // biome-ignore lint/a11y/noNoninteractiveTabindex: focusable so arrow keys can step through samples; the sr-only table below has the data
            tabIndex={0}
            className="block touch-none overflow-visible rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            onPointerMove={onPointerMove}
            onPointerLeave={() => setActive(null)}
            onBlur={() => setActive(null)}
            onKeyDown={onKeyDown}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--signal)"
                  stopOpacity={0.28}
                />
                <stop offset="100%" stopColor="var(--signal)" stopOpacity={0} />
              </linearGradient>
            </defs>

            {gridValues.map((value) => (
              <g key={value}>
                <line
                  x1={0}
                  x2={width}
                  y1={y(value)}
                  y2={y(value)}
                  stroke="var(--rule)"
                  strokeDasharray="3 5"
                />
                <text
                  x={width}
                  y={y(value) - 5}
                  textAnchor="end"
                  className="fill-muted-foreground text-[10px]"
                >
                  {format(value)}
                </text>
              </g>
            ))}
            <line
              x1={0}
              x2={width}
              y1={baseline}
              y2={baseline}
              stroke="var(--border)"
            />

            {showLimit ? (
              <g>
                <line
                  x1={0}
                  x2={width}
                  y1={y(limit.value)}
                  y2={y(limit.value)}
                  stroke="var(--critical)"
                  strokeOpacity={0.75}
                  strokeDasharray="6 4"
                />
                <text
                  x={0}
                  y={y(limit.value) - 5}
                  className="fill-muted-foreground text-[10px]"
                >
                  {limit.label}
                </text>
              </g>
            ) : null}

            <path d={area} fill={`url(#${gradientId})`} />
            <path
              d={line}
              fill="none"
              stroke="var(--signal)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {ticks.map((t) => (
              <text
                key={t}
                x={x(t)}
                y={height - 6}
                textAnchor="middle"
                className="fill-muted-foreground text-[10px]"
              >
                {formatTime(t)}
              </text>
            ))}

            {point ? (
              <g>
                <line
                  x1={x(point.t)}
                  x2={x(point.t)}
                  y1={padTop - 8}
                  y2={baseline}
                  stroke="var(--signal)"
                  strokeOpacity={0.6}
                  strokeDasharray="3 3"
                />
                <circle
                  cx={x(point.t)}
                  cy={y(point.v)}
                  r={5}
                  fill="var(--signal)"
                  stroke="var(--card)"
                  strokeWidth={2.5}
                />
              </g>
            ) : null}
          </svg>

          {point ? (
            <output
              className="pointer-events-none absolute top-0 z-10 min-w-32 rounded-xl border border-border bg-popover px-3 py-2 text-xs shadow-lg shadow-black/5"
              style={{
                left: tooltipOnLeft ? undefined : x(point.t) + 12,
                right: tooltipOnLeft ? width - x(point.t) + 12 : undefined,
              }}
            >
              <span className="block text-muted-foreground">
                {formatTime(point.t)}
              </span>
              <span className="tabular mt-0.5 block text-base font-semibold text-foreground">
                {format(point.v)}
              </span>
              <span className="mt-1 flex items-center gap-1.5 text-muted-foreground">
                <span
                  aria-hidden
                  className="size-2 rounded-full border-2 border-signal"
                />
                {label}
              </span>
            </output>
          ) : null}
        </>
      )}
      <table className="sr-only">
        <caption>{label}, most recent samples</caption>
        <tbody>
          {visible.slice(-8).map((sample) => (
            <tr key={sample.t}>
              <th scope="row">{formatTime(sample.t)}</th>
              <td>{format(sample.v)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
