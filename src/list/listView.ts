import React from 'react'
import type { RowData } from '@tanstack/react-table'
import type { Column, Table } from './tanstack'
import { formatValue, inferKind, type ColumnFormat, type ColumnFormats, type FormatKind, type FormatOptions } from './format'
import type { ListView } from './types'

const SAMPLE_ROWS = 25

const metaFormat = <TData extends RowData>(column: Column<TData, unknown> | undefined) => column?.columnDef.meta?.format

function inferKinds<TData extends RowData>(columns: Column<TData>[], data: TData[]): Record<string, FormatKind | undefined> {
  const rows = data.slice(0, SAMPLE_ROWS)
  const kinds: Record<string, FormatKind | undefined> = {}
  for (const column of columns) {
    const accessor = column.accessorFn
    kinds[column.id] = metaFormat(column)?.kind ?? (accessor ? inferKind(rows.map((row, index) => accessor(row, index))) : undefined)
  }
  return kinds
}

const IMPLIED: Partial<Record<FormatKind, ColumnFormat>> = { date: { kind: 'date' }, text: { kind: 'text' } }

export function useListView<TData extends RowData>(
  table: Table<TData>,
  data: TData[],
  formats: ColumnFormats,
  setFormats: (updater: (prev: ColumnFormats) => ColumnFormats) => void,
  options: FormatOptions,
): ListView {
  const columns = table.getAllLeafColumns()
  const kinds = React.useMemo(() => inferKinds(columns, data), [columns, data])
  return React.useMemo<ListView>(() => {
    const baseFormatOf = (id: string) => {
      const kind = kinds[id]
      return metaFormat(table.getColumn(id)) ?? (kind ? IMPLIED[kind] : undefined)
    }
    const formatOf = (id: string) => formats[id] ?? baseFormatOf(id)
    return {
      options,
      kindOf: (id) => kinds[id],
      baseFormatOf,
      userFormatOf: (id) => formats[id],
      formatOf,
      setFormat: (id, format) =>
        setFormats((prev) => {
          const next = { ...prev }
          if (format) next[id] = format
          else delete next[id]
          return next
        }),
      display: (id, value) => {
        const format = formatOf(id)
        return format && format.kind !== 'text' ? formatValue(value, format, options) : undefined
      },
      wraps: (id) => {
        const format = formatOf(id)
        if (format?.kind === 'text' && format.overflow) return format.overflow === 'wrap'
        return !!table.getColumn(id)?.columnDef.meta?.wrap
      },
    }
  }, [kinds, formats, setFormats, options, table])
}
