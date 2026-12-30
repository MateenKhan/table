import type { RowData } from '@tanstack/react-table'
import type { Table } from './tanstack'
import type { ListView } from './types'

export const viewOf = <TData extends RowData>(table: Table<TData>) =>
  (table.options.meta as { listView?: ListView } | undefined)?.listView
