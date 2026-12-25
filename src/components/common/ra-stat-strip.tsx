import {
  ArrowDownRightIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
} from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { RABadge, type RABadgeTone } from './ra-badge'

export type RAStatDelta = {
  label: string
  direction: 'up' | 'down' | 'flat'
  /** Whether this change is good news. Memory going up is bad; hit rate going up is good. */
  sentiment?: 'good' | 'bad' | 'neutral'
}

export type RAStat = {
  id: string
  label: string
  value: ReactNode
  delta?: RAStatDelta
  /** Short line under the value. */
  hint?: ReactNode
  /** Colors the value when the number itself is a warning. */
  tone?: 'default' | 'warn' | 'critical'
}

const DELTA_TONE: Record<NonNullable<RAStatDelta['sentiment']>, RABadgeTone> = {
  good: 'success',
  bad: 'critical',
  neutral: 'neutral',
}

const DELTA_ICON = {
  up: ArrowUpRightIcon,
  down: ArrowDownRightIcon,
  flat: ArrowRightIcon,
}

export const RADelta = ({ delta }: { delta: RAStatDelta }) => (
  <RABadge
    tone={DELTA_TONE[delta.sentiment ?? 'neutral']}
    icon={DELTA_ICON[delta.direction]}
  >
    {delta.label}
  </RABadge>
)

/**
 * A row of headline numbers split by hairlines, the top of a dashboard card.
 *   <RAStatStrip stats={[{ id: 'keys', label: 'Keys', value: '12,040', delta: { label: '2%', direction: 'up' } }]} />
 */
export const RAStatStrip = ({
  stats,
  className,
}: {
  stats: RAStat[]
  className?: string
}) => (
  <dl
    style={{ '--stat-cols': stats.length } as CSSProperties}
    className={cn(
      'grid sm:grid-cols-2 lg:grid-cols-[repeat(var(--stat-cols),minmax(0,1fr))]',
      className,
    )}
  >
    {stats.map((stat) => (
      <div
        key={stat.id}
        className="min-w-0 border-rule border-t px-5 py-4 first:border-t-0 sm:nth-[-n+2]:border-t-0 sm:even:border-l lg:border-t-0 lg:border-l lg:first:border-l-0"
      >
        <dt className="truncate text-sm text-muted-foreground">{stat.label}</dt>
        <dd
          className={cn(
            'tabular mt-1 truncate text-2xl font-semibold tracking-tight',
            stat.tone === 'warn' && 'text-warn',
            stat.tone === 'critical' && 'text-critical',
          )}
        >
          {stat.value}
        </dd>
        {stat.delta || stat.hint ? (
          <dd className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            {stat.delta ? <RADelta delta={stat.delta} /> : null}
            {stat.hint}
          </dd>
        ) : null}
      </div>
    ))}
  </dl>
)
