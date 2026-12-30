import type React from 'react'
import type {
  ColumnFiltersState,
  ColumnVisibilityState as VisibilityState,
  ExpandedState,
  PaginationState,
  RowData,
  SortingState,
  TableFeatures,
} from '@tanstack/react-table'
import type { ColumnDef } from './tanstack'
import type { ListLabels } from './labels'
import type { ColumnFormat, ColumnFormats, DatePattern, FormatKind, FormatOptions } from './format'

export type { ColumnFormat, ColumnFormats, DatePattern }
export type { ColumnFiltersState, ExpandedState, ListLabels, PaginationState, SortingState }

export type RowProps = {
  className?: string
  style?: React.CSSProperties
  'data-testid'?: string
  [data: `data-${string}`]: string | number | boolean | undefined
}

export type ListTheme = 'light' | 'dark'

export type ListView = {
  options: FormatOptions
  kindOf: (columnId: string) => FormatKind | undefined
  baseFormatOf: (columnId: string) => ColumnFormat | undefined
  userFormatOf: (columnId: string) => ColumnFormat | undefined
  formatOf: (columnId: string) => ColumnFormat | undefined
  setFormat: (columnId: string, format: ColumnFormat | undefined) => void
  display: (columnId: string, value: unknown) => string | undefined
  wraps: (columnId: string) => boolean
}

export type ListTableProps<TData extends RowData> = {
  columns: ColumnDef<TData, any>[]
  data: TData[]
  getRowId?: (row: TData, index: number) => string
  onRowClick?: (row: TData, index: number, event: React.MouseEvent | React.KeyboardEvent) => void
  getRowHref?: (row: TData) => string | undefined
  getRowProps?: (row: TData, index: number) => RowProps | undefined
  renderExpanded?: (row: TData, index: number) => React.ReactNode
  getRowCanExpand?: (row: TData) => boolean
  expanded?: ExpandedState
  onExpandedChange?: (expanded: ExpandedState) => void
  showExpandColumn?: boolean
  manual?: boolean
  rowCount?: number
  pagination?: PaginationState
  onPaginationChange?: (pagination: PaginationState) => void
  pageSize?: number
  pageSizeOptions?: number[]
  sorting?: SortingState
  onSortingChange?: (sorting: SortingState) => void
  globalFilter?: string
  onGlobalFilterChange?: (globalFilter: string) => void
  columnFilters?: ColumnFiltersState
  onColumnFiltersChange?: (columnFilters: ColumnFiltersState) => void
  searchDebounceMs?: number
  searchPlaceholder?: string
  searchLabel?: string
  labels?: Partial<ListLabels>
  hideToolbar?: boolean
  hidePagination?: boolean | 'auto'
  theme?: ListTheme
  loading?: boolean
  emptyMessage?: React.ReactNode
  stickyFirstColumn?: boolean
  columnFormats?: ColumnFormats
  onColumnFormatsChange?: (formats: ColumnFormats) => void
  dateFormat?: DatePattern
  locale?: string
  columnVisibility?: VisibilityState
  onColumnVisibilityChange?: (visibility: VisibilityState) => void
  storageKey?: string
  exportFormatted?: boolean
  exportFileName?: string | false
  toolbar?: React.ReactNode
  className?: string
  caption?: string
  disableHorizontalWheel?: boolean
  disableOneWayTouchScroll?: boolean
}

declare module '@tanstack/react-table' {
  interface ColumnMeta<TFeatures extends TableFeatures, TData extends RowData, TValue> {
    align?: 'left' | 'center' | 'right'
    wrap?: boolean
    format?: ColumnFormat
    readOnly?: boolean
  }
}
