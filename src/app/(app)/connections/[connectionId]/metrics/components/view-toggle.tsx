'use client'

import { ChartSplineIcon, Table2Icon } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ChartView = 'chart' | 'table'

const OPTIONS = [
  { id: 'chart', label: 'Chart', icon: ChartSplineIcon },
  { id: 'table', label: 'Table', icon: Table2Icon },
] as const

/** Switches one view of the data between a chart and a table. */
export const ViewToggle = ({
  value,
  onChange,
  label = 'Show as',
}: {
  value: ChartView
  onChange: (view: ChartView) => void
  label?: string
}) => (
  <fieldset className="inline-flex items-center gap-0.5 rounded-full bg-muted p-1">
    <legend className="sr-only">{label}</legend>
    {OPTIONS.map((option) => {
      const Icon = option.icon
      const active = value === option.id
      return (
        <button
          key={option.id}
          type="button"
          aria-pressed={active}
          onClick={() => onChange(option.id)}
          className={cn(
            'inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
            active &&
              'bg-primary text-primary-foreground shadow-sm hover:text-primary-foreground',
          )}
        >
          <Icon aria-hidden className="size-3.5" />
          {option.label}
        </button>
      )
    })}
  </fieldset>
)
