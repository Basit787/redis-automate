'use client'

import {
  type ColumnFiltersState,
  columnFilteringFeature,
  constructSortFn,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_equalsString,
  filterFn_includesString,
  globalFilteringFeature,
  type RowData,
  type RowSelectionState,
  rowSelectionFeature,
  rowSortingFeature,
  type SortingState,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  SearchIcon,
  XIcon,
} from 'lucide-react'
import { type KeyboardEvent, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { RAActionButton } from './ra-action-button'
import type { RATableData, RATableFilter } from './types/table.types'

const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
})

/** Numbers compare numerically; everything else as natural-order text. */
const sortFn_value = constructSortFn({
  sort: (a: unknown, b: unknown) =>
    typeof a === 'number' && typeof b === 'number'
      ? a - b
      : collator.compare(String(a ?? ''), String(b ?? '')),
})

// Row-model slots come after the features they depend on.
const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { value: sortFn_value },
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: {
    includesString: filterFn_includesString,
    equalsString: filterFn_equalsString,
  },
  rowSelectionFeature,
})

const ALL = '__all__'

export type RATableProps<T extends RowData> = {
  tableData: RATableData<T>
  filter?: RATableFilter
  className?: string
}

const resolve = <A,>(
  value: boolean | ((arg: A) => boolean) | undefined,
  arg: A,
) => (typeof value === 'function' ? value(arg) : Boolean(value))

/**
 * The app's table. Configure it with arrays of objects:
 *
 *   <RATable
 *     tableData={{ caption, rows, getRowId, columns, singleRowActions, multiRowActions, tableActions, multiSelect }}
 *     filter={{ search: { placeholder }, selects: [{ id: 'type', label: 'Type', options }] }}
 *   />
 *
 * Sorting, search and select filters run on the loaded rows unless a filter is
 * given `value` + `onChange`, in which case the caller filters (e.g. on the server).
 */
