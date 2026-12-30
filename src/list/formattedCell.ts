import type { RowData, ColumnDef as NativeColumnDef } from '@tanstack/react-table'
import type { CellContext, Features } from './tanstack'
import { viewOf } from './viewOf'

export function formattedCell<TData extends RowData>({ table, column, getValue }: CellContext<TData, unknown>) {
  const value = getValue()
  const text = viewOf(table)?.display(column.id, value)
  if (text !== undefined) return text
  return value === null || value === undefined ? null : String(value)
}

export function withFormattedCells<TData extends RowData>(
  columns: readonly NativeColumnDef<Features, TData, any>[],
): NativeColumnDef<Features, TData, any>[] {
  return columns.map((def) => {
    if ('columns' in def && def.columns) return { ...def, columns: withFormattedCells(def.columns) }
    return def.cell ? def : { ...def, cell: formattedCell }
  })
}
