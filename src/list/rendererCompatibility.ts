import type {
  ColumnPinningState,
  RowData,
  RowModel,
  TableFeature,
  TableFeatures,
  TableState,
  TableState_All,
  columnResizingState,
} from '@tanstack/react-table'

// Cell/header callbacks receive the core instance. Register compatibility
// methods there so they also work when a renderer keeps a reference to it.
export interface RendererAPI<TFeatures extends TableFeatures, TData extends RowData> {
  getState: () => TableState<TFeatures> & {
    columnPinning: ColumnPinningState & { left: string[]; right: string[] }
    columnSizingInfo: columnResizingState
  }
  getPaginationRowModel: () => RowModel<TFeatures, TData>
  getPrePaginationRowModel: () => RowModel<TFeatures, TData>
}

export const jugaaadiRenderers: TableFeature = {
  constructTableAPIs(table) {
    Object.assign(table, {
      getState: () => {
        const state: TableState_All = table.store.get()
        const pins = state.columnPinning
        return {
          ...state,
          columnPinning: { ...pins, left: pins?.start ?? [], right: pins?.end ?? [] },
          columnSizingInfo: state.columnResizing,
        }
      },
      getPaginationRowModel: table.getPaginatedRowModel,
      getPrePaginationRowModel: table.getPrePaginatedRowModel,
    })
  },
}
