'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import {
  type RATab,
  RATabList,
  RATabPanels,
  RATabsRoot,
  type RATabsState,
} from './tabs/ra-tabs'

export type RACardProps = {
  title?: ReactNode
  description?: ReactNode
  /** Buttons or controls shown on the right of the header. */
  actions?: ReactNode
  footer?: ReactNode
  children?: ReactNode
  /** Remove body padding, e.g. when the body is a full-bleed table or chart. */
  flush?: boolean
  className?: string
  bodyClassName?: string
  /** Extra layers drawn over the card border (Magic UI BorderBeam etc.). */
  decoration?: ReactNode
  /**
   * Views of the same data, switched from the header (e.g. Chart / Table).
   * The active tab's content replaces `children`.
   */
  tabs?: RATab[]
  /** Accessible name for the tab list. Defaults to the title when it's text. */
  tabsLabel?: string
} & RATabsState

/** A rounded white panel. Tabs in the header switch between views of one thing. */
export const RACard = ({
  title,
  description,
  actions,
  footer,
  children,
  flush,
  className,
  bodyClassName,
  decoration,
  tabs,
  tabsLabel,
  value,
  defaultValue,
  onValueChange,
}: RACardProps) => {
  const header =
    title || actions || tabs ? (
      <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4 pb-3">
        <div className="min-w-0">
          {title ? (
            <h2 className="font-semibold tracking-tight">{title}</h2>
          ) : null}
          {description ? (
            <p className="mt-0.5 text-sm text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {actions || tabs ? (
          <div className="flex flex-wrap items-center gap-2">
            {actions}
            {tabs ? (
              <RATabList
                tabs={tabs}
                size="sm"
                label={
                  tabsLabel ??
                  (typeof title === 'string' ? `${title} view` : 'View')
                }
              />
            ) : null}
          </div>
        ) : null}
      </header>
    ) : null

  const body = tabs ? (
    <RATabPanels
      tabs={tabs}
      className={cn(!flush && 'px-5 pb-5', bodyClassName)}
    />
  ) : (
    <div
      className={cn(
        !flush && 'px-5 pb-5',
        !header && !flush && 'pt-5',
        bodyClassName,
      )}
    >
      {children}
    </div>
  )

  const content = (
    <>
      {decoration}
      {header}
      {body}
      {footer ? (
        <footer className="border-t border-rule px-5 py-3">{footer}</footer>
      ) : null}
    </>
  )

  const classes = cn(
    'relative overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.03)]',
    className,
  )

  return tabs ? (
    <RATabsRoot
      tabs={tabs}
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      className={classes}
      render={<section />}
    >
      {content}
    </RATabsRoot>
  ) : (
    <section className={classes}>{content}</section>
  )
}
