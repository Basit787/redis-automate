import {
  ActivityIcon,
  HourglassIcon,
  KeyRoundIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  MemoryStickIcon,
  RadioIcon,
  SnailIcon,
  UsersIcon,
} from 'lucide-react'

export type ConnectionNavItem = {
  label: string
  /** Path under /connections/:id, '' for the overview. */
  path: string
  /** Key type filter, for the Data links. */
  type?: string
}

export type ConnectionNavGroup = {
  label: string
  icon: LucideIcon
  items: ConnectionNavItem[]
}

export const CONNECTION_NAV: ConnectionNavGroup[] = [
  {
    label: 'Monitor',
    icon: ActivityIcon,
    items: [
      { label: 'Overview', path: '' },
      { label: 'Live metrics', path: '/metrics' },
      { label: 'Command stream', path: '/monitor' },
      { label: 'Slow log', path: '/slowlog' },
      { label: 'Clients', path: '/clients' },
    ],
  },
  {
    label: 'Data',
    icon: KeyRoundIcon,
    items: [
      { label: 'All keys', path: '/keys' },
      { label: 'Strings', path: '/keys', type: 'string' },
      { label: 'Hashes', path: '/keys', type: 'hash' },
      { label: 'Lists', path: '/keys', type: 'list' },
      { label: 'Sets', path: '/keys', type: 'set' },
      { label: 'Sorted sets', path: '/keys', type: 'zset' },
      { label: 'Streams', path: '/keys', type: 'stream' },
      { label: 'JSON', path: '/keys', type: 'ReJSON-RL' },
    ],
  },
  {
    label: 'Manage',
    icon: MemoryStickIcon,
    items: [
      { label: 'Expiry', path: '/expiry' },
      { label: 'Memory', path: '/memory' },
    ],
  },
]

/** Icons for the few items that show one (the mobile strip and page headers). */
export const ITEM_ICONS: Record<string, LucideIcon> = {
  '': LayoutDashboardIcon,
  '/metrics': ActivityIcon,
  '/monitor': RadioIcon,
  '/slowlog': SnailIcon,
  '/clients': UsersIcon,
  '/keys': KeyRoundIcon,
  '/expiry': HourglassIcon,
  '/memory': MemoryStickIcon,
}

/** The nav item a path points at: its sub-path after /connections/:id and the ?type= filter. */
export const findNavItem = (subPath: string, type: string | null) => {
  const items = CONNECTION_NAV.flatMap((group) => group.items)
  return (
    items.find(
      (item) =>
        item.path === subPath &&
        (item.path !== '/keys' || (item.type ?? null) === (type || null)),
    ) ?? items.find((item) => item.path === subPath)
  )
}
