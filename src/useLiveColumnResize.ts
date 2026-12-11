import React from 'react'
import {
  functionalUpdate,
  type ColumnSizingInfoState,
  type ColumnSizingState,
  type OnChangeFn,
  type RowData,
  type Table,
} from '@tanstack/react-table'

export type ShowColumnSizing = React.MutableRefObject<((sizing: ColumnSizingState | null) => void) | null>

const NOT_DRAGGING: ColumnSizingInfoState = {
  startOffset: null,
  startSize: null,
  deltaOffset: null,
  deltaPercentage: null,
  isResizingColumn: false,
  columnSizingStart: [],
}

export function useLiveColumnResize<T extends RowData>() {
  const table = React.useRef<Table<T> | null>(null)
  const show: ShowColumnSizing = React.useRef(null)
  const drag = React.useRef<{ info: ColumnSizingInfoState; sizing: ColumnSizingState | null }>({ info: NOT_DRAGGING, sizing: null })

  const onColumnSizingChange = React.useCallback<OnChangeFn<ColumnSizingState>>((updater) => {
    const live = drag.current
    if (!live.info.isResizingColumn) {
      table.current?.setState((old) => ({ ...old, columnSizing: functionalUpdate(updater, old.columnSizing) }))
      return
    }
    live.sizing = functionalUpdate(updater, live.sizing ?? table.current?.getState().columnSizing ?? {})
    show.current?.(live.sizing)
  }, [])

  const onColumnSizingInfoChange = React.useCallback<OnChangeFn<ColumnSizingInfoState>>((updater) => {
    const live = drag.current
    live.info = functionalUpdate(updater, live.info)
    if (live.info.isResizingColumn || !live.sizing) return
    const settled = live.sizing
    live.sizing = null
    show.current?.(null)
    table.current?.setState((old) => ({ ...old, columnSizing: settled }))
  }, [])

  return { table, show, onColumnSizingChange, onColumnSizingInfoChange }
}
