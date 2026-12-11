import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render } from '@testing-library/react'
import { SpreadsheetTable, type ColumnDef } from './lib'
import { planColumnSizes, showColumnSizes } from './columnSizes'

const drawn = vi.hoisted(() => ({ cells: 0, custom: 0, table: 0 }))

vi.mock('./dropdown/useDropdownEditor', async (original) => {
  const actual = await original<typeof import('./dropdown/useDropdownEditor')>()
  return {
    ...actual,
    useDropdownEditor: (input: Parameters<typeof actual.useDropdownEditor>[0]) => {
      drawn.cells += 1
      return actual.useDropdownEditor(input)
    },
  }
})

type Row = Record<string, unknown>

const ROWS = 30
const MOVES = 10
const columns: ColumnDef<Row>[] = [
  { accessorKey: 'name', header: 'Name', size: 200 },
  {
    accessorKey: 'unit',
    header: () => {
      drawn.table += 1
      return 'Unit'
    },
    size: 90,
  },
  { accessorKey: 'rate', header: 'Rate', size: 100, meta: { type: 'decimal', decimals: 2 } },
  {
    accessorKey: 'note',
    header: 'Note',
    size: 160,
    cell: (context) => {
      drawn.custom += 1
      return <span>{String(context.getValue())}</span>
    },
  },
]
const data: Row[] = Array.from({ length: ROWS }, (_, index) => ({ name: `Item ${index}`, unit: 'each', rate: index + 0.5, note: `Note ${index}` }))

const tableElement = () => document.querySelector('table') as HTMLTableElement
const bodyCell = (columnId: string, rowIndex: number) => document.querySelectorAll<HTMLElement>(`tbody td[data-col-id="${columnId}"]`)[rowIndex]
const headCell = (columnId: string) => [...document.querySelectorAll<HTMLElement>(`thead th[data-col-id="${columnId}"]`)].pop() as HTMLElement
const columnGrip = (columnId: string) => headCell(columnId).querySelector('.cursor-col-resize') as HTMLElement
const rowGrip = (rowIndex: number) => document.querySelectorAll<HTMLElement>('tbody [data-resize-handle="true"]')[rowIndex]

function px(expression: string | number): number {
  const filled = String(expression).replace(/var\((--[^),]+)\)/g, (_, name: string) => tableElement().style.getPropertyValue(name))
  return filled
    .replace(/calc\(|\)/g, '')
    .split('+')
    .reduce((sum, part) => sum + parseFloat(part), 0)
}
const widthOf = (element: HTMLElement) => px(element.style.width)

function reset(): void {
  drawn.cells = 0
  drawn.custom = 0
  drawn.table = 0
}

function dragColumn(columnId: string, byPx: number): number[] {
  const live: number[] = []
  fireEvent.mouseDown(columnGrip(columnId), { button: 0, clientX: 500 })
  reset()
  for (let step = 1; step <= MOVES; step += 1) {
    fireEvent.mouseMove(document, { clientX: 500 + (byPx * step) / MOVES })
    live.push(widthOf(bodyCell(columnId, 0)))
  }
  return live
}

describe('SpreadsheetTable — dragging a border only changes a size', () => {
  it('widens a column as the pointer moves without drawing any cell again', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const start = widthOf(bodyCell('rate', 0))
    const live = dragColumn('rate', 90)
    expect(live[0]).toBe(start + 9)
    expect(live[MOVES - 1]).toBe(start + 90)
    expect(widthOf(headCell('rate'))).toBe(start + 90)
    expect(widthOf(bodyCell('rate', ROWS - 1))).toBe(start + 90)
    expect(drawn.cells).toBe(0)
    expect(drawn.custom).toBe(0)
    expect(drawn.table).toBe(0)
  })

  it('keeps the dragged width after letting go and after the table draws again', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const start = widthOf(bodyCell('unit', 0))
    const others = ['name', 'rate', 'note'].map((id) => widthOf(bodyCell(id, 0)))
    dragColumn('unit', 60)
    fireEvent.mouseUp(document, { clientX: 560 })
    expect(widthOf(bodyCell('unit', 0))).toBe(start + 60)
    fireEvent.mouseDown(bodyCell('name', 2), { button: 0 })
    fireEvent.mouseUp(bodyCell('name', 2), { button: 0 })
    fireEvent.doubleClick(bodyCell('name', 2))
    expect(widthOf(bodyCell('unit', 0))).toBe(start + 60)
    expect(widthOf(headCell('unit'))).toBe(start + 60)
    expect(['name', 'rate', 'note'].map((id) => widthOf(bodyCell(id, 0)))).toEqual(others)
  })

  it('remembers an earlier drag when another column is dragged afterwards', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const unit = widthOf(bodyCell('unit', 0))
    const rate = widthOf(bodyCell('rate', 0))
    const whole = px(tableElement().style.width)
    dragColumn('unit', 60)
    fireEvent.mouseUp(document, { clientX: 560 })
    const live = dragColumn('rate', 30)
    expect(live[0]).toBe(rate + 3)
    expect(widthOf(bodyCell('unit', 0))).toBe(unit + 60)
    fireEvent.mouseUp(document, { clientX: 530 })
    expect(widthOf(bodyCell('unit', 0))).toBe(unit + 60)
    expect(widthOf(bodyCell('rate', 0))).toBe(rate + 30)
    expect(px(tableElement().style.width)).toBe(whole + 90)
  })

  it('shows the same width while dragging as it keeps on release, at the narrow limit too', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const start = widthOf(bodyCell('name', 0))
    const live = dragColumn('name', -1000)
    fireEvent.mouseUp(document, { clientX: -500 })
    const kept = widthOf(bodyCell('name', 0))
    expect(kept).toBeGreaterThan(0)
    expect(kept).toBeLessThan(start)
    expect(live[MOVES - 1]).toBe(kept)
  })

  it('grows the whole table by what the column grew', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const start = px(tableElement().style.width)
    dragColumn('rate', 40)
    expect(px(tableElement().style.width)).toBe(start + 40)
  })

  it('makes a row taller as the pointer moves without drawing any cell again', async () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const row = () => document.querySelectorAll<HTMLTableRowElement>('tbody tr[data-data-index]')[3]
    const start = parseFloat(row().style.height)
    await act(async () => {
      rowGrip(3).dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientY: 100 }))
    })
    reset()
    const live: number[] = []
    for (let step = 1; step <= MOVES; step += 1) {
      await act(async () => {
        window.dispatchEvent(new MouseEvent('pointermove', { clientY: 100 + 6 * step }))
      })
      live.push(parseFloat(row().style.height))
    }
    expect(live[0]).toBe(start + 6)
    expect(live[MOVES - 1]).toBe(start + 60)
    expect(drawn.cells).toBe(0)
    expect(drawn.custom).toBe(0)
    expect(drawn.table).toBe(0)
    await act(async () => {
      window.dispatchEvent(new MouseEvent('pointerup', { clientY: 160 }))
    })
    fireEvent.mouseDown(bodyCell('name', 8), { button: 0 })
    fireEvent.mouseUp(bodyCell('name', 8), { button: 0 })
    expect(parseFloat(row().style.height)).toBe(start + 60)
    expect(parseFloat(document.querySelectorAll<HTMLTableRowElement>('tbody tr[data-data-index]')[4].style.height)).toBe(start)
  })
})

