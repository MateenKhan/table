import type { RowData } from '@tanstack/react-table'
import type { ColumnDef } from './tanstack'

export function firstLeafId<TData extends RowData>(columns: readonly ColumnDef<TData, any>[]): string | undefined {
  const first = columns[0]
  if (!first) return undefined
  if (first.columns?.length) return firstLeafId(first.columns)
  return (
    first.id ??
    ('accessorKey' in first ? String(first.accessorKey).replace(/\./g, '_') : undefined) ??
    (typeof first.header === 'string' ? first.header : undefined)
  )
}
