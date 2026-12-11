import { describe, expect, it } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import { SpreadsheetTable, type ColumnDef } from './lib'

type Row = Record<string, unknown>

const columns: ColumnDef<Row>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'unit', header: 'Unit', meta: { type: 'dropdown' } },
]
const data = [
  { name: 'Ada', unit: 'each' },
  { name: 'Alan', unit: 'pair' },
]

const cell = (columnId: string, rowIndex: number) => document.querySelectorAll<HTMLElement>(`td[data-col-id="${columnId}"]`)[rowIndex]
const editing = (target: HTMLElement) => !(target.querySelector('input, textarea') as HTMLInputElement).readOnly
const at = (clientX: number, clientY: number) => [{ clientX, clientY, identifier: 1 }]

function tap(target: HTMLElement, from = at(50, 50), to = from): void {
  fireEvent.touchStart(target, { touches: from, changedTouches: from })
  fireEvent.touchEnd(target, { touches: [], changedTouches: to })
  fireEvent.mouseDown(target)
  fireEvent.mouseUp(target)
  fireEvent.click(target)
}

describe('SpreadsheetTable — opening a cell by touch', () => {
  it('the first tap selects, a second tap on the same cell opens it', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    tap(cell('name', 0))
    expect(editing(cell('name', 0))).toBe(false)
    tap(cell('name', 0))
    expect(editing(cell('name', 0))).toBe(true)
  })

  it('opens a dropdown cell with its list', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    tap(cell('unit', 1))
    expect(document.querySelector('[data-jt="dropdown-list"]')).toBeNull()
    tap(cell('unit', 1))
    expect(document.querySelector('[data-jt="dropdown-list"]')).toBeTruthy()
  })

  it('a tap on a different cell only moves the selection', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    tap(cell('name', 0))
    tap(cell('name', 1))
    expect(editing(cell('name', 0))).toBe(false)
    expect(editing(cell('name', 1))).toBe(false)
  })

  it('a finger that slid is a scroll, not a tap', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    tap(cell('name', 0))
    tap(cell('name', 0), at(50, 50), at(50, 90))
    expect(editing(cell('name', 0))).toBe(false)
  })

  it('does not open a cell of a read-only table', () => {
    render(<SpreadsheetTable readOnly columns={columns} data={data} />)
    tap(cell('name', 0))
    tap(cell('name', 0))
    expect(editing(cell('name', 0))).toBe(false)
  })
})
