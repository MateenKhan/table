import {
  createExpandedRowModel,
  createFacetedMinMaxValues,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createGroupedRowModel,
  tableFeatures,
  type ColumnPinningState,
  type RowSelectionState,
} from '@tanstack/react-table'
import { listFeatures } from './list/tanstack'
import type { PersistedSheetView } from './sheetView'

// Grouped rows need the expansion model to expose their children.
export const sheetFeatures = tableFeatures({
  ...listFeatures,
  groupedRowModel: createGroupedRowModel(),
  expandedRowModel: createExpandedRowModel(),
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  facetedMinMaxValues: createFacetedMinMaxValues(),
})

// Preserve the v8 wire format for saved layouts and portable snapshots.
export function readPins(pins?: PersistedSheetView['columnPinning']): ColumnPinningState {
  return { start: pins?.left ?? [], end: pins?.right ?? [] }
}

export function writePins({ start, end }: ColumnPinningState) {
  return { left: start, right: end }
}

export function readSelectedRows(selection?: Record<string, boolean>): RowSelectionState {
  const selected: RowSelectionState = Object.create(null)
  for (const [id, value] of Object.entries(selection ?? {})) {
    if (value === true) selected[id] = true
  }
  return selected
}
