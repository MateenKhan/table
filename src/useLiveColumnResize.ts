import React from 'react'
import type { ColumnSizingState, RowData } from '@tanstack/react-table'
import type { Header } from './list/tanstack'

// The v9 handler coalesces moves until the next animation frame. The sheet
// paints the current width on every move without redrawing its editors, then
// commits a single sizing update through the same API as auto-fit and restore.
export function useLiveColumnResize<T extends RowData>(
  preview: (sizing: ColumnSizingState | null) => void,
) {
  const cancel = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => cancel.current?.(), [])

  return (header?: Header<T>) => (event: React.MouseEvent | React.TouchEvent) => {
    if (!header?.column.getCanResize()) return
    const touch = 'touches' in event
    if (touch && event.touches.length !== 1) return
    cancel.current?.()

    const doc = event.currentTarget.ownerDocument
    const table = header.table
    const saved = table.atoms.columnSizing.get()
    const startX = touch ? event.touches[0].clientX : event.clientX
    const startWidth = header.getSize()
    const direction = table.options.columnResizeDirection === 'rtl' ? -1 : 1
    const leaves = header.getLeafHeaders()
      .filter((leaf) => !leaf.subHeaders.length)
      .map(({ column }) => ({ id: column.id, width: column.getSize() }))

    let lastX = startX
    const widths: ColumnSizingState = {}
    const move = (x: number) => {
      if (lastX === x) return
      lastX = x
      const delta = direction * (x - startX)
      for (const { id, width } of leaves) {
        const change = startWidth ? delta * width / startWidth : delta / leaves.length
        widths[id] = Math.max(0, Math.round((width + change) * 100) / 100)
      }
      preview({ ...saved, ...widths })
    }

    const listeners = new (doc.defaultView?.AbortController ?? AbortController)()
    const stop = () => {
      listeners.abort()
      cancel.current = null
      preview(null)
    }
    const finish = (x: number) => {
      move(x)
      stop()
      table.setColumnSizing((previous) => ({ ...previous, ...widths }))
    }
    cancel.current = () => {
      preview(saved)
      stop()
    }

    const options = { signal: listeners.signal, passive: false }
    if (touch) {
      doc.addEventListener('touchmove', (e) => {
        if (e.cancelable) e.preventDefault()
        if (e.touches.length === 1) move(e.touches[0].clientX)
      }, options)
      doc.addEventListener('touchend', (e) => {
        if (e.cancelable) e.preventDefault()
        finish(e.changedTouches[0]?.clientX ?? lastX)
      }, options)
      doc.addEventListener('touchcancel', cancel.current, options)
    } else {
      doc.addEventListener('mousemove', (e) => move(e.clientX), options)
      doc.addEventListener('mouseup', (e) => finish(e.clientX), options)
    }
    doc.defaultView?.addEventListener('blur', cancel.current, options)
  }
}
