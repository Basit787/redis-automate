import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

type CellValue = string | number | boolean | null | undefined

export type RATableColumn<T> = {
  id: string
  title: string
  /** The value used for sorting, searching, select filters and the default cell. */
  accessor?: (row: T) => CellValue
  /** Custom cell content. Defaults to the accessor's value. */
  cell?: (row: T) => ReactNode
  sortable?: boolean
  /** Included in the search box. Defaults to true for columns with an accessor. */
  searchable?: boolean
  /** Shown on hover over the column title. */
  tooltip?: string
  align?: 'left' | 'right'
  /** CSS width, e.g. "8rem". */
  width?: string
  className?: string
}

type ActionBase = {
  id: string
  label: string
  icon?: LucideIcon
  /** Hover text. Defaults to the label for icon-only buttons. */
  tooltip?: string
  variant?: 'default' | 'destructive'
}

/** An action on one row, shown at the end of the row. */
export type RATableRowAction<T> = ActionBase & {
  onClick: (row: T) => void
  disabled?: boolean | ((row: T) => boolean)
  hidden?: boolean | ((row: T) => boolean)
}

/** An action on the selected rows, shown in the toolbar once rows are ticked. */
export type RATableBulkAction<T> = ActionBase & {
  onClick: (rows: T[], clearSelection: () => void) => void
  disabled?: boolean | ((rows: T[]) => boolean)
}

/** A toolbar button that isn't tied to rows (refresh, export, a toggle…). */
export type RATableAction = ActionBase & {
  onClick: () => void
  disabled?: boolean
  /** Renders as a pressed toggle. */
  active?: boolean
  /** Spins the icon, e.g. while refreshing. */
  pending?: boolean
  /** Icon only; the label becomes the accessible name and tooltip. */
  iconOnly?: boolean
}

export type RATableData<T> = {
  /** Accessible name for the table. */
  caption: string
  rows: T[]
  getRowId: (row: T) => string
  columns: RATableColumn<T>[]
  singleRowActions?: RATableRowAction<T>[]
  multiRowActions?: RATableBulkAction<T>[]
  tableActions?: RATableAction[]
  /** Adds a checkbox per row and a select-all checkbox. */
  multiSelect?: boolean
  onRowClick?: (row: T) => void
  /** Highlights one row, e.g. the one open in a detail panel. */
  activeRowId?: string | null
  isLoading?: boolean
  emptyMessage?: ReactNode
  /** Rendered under the table, e.g. a "Load more" button. */
  footer?: ReactNode
  /** Scroll inside the table past this height; the header stays visible. */
  maxHeight?: string
  initialSort?: { id: string; desc?: boolean }
  density?: 'compact' | 'comfortable'
}

export type RATableSearch = {
  placeholder?: string
  /** Accessible name; defaults to the placeholder. */
  label?: string
  /** Pass value + onChange to search on the server; omit both to filter loaded rows. */
  value?: string
  onChange?: (value: string) => void
}

export type RATableSelectFilter = {
  /** Column id to filter on (when filtering locally). */
  id: string
  label: string
  options: { label: string; value: string }[]
  /** Label of the "no filter" option. */
  allLabel?: string
  /** Pass value + onChange to filter on the server; omit both to filter loaded rows. */
  value?: string
  onChange?: (value: string) => void
}

export type RATableFilter = {
  search?: RATableSearch
  selects?: RATableSelectFilter[]
}
