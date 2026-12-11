import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import { SpreadsheetTable, type ColumnDef } from './lib'

const drawn = vi.hoisted(() => ({ cells: 0, custom: 0 }))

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

const ROWS = 40
const columns: ColumnDef<Row>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'unit', header: 'Unit' },
  { accessorKey: 'rate', header: 'Rate', meta: { type: 'decimal', decimals: 2 } },
  { accessorKey: 'brand', header: 'Brand' },
  {
    accessorKey: 'note',
    header: 'Note',
    cell: (context) => {
      drawn.custom += 1
      return <span>{String(context.getValue())}</span>
    },
  },
]
const DEFAULT_CELLS = ROWS * (columns.length - 1)
const data: Row[] = Array.from({ length: ROWS }, (_, index) => ({
  name: `Item ${index}`,
  unit: 'each',
  rate: index + 0.5,
  brand: 'Any',
  note: `Note ${index}`,
}))

const cell = (columnId: string, rowIndex: number) => document.querySelectorAll<HTMLElement>(`td[data-col-id="${columnId}"]`)[rowIndex]
const editing = (target: HTMLElement) => !(target.querySelector('input, textarea') as HTMLInputElement).readOnly
const decorated = () => [...document.querySelectorAll<HTMLElement>('td[data-col-id]')].filter((td) => td.querySelector('[data-jt="selection"]')).length

function press(target: HTMLElement): void {
  fireEvent.mouseDown(target, { button: 0 })
  fireEvent.mouseUp(target, { button: 0 })
}

function reset(): void {
  drawn.cells = 0
  drawn.custom = 0
}

describe('SpreadsheetTable — what redraws when the selection moves', () => {
  it('draws every cell once to start with', () => {
    reset()
    render(<SpreadsheetTable columns={columns} data={data} />)
    expect(drawn.cells).toBeGreaterThanOrEqual(DEFAULT_CELLS)
    expect(drawn.custom).toBeGreaterThanOrEqual(ROWS)
  })

  it('selecting a cell redraws no other cell', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    press(cell('name', 3))
    reset()
    press(cell('rate', 20))
    expect(decorated()).toBe(1)
    expect(cell('rate', 20).querySelector('[data-jt="selection"]')).toBeTruthy()
    expect(drawn.cells).toBe(0)
    expect(drawn.custom).toBe(0)
  })

  it('dragging across cells redraws none of them and outlines exactly the range', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    fireEvent.mouseDown(cell('name', 2), { button: 0 })
    reset()
    for (let row = 3; row <= 9; row += 1) fireEvent.mouseEnter(cell('unit', row))
    fireEvent.mouseUp(cell('unit', 9), { button: 0 })
    expect(decorated()).toBe(8 * 2)
    expect(drawn.cells).toBe(0)
    expect(drawn.custom).toBe(0)
  })

  it('opening a cell redraws that cell only', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    press(cell('unit', 5))
    reset()
    fireEvent.doubleClick(cell('unit', 5))
    expect(editing(cell('unit', 5))).toBe(true)
    expect(drawn.cells).toBeGreaterThan(0)
    expect(drawn.cells).toBeLessThanOrEqual(4)
    expect(drawn.custom).toBe(0)
  })

  it('a committed edit still shows in its cell', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    fireEvent.doubleClick(cell('brand', 7))
    const input = cell('brand', 7).querySelector('input, textarea') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'Hettich' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect((cell('brand', 7).querySelector('input, textarea') as HTMLInputElement).value).toBe('Hettich')
    expect(editing(cell('brand', 7))).toBe(false)
  })
})