export const RATable = <T extends RowData>({
  tableData,
  filter,
  className,
}: RATableProps<T>) => {
  const {
    caption,
    rows,
    getRowId,
    columns,
    singleRowActions = [],
    multiRowActions = [],
    tableActions = [],
    multiSelect = false,
    onRowClick,
    activeRowId,
    isLoading,
    emptyMessage = 'Nothing to show yet.',
    footer,
    maxHeight,
    initialSort,
    density = 'comfortable',
  } = tableData

  const [sorting, setSorting] = useState<SortingState>(
    initialSort
      ? [{ id: initialSort.id, desc: Boolean(initialSort.desc) }]
      : [],
  )
  const [localSearch, setLocalSearch] = useState('')
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})

  const search = filter?.search
  const searchIsRemote = Boolean(search?.onChange)
  const searchValue = searchIsRemote ? (search?.value ?? '') : localSearch

  // Keep column defs stable: TanStack recomputes models when they change.
  const columnDefs = useMemo(
    () =>
      columns.map((column) => {
        const accessor = column.accessor
        if (!accessor)
          return {
            id: column.id,
            enableSorting: false,
            enableGlobalFilter: false,
          }
        return {
          id: column.id,
          accessorFn: (row: T) => accessor(row) ?? '',
          enableSorting: Boolean(column.sortable),
          enableGlobalFilter: column.searchable ?? true,
          sortFn: 'value' as const,
          filterFn: 'equalsString' as const,
        }
      }),
    [columns],
  )

  const table = useTable<typeof features, T>({
    features,
    columns: columnDefs,
    data: rows,
    getRowId,
    state: {
      sorting,
      globalFilter: searchIsRemote ? '' : localSearch,
      columnFilters,
      rowSelection,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: (updater) =>
      setLocalSearch((current) =>
        typeof updater === 'function' ? updater(current) : updater,
      ),
    onColumnFiltersChange: setColumnFilters,
    onRowSelectionChange: setRowSelection,
    globalFilterFn: 'includesString',
    enableRowSelection: multiSelect,
  })

  const visibleRows = table.getRowModel().rows
  const selectedRows = visibleRows.filter((row) => rowSelection[row.id])
  const selectedOriginals = selectedRows.map((row) => row.original)
  const allVisibleSelected =
    visibleRows.length > 0 && selectedRows.length === visibleRows.length
  const someVisibleSelected = selectedRows.length > 0 && !allVisibleSelected
  const clearSelection = () => setRowSelection({})

  const toggleAllVisible = () => {
    if (allVisibleSelected) {
      clearSelection()
      return
    }
    setRowSelection(
      Object.fromEntries(visibleRows.map((row) => [row.id, true])),
    )
  }

  const selectValue = (id: string) => {
    const config = filter?.selects?.find((select) => select.id === id)
    if (config?.onChange) return config.value || ALL
    return (
      (columnFilters.find((entry) => entry.id === id)?.value as
        | string
        | undefined) ?? ALL
    )
  }

  const setSelectValue = (id: string, value: string) => {
    const config = filter?.selects?.find((select) => select.id === id)
    const next = value === ALL ? '' : value
    if (config?.onChange) {
      config.onChange(next)
      return
    }
    setColumnFilters((current) => [
      ...current.filter((entry) => entry.id !== id),
      ...(next ? [{ id, value: next }] : []),
    ])
  }

  const hasActiveLocalFilters =
    (!searchIsRemote && localSearch !== '') || columnFilters.length > 0
  const hasToolbar =
    Boolean(search) ||
    Boolean(filter?.selects?.length) ||
    tableActions.length > 0
  const hasRowActions = singleRowActions.length > 0
  const columnCount =
    columns.length + (multiSelect ? 1 : 0) + (hasRowActions ? 1 : 0)
  const cellPadding = density === 'compact' ? 'px-4 py-2' : 'px-5 py-3'

  const onRowKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, row: T) => {
    if (event.target !== event.currentTarget) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onRowClick?.(row)
    }
  }

  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      {hasToolbar ? (
        <div className="flex flex-wrap items-center gap-2 px-5 py-3">
          {search ? (
            <div className="relative min-w-48 flex-1 sm:max-w-xs">
              <SearchIcon
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                value={searchValue}
                onChange={(event) =>
                  searchIsRemote
                    ? search.onChange?.(event.target.value)
                    : setLocalSearch(event.target.value)
                }
                placeholder={search.placeholder ?? 'Search'}
                aria-label={search.label ?? search.placeholder ?? 'Search'}
                className="h-9 rounded-full bg-muted pl-8 focus-visible:bg-card"
              />
            </div>
          ) : null}

          {filter?.selects?.map((select) => {
            const items = [
              {
                label: select.allLabel ?? `All ${select.label.toLowerCase()}`,
                value: ALL,
              },
              ...select.options,
            ]
            return (
              <Select
                key={select.id}
                items={items}
                value={selectValue(select.id)}
                onValueChange={(value) =>
                  setSelectValue(select.id, value ?? ALL)
                }
              >
                <SelectTrigger
                  size="sm"
                  aria-label={select.label}
                  className="min-w-32"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {items.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )
          })}

          {hasActiveLocalFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setLocalSearch('')
                setColumnFilters([])
              }}
            >
              <XIcon />
              Clear filters
            </Button>
          ) : null}

          {tableActions.length > 0 ? (
            <div className="ml-auto flex items-center gap-1">
              {tableActions.map((action) => (
                <RAActionButton
                  key={action.id}
                  label={action.label}
                  icon={action.icon}
                  tooltip={action.tooltip}
                  onClick={action.onClick}
                  disabled={action.disabled}
                  destructive={action.variant === 'destructive'}
                  iconOnly={action.iconOnly}
                  active={action.active}
                  pending={action.pending}
                  variant="outline"
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {multiSelect && multiRowActions.length > 0 && selectedRows.length > 0 ? (
        <section
          aria-label="Selected rows"
          className="flex flex-wrap items-center gap-2 border-b border-rule bg-brand-soft/50 px-5 py-2"
        >
          <span className="tabular text-sm font-medium">
            {formatNumber(selectedRows.length)} selected
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {multiRowActions.map((action) => (
              <RAActionButton
                key={action.id}
                label={action.label}
                icon={action.icon}
                tooltip={action.tooltip}
                onClick={() =>
                  action.onClick(selectedOriginals, clearSelection)
                }
                disabled={resolve(action.disabled, selectedOriginals)}
                destructive={action.variant === 'destructive'}
              />
            ))}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto"
            onClick={clearSelection}
          >
            Clear selection
          </Button>
        </section>
      ) : null}

      <div
        className="min-w-0 overflow-auto"
        style={maxHeight ? { maxHeight } : undefined}
      >
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="sticky top-0 z-10 bg-muted">
            <tr className="border-y border-border">
              {multiSelect ? (
                <th scope="col" className={cn('w-10', cellPadding)}>
                  <Checkbox
                    aria-label="Select all rows"
                    checked={allVisibleSelected}
                    indeterminate={someVisibleSelected}
                    onCheckedChange={toggleAllVisible}
                    disabled={visibleRows.length === 0}
                  />
                </th>
              ) : null}
              {columns.map((column) => {
                const tableColumn = table.getColumn(column.id)
                const sorted = tableColumn?.getIsSorted() ?? false
                const canSort = Boolean(
                  column.sortable && tableColumn?.getCanSort(),
                )
                const SortIcon =
                  sorted === 'asc'
                    ? ArrowUpIcon
                    : sorted === 'desc'
                      ? ArrowDownIcon
                      : ArrowUpDownIcon
                const title = canSort ? (
                  <button
                    type="button"
                    onClick={tableColumn?.getToggleSortingHandler()}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50',
                      column.align === 'right' && 'flex-row-reverse',
                    )}
                  >
                    {column.title}
                    <SortIcon
                      aria-hidden
                      className={cn(
                        'size-3.5',
                        !sorted && 'text-muted-foreground/60',
                      )}
                    />
                  </button>
                ) : (
                  column.title
                )

                return (
                  <th
                    key={column.id}
                    scope="col"
                    aria-sort={
                      sorted === 'asc'
                        ? 'ascending'
                        : sorted === 'desc'
                          ? 'descending'
                          : undefined
                    }
                    style={column.width ? { width: column.width } : undefined}
                    className={cn(
                      'text-[13px] font-medium whitespace-nowrap text-muted-foreground',
                      cellPadding,
                      column.align === 'right' ? 'text-right' : 'text-left',
                    )}
                  >
                    {column.tooltip ? (
                      <Tooltip>
                        <TooltipTrigger
                          render={<span className="cursor-help" />}
                        >
                          {title}
                        </TooltipTrigger>
                        <TooltipContent>{column.tooltip}</TooltipContent>
                      </Tooltip>
                    ) : (
                      title
                    )}
                  </th>
                )
              })}
              {hasRowActions ? (
                <th scope="col" className={cn('w-px', cellPadding)}>
                  <span className="sr-only">Actions</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }, (_, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: static placeholder rows
                <tr key={index} className="border-b border-rule last:border-0">
                  <td colSpan={columnCount} className={cellPadding}>
                    <Skeleton className="h-4 w-full" />
                  </td>
                </tr>
              ))
            ) : visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columnCount}
                  className="px-4 py-10 text-center text-muted-foreground"
                >
                  {hasActiveLocalFilters
                    ? 'No rows match these filters.'
                    : emptyMessage}
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => {
                const original = row.original
                const isActive = activeRowId === row.id
                const isSelected = Boolean(rowSelection[row.id])
                const actions = singleRowActions.filter(
                  (action) => !resolve(action.hidden, original),
                )

                return (
                  <tr
                    key={row.id}
                    onClick={
                      onRowClick ? () => onRowClick(original) : undefined
                    }
                    onKeyDown={
                      onRowClick
                        ? (event) => onRowKeyDown(event, original)
                        : undefined
                    }
                    tabIndex={onRowClick ? 0 : undefined}
                    aria-current={isActive ? 'true' : undefined}
                    data-state={isSelected ? 'selected' : undefined}
                    className={cn(
                      'border-b border-rule last:border-0',
                      onRowClick &&
                        'cursor-pointer outline-none hover:bg-muted/60 focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50',
                      isSelected && 'bg-brand-soft/40',
                      isActive &&
                        'bg-brand-soft/60 shadow-[inset_3px_0_0_var(--brand)]',
                    )}
                  >
                    {multiSelect ? (
                      // biome-ignore lint/a11y/useKeyWithClickEvents: only stops the row click; the checkbox handles keys
                      <td
                        className={cellPadding}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <Checkbox
                          aria-label={`Select row ${row.id}`}
                          checked={isSelected}
                          onCheckedChange={(checked) =>
                            setRowSelection((current) => {
                              const next = { ...current }
                              if (checked) next[row.id] = true
                              else delete next[row.id]
                              return next
                            })
                          }
                        />
                      </td>
                    ) : null}
                    {columns.map((column) => (
                      <td
                        key={column.id}
                        className={cn(
                          cellPadding,
                          'align-middle',
                          column.align === 'right' && 'text-right',
                          column.className,
                        )}
                      >
                        {column.cell
                          ? column.cell(original)
                          : String(column.accessor?.(original) ?? '')}
                      </td>
                    ))}
                    {hasRowActions ? (
                      // biome-ignore lint/a11y/useKeyWithClickEvents: only stops the row click; buttons handle keys
                      <td
                        className={cn(
                          cellPadding,
                          'whitespace-nowrap text-right',
                        )}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <div className="flex justify-end gap-0.5">
                          {actions.map((action) => (
                            <RAActionButton
                              key={action.id}
                              label={action.label}
                              icon={action.icon}
                              tooltip={action.tooltip}
                              iconOnly={Boolean(action.icon)}
                              size="xs"
                              onClick={() => action.onClick(original)}
                              disabled={resolve(action.disabled, original)}
                              destructive={action.variant === 'destructive'}
                            />
                          ))}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {hasActiveLocalFilters && !isLoading ? (
        <p className="tabular border-t border-rule px-5 py-2.5 text-xs text-muted-foreground">
          Showing {formatNumber(visibleRows.length)} of{' '}
          {formatNumber(rows.length)}
        </p>
      ) : null}
      {footer ? (
        <div className="border-t border-rule px-5 py-3">{footer}</div>
      ) : null}
    </div>
  )
}
