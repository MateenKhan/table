import type React from 'react'
import type { RowData } from '@tanstack/react-table'
import type { Column } from './tanstack'

export function pinStyle<TData extends RowData>(column: Column<TData, unknown>): React.CSSProperties | undefined {
  const side = column.getIsPinned()
  if (!side) return undefined
  return side === 'start'
    ? { position: 'sticky', left: column.getStart('start'), zIndex: 1 }
    : { position: 'sticky', right: column.getAfter('end'), zIndex: 1 }
}

export function pinEdgeClass<TData extends RowData>(column: Column<TData, unknown>): string | undefined {
  if (column.getIsLastColumn('start')) return 'jtl-pin-edge--left'
  if (column.getIsFirstColumn('end')) return 'jtl-pin-edge--right'
  return undefined
}

export function alignClass<TData extends RowData>(column: Column<TData, unknown>): string | undefined {
  const align = column.columnDef.meta?.align
  return align && align !== 'left' ? `jtl-align--${align}` : undefined
}
