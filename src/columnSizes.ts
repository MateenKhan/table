export type ColumnGroups = { left: string[]; center: string[]; right: string[] }

export type ColumnSizePlan = {
  width: Map<string, number>
  left: Map<string, number>
  right: Map<string, number>
  total: number
}

export type HeaderSpan = { headerId: string; leafIds: string[] }

export function planColumnSizes(groups: ColumnGroups, sizeOf: (columnId: string) => number): ColumnSizePlan {
  const width = new Map<string, number>()
  const left = new Map<string, number>()
  const right = new Map<string, number>()
  let total = 0
  for (const id of [...groups.left, ...groups.center, ...groups.right]) {
    const size = sizeOf(id)
    width.set(id, size)
    total += size
  }
  let start = 0
  for (const id of groups.left) {
    left.set(id, start)
    start += width.get(id) ?? 0
  }
  let after = 0
  for (const id of [...groups.right].reverse()) {
    right.set(id, after)
    after += width.get(id) ?? 0
  }
  return { width, left, right, total }
}

const quoted = (value: string): string => value.replace(/["\\]/g, '\\$&')
const px = (value: number): string => `${value}px`

type ShowOptions = {
  table: HTMLTableElement
  live: ColumnSizePlan
  saved: ColumnSizePlan
  touched: Set<string>
  spans: HeaderSpan[]
  leftShiftPx: number
  extraWidthPx: number
}

export function showColumnSizes({ table, live, saved, touched, spans, leftShiftPx, extraWidthPx }: ShowOptions): void {
  for (const [id, size] of live.width) if (size !== saved.width.get(id)) touched.add(id)
  if (touched.size === 0) return
  const cellsOf = (id: string) => table.querySelectorAll<HTMLElement>(`[data-col-id="${quoted(id)}"]`)
  for (const id of touched) {
    const size = live.width.get(id)
    if (size === undefined) continue
    for (const cell of cellsOf(id)) cell.style.width = px(size)
  }
  for (const [id, start] of live.left) for (const cell of cellsOf(id)) cell.style.left = px(start + leftShiftPx)
  for (const [id, after] of live.right) for (const cell of cellsOf(id)) cell.style.right = px(after)
  for (const span of spans) {
    if (!span.leafIds.some((id) => touched.has(id)) && live.left.size === 0 && live.right.size === 0) continue
    const header = table.querySelector<HTMLElement>(`[data-header-id="${quoted(span.headerId)}"]`)
    if (!header) continue
    header.style.width = px(span.leafIds.reduce((sum, id) => sum + (live.width.get(id) ?? 0), 0))
    const start = live.left.get(span.leafIds[0])
    const after = live.right.get(span.leafIds[span.leafIds.length - 1])
    if (start !== undefined) header.style.left = px(start + leftShiftPx)
    if (after !== undefined) header.style.right = px(after)
  }
  table.style.width = px(live.total + extraWidthPx)
}
