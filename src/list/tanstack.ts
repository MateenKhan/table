import {
  aggregationFns,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFns,
  sortFns,
  stockFeatures,
  tableFeatures,
  type RowData,
} from '@tanstack/react-table'
import type * as Core from '@tanstack/react-table'
import { jugaaadiRenderers, type RendererAPI } from './rendererCompatibility'

declare module '@tanstack/react-table' {
  interface Plugins {
    jugaaadiRenderers: Core.TableFeature
  }
  interface Table_FeatureMap<TFeatures extends Core.TableFeatures, TData extends RowData> {
    jugaaadiRenderers: RendererAPI<TFeatures, TData>
  }
}

// The sheet owns selection and merged cells. Do not install a second set of
// selection handlers or span calculations alongside it.
const { cellSelectionFeature: _selection, cellSpanningFeature: _spans, ...features } = stockFeatures

// Keep the named v8 functions available to caller-supplied column definitions.
// The sheet adds grouping, expansion and faceting models to this common set.
export const listFeatures = tableFeatures({
  ...features,
  jugaaadiRenderers,
  filterFns,
  sortFns,
  aggregationFns,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
})

export type Features = typeof listFeatures
export type Table<T extends RowData> = Core.Table<Features, T>
export type Column<T extends RowData, V = unknown> = Core.Column<Features, T, V>
export type Cell<T extends RowData, V = unknown> = Core.Cell<Features, T, V>
export type Header<T extends RowData, V = unknown> = Core.Header<Features, T, V>
export type Row<T extends RowData> = Core.Row<Features, T>
export type CellContext<T extends RowData, V = unknown> = Core.CellContext<Features, T, V>
export type FilterFn<T extends RowData> = Core.FilterFn<Features, T>
export type SortFn<T extends RowData> = Core.SortFn<Features, T>
type NativeColumn<T extends RowData, V> = Core.ColumnDef<Features, T, V>
type LegacyAggregation<T extends RowData> = (
  columnId: string,
  leafRows: Row<T>[],
  childRows: Row<T>[],
) => unknown

// Distribute over the native union so each accessor keeps its required keys.
type Compatible<D, T extends RowData, V> = D extends unknown
  ? Omit<D, 'columns' | 'aggregationFn'> & {
      sortingFn?: Core.SortFnOption<Features, T>
      aggregationFn?: Core.AggregationFnOption<Features, T, V> | LegacyAggregation<T>
      columns?: ColumnDef<T>[]
    }
  : never
export type ColumnDef<T extends RowData, V = unknown> = Compatible<NativeColumn<T, V>, T, V>

// Adapt caller definitions, including grouped headers, without changing them.
export function normalizeColumns<T extends RowData, V>(
  columns: ReadonlyArray<ColumnDef<T, V>>,
): NativeColumn<T, V>[] {
  return columns.map(({ sortingFn, aggregationFn, columns: children, ...column }) => ({
    ...column,
    ...(children && { columns: normalizeColumns(children) }),
    ...(sortingFn && { sortFn: column.sortFn ?? sortingFn }),
    ...(typeof aggregationFn === 'function'
      ? {
          maxAggregationDepth: Infinity,
          aggregationFn: {
            aggregate: ({ columnId, rows, subRows }: Core.AggregationContext<Features, T, V>) =>
              aggregationFn(columnId, [...rows], [...(subRows ?? rows)]),
          },
        }
      : aggregationFn && { aggregationFn }),
  }))
}
