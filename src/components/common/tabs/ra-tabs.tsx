'use client'

import { Tabs as TabsPrimitive } from '@base-ui/react/tabs'
import type { LucideIcon } from 'lucide-react'
import type { ReactElement, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type RATab = {
  id: string
  label: string
  icon?: LucideIcon
  /** A count or status pill after the label. */
  badge?: ReactNode
  content: ReactNode
  disabled?: boolean
}

export type RATabsState = {
  /** Controlled selection. Omit to let the tabs manage it. */
  value?: string
  defaultValue?: string
  onValueChange?: (id: string) => void
}

export const RATabsRoot = ({
  tabs,
  value,
  defaultValue,
  onValueChange,
  className,
  render,
  children,
}: RATabsState & {
  tabs: RATab[]
  className?: string
  /** Element to render as the root, e.g. <section />. */
  render?: ReactElement
  children: ReactNode
}) => (
  <TabsPrimitive.Root
    render={render}
    value={value}
    defaultValue={
      value === undefined ? (defaultValue ?? tabs[0]?.id) : undefined
    }
    onValueChange={(next) => onValueChange?.(String(next))}
    className={className}
  >
    {children}
  </TabsPrimitive.Root>
)

/** Pill switcher: the selected tab is a dark pill, the rest are quiet text. */
export const RATabList = ({
  tabs,
  label,
  size = 'md',
  className,
}: {
  tabs: RATab[]
  /** Accessible name for the tab list, e.g. "Command stats view". */
  label: string
  size?: 'sm' | 'md'
  className?: string
}) => (
  <TabsPrimitive.List
    aria-label={label}
    className={cn(
      'inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full bg-muted p-1',
      className,
    )}
  >
    {tabs.map((tab) => {
      const Icon = tab.icon
      return (
        <TabsPrimitive.Tab
          key={tab.id}
          value={tab.id}
          disabled={tab.disabled}
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-active:bg-primary data-active:text-primary-foreground data-active:shadow-sm',
            size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3.5 text-sm',
          )}
        >
          {Icon ? <Icon aria-hidden className="size-3.5" /> : null}
          {tab.label}
          {tab.badge}
        </TabsPrimitive.Tab>
      )
    })}
  </TabsPrimitive.List>
)

export const RATabPanels = ({
  tabs,
  className,
}: {
  tabs: RATab[]
  className?: string
}) =>
  tabs.map((tab) => (
    <TabsPrimitive.Panel
      key={tab.id}
      value={tab.id}
      className={cn('outline-none', className)}
    >
      {tab.content}
    </TabsPrimitive.Panel>
  ))

export type RATabsProps = RATabsState & {
  tabs: RATab[]
  label: string
  /** Controls on the right of the tab list (filters, refresh…). */
  actions?: ReactNode
  size?: 'sm' | 'md'
  className?: string
  panelClassName?: string
}

/**
 * Page-level tabs: one view at a time instead of sections stacked down the page.
 *   <RATabs label="Expiry views" tabs={[{ id: 'policy', label: 'Policy', content: <Policy /> }, …]} />
 */
export const RATabs = ({
  tabs,
  label,
  actions,
  size,
  className,
  panelClassName,
  ...state
}: RATabsProps) => (
  <RATabsRoot tabs={tabs} {...state} className={className}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <RATabList tabs={tabs} label={label} size={size} />
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
    <RATabPanels tabs={tabs} className={cn('mt-4', panelClassName)} />
  </RATabsRoot>
)