describe('column sizes', () => {
  const sizes: Record<string, number> = { a: 100, b: 60, c: 80, d: 40, e: 70 }
  const groups = { left: ['a', 'b'], center: ['c'], right: ['d', 'e'] }
  const plan = planColumnSizes(groups, (id) => sizes[id])

  it('gives every column its width and the table their sum', () => {
    expect(Object.fromEntries(plan.width)).toEqual(sizes)
    expect(plan.total).toBe(350)
  })

  it('starts each frozen-left column where the ones before it end', () => {
    expect(Object.fromEntries(plan.left)).toEqual({ a: 0, b: 100 })
  })

  it('keeps each frozen-right column clear of the ones after it', () => {
    expect(Object.fromEntries(plan.right)).toEqual({ e: 0, d: 70 })
  })

  function page(): HTMLTableElement {
    const table = document.createElement('table')
    table.innerHTML =
      '<thead><tr><th data-header-id="group" data-col-id="ab"></th></tr><tr>' +
      Object.keys(sizes).map((id) => `<th data-col-id='${id}'></th>`).join('') +
      '</tr></thead><tbody><tr>' +
      Object.keys(sizes).map((id) => `<td data-col-id='${id}'></td>`).join('') +
      '</tr></tbody>'
    return table
  }
  const cell = (table: HTMLTableElement, id: string) => table.querySelector<HTMLElement>(`td[data-col-id='${id}']`)!
  const show = (table: HTMLTableElement, touched: Set<string>, live: Record<string, number>) =>
    showColumnSizes({
      table,
      live: planColumnSizes(groups, (id) => live[id]),
      saved: plan,
      touched,
      spans: [{ headerId: 'group', leafIds: ['a', 'b'] }],
      leftShiftPx: 48,
      extraWidthPx: 48,
    })

  it('moves the frozen columns after a widened one, widens the group above it and the table', () => {
    const table = page()
    show(table, new Set(), { ...sizes, a: 130 })
    expect(cell(table, 'a').style.width).toBe('130px')
    expect(table.querySelector<HTMLElement>('th[data-col-id="a"]')!.style.width).toBe('130px')
    expect(cell(table, 'a').style.left).toBe('48px')
    expect(cell(table, 'b').style.left).toBe('178px')
    expect(cell(table, 'b').style.width).toBe('')
    expect(table.querySelector<HTMLElement>('[data-header-id="group"]')!.style.width).toBe('190px')
    expect(table.style.width).toBe('428px')
  })

  it('moves the frozen-right columns before a widened one', () => {
    const table = page()
    show(table, new Set(), { ...sizes, e: 100 })
    expect(cell(table, 'd').style.right).toBe('100px')
    expect(cell(table, 'e').style.right).toBe('0px')
  })

  it('puts a column back when the drag returns to where it started', () => {
    const table = page()
    const touched = new Set<string>()
    show(table, touched, { ...sizes, c: 120 })
    show(table, touched, sizes)
    expect(cell(table, 'c').style.width).toBe('80px')
    expect(table.style.width).toBe('398px')
  })

  it('writes nothing when no size differs', () => {
    const table = page()
    show(table, new Set(), sizes)
    expect(table.style.width).toBe('')
    expect(cell(table, 'a').style.left).toBe('')
  })
})
