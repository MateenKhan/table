import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { SpreadsheetTable, type ColumnDef } from './lib'
import { columnTypeOverrides } from './columnTypeOverrides'

type Row = Record<string, unknown>

const columns: ColumnDef<Row>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'maker', header: 'Maker' },
  { accessorKey: 'rate', header: 'Rate', meta: { type: 'decimal', decimals: 2 } },
]
const data: Row[] = Array.from({ length: 4 }, (_, index) => ({ name: `Item ${index}`, maker: `${index + 1}`, rate: index + 0.5 }))

afterEach(() => {
  cleanup()
  columnTypeOverrides.restore(null)
})

const letterCell = (columnId: string) => document.querySelector<HTMLElement>(`thead th[data-col-id="${columnId}"]`)!
const cell = (columnId: string, rowIndex: number) =>
  document.querySelectorAll<HTMLElement>(`tbody td[data-col-id="${columnId}"]`)[rowIndex]
const menuButtons = () => [...document.querySelectorAll<HTMLElement>('[data-jt="column-menu"]')]
const menu = () => document.querySelector<HTMLElement>('[role="menu"]')
const shownAlign = (columnId: string) => (cell(columnId, 0).querySelector('input') as HTMLInputElement).style.textAlign

function selectColumn(columnId: string): void {
  fireEvent.click(letterCell(columnId))
}

function pickType(label: string): void {
  const typeRow = menu()!.querySelector<HTMLElement>('[role="group"][aria-label="Column type"]')!
  fireEvent.click(typeRow.querySelector<HTMLElement>('button[aria-haspopup="listbox"]')!)
  const options = [...document.querySelectorAll<HTMLElement>('[role="listbox"] [role="option"]')]
  fireEvent.click(options.find((option) => option.textContent?.trim() === label)!)
}

describe('SpreadsheetTable — the column menu on a selected column', () => {
  it('shows one arrow, on the letter of the selected column only', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    expect(menuButtons().length).toBe(0)
    selectColumn('maker')
    expect(menuButtons().length).toBe(1)
    expect(letterCell('maker').contains(menuButtons()[0])).toBe(true)
    expect(menuButtons()[0].getAttribute('aria-label')).toBe('Column options')
    selectColumn('rate')
    expect(menuButtons().length).toBe(1)
    expect(letterCell('rate').contains(menuButtons()[0])).toBe(true)
    fireEvent.mouseDown(cell('name', 1), { button: 0 })
    fireEvent.mouseUp(cell('name', 1), { button: 0 })
    expect(menuButtons().length).toBe(0)
  })

  it('opens the column menu with the type choice, keeps the column selected, and closes on a second press', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    selectColumn('maker')
    expect(menu()).toBeNull()
    fireEvent.click(menuButtons()[0])
    expect(menu()).not.toBeNull()
    expect(menu()!.querySelector('[role="group"][aria-label="Column type"] button[aria-haspopup="listbox"]')).not.toBeNull()
    expect(menuButtons().length).toBe(1)
    expect(letterCell('maker').contains(menuButtons()[0])).toBe(true)
    expect(menuButtons()[0].getAttribute('aria-expanded')).toBe('true')
    fireEvent.pointerDown(menuButtons()[0])
    expect(menu()).not.toBeNull()
    fireEvent.click(menuButtons()[0])
    expect(menu()).toBeNull()
    fireEvent.click(menuButtons()[0])
    fireEvent.pointerDown(cell('name', 1))
    expect(menu()).toBeNull()
  })

  it('changes the type of that column only, also while the tools above the table are hidden', () => {
    render(<SpreadsheetTable columns={columns} data={data} hideControls />)
    expect(shownAlign('maker')).not.toBe('right')
    selectColumn('maker')
    fireEvent.click(menuButtons()[0])
    pickType('Number')
    expect(shownAlign('maker')).toBe('right')
    expect(shownAlign('name')).not.toBe('right')
    expect(columnTypeOverrides.get('maker')).toBe('number')
    expect(columnTypeOverrides.get('name')).toBeFalsy()
  })

  it('opens the type list in front of the menu it was opened from', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    selectColumn('maker')
    fireEvent.click(menuButtons()[0])
    fireEvent.click(menu()!.querySelector<HTMLElement>('[role="group"][aria-label="Column type"] button[aria-haspopup="listbox"]')!)
    const layerOf = (element: Element) => Number(/z-\[(\d+)\]/.exec(element.className)![1])
    expect(layerOf(document.querySelector('[role="listbox"]')!)).toBeGreaterThan(layerOf(menu()!))
  })

  it('writes the whole label of the type row in the menu', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    selectColumn('maker')
    fireEvent.click(menuButtons()[0])
    const typeRow = menu()!.querySelector<HTMLElement>('[role="group"][aria-label="Column type"]')!
    const texts = [...typeRow.querySelectorAll('span')].map((span) => span.textContent?.trim().toLowerCase())
    expect(texts.filter((text) => text === 'column type').length).toBe(1)
    expect(texts.filter((text) => text === 'type').length).toBe(0)
  })
})
