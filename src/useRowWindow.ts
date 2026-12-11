import React from 'react'
import { defaultRangeExtractor, useVirtualizer, type Range } from '@tanstack/react-virtual'

const OVERSCAN_ROWS = 8
const FIRST_VIEW_PX = 800
const FIRST_VIEW = { width: 0, height: FIRST_VIEW_PX }

export type RowWindowPart = { kind: 'gap'; key: string; height: number } | { kind: 'row'; index: number }

export type RowWindow = {
  active: boolean
  leadingGap: number
  parts: RowWindowPart[]
  measure: (element: HTMLTableRowElement | null) => void
  reveal: (index: number) => void
}

type Options = {
  enabled: boolean
  count: number
  scrollElement: () => HTMLElement | null
  estimate: (index: number) => number
  startOffset: number
  keepIndexes: number[]
}

const NOTHING = (): void => {}
const EVERY_ROW: RowWindow = { active: false, leadingGap: 0, parts: [], measure: NOTHING, reveal: NOTHING }

export function useRowWindow({ enabled, count, scrollElement, estimate, startOffset, keepIndexes }: Options): RowWindow {
  const keepKey = keepIndexes.join(',')
  const rangeExtractor = React.useCallback(
    (range: Range) => {
      const indexes = defaultRangeExtractor(range)
      const extra = keepIndexes.filter((index) => index >= 0 && index < range.count && !indexes.includes(index))
      return extra.length ? [...new Set([...indexes, ...extra])].sort((a, b) => a - b) : indexes
    },
    [keepKey],
  )
  const virtualizer = useVirtualizer<HTMLElement, HTMLTableRowElement>({
    count,
    enabled,
    getScrollElement: scrollElement,
    estimateSize: estimate,
    overscan: OVERSCAN_ROWS,
    scrollMargin: startOffset,
    scrollPaddingStart: startOffset,
    initialRect: FIRST_VIEW,
    rangeExtractor,
  })
  const reveal = React.useCallback((index: number) => virtualizer.scrollToIndex(index, { align: 'auto' }), [virtualizer])
  if (!enabled) return EVERY_ROW

  const items = virtualizer.getVirtualItems().filter((item) => item.index < count)
  const parts: RowWindowPart[] = []
  let drawnTo = items[0]?.start ?? startOffset
  for (const item of items) {
    if (item.start > drawnTo) parts.push({ kind: 'gap', key: `gap-${item.index}`, height: item.start - drawnTo })
    parts.push({ kind: 'row', index: item.index })
    drawnTo = item.end
  }
  const end = startOffset + virtualizer.getTotalSize()
  if (end > drawnTo) parts.push({ kind: 'gap', key: 'gap-end', height: end - drawnTo })
  return {
    active: true,
    leadingGap: items[0] ? Math.max(0, items[0].start - startOffset) : 0,
    parts,
    measure: virtualizer.measureElement,
    reveal,
  }
}
