import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { SpreadsheetTable, type ColumnDef, type DropdownSettings } from '../lib'

type Row = Record<string, unknown>

const data = (): Row[] => [
  { name: 'Plywood — BWR', unit: 'sq ft', section: 'Boards' },
  { name: 'Plywood — Gurjan', unit: 'sq ft', section: 'Boards' },
  { name: 'Soft-close hinge', unit: 'each', section: 'Hardware' },
  { name: 'Edge band', unit: 'running ft', section: 'Edging' },
]

const columnsWith = (dropdown?: DropdownSettings): ColumnDef<Row>[] => [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'unit', header: 'Unit', meta: { type: 'dropdown', dropdown } },
  { accessorKey: 'section', header: 'Section' },
]

const unitCell = (rowIndex: number) => document.querySelectorAll<HTMLElement>('td[data-col-id="unit"]')[rowIndex]
const options = () => Array.from(document.querySelectorAll('[data-jt="dropdown-option"]')).map((node) => node.textContent)
const addRow = () => document.querySelector('[data-jt="dropdown-add"]')
const list = () => document.querySelector<HTMLElement>('[data-jt="dropdown-list"]')

function open(rowIndex: number): HTMLInputElement {
  fireEvent.mouseDown(unitCell(rowIndex))
  fireEvent.doubleClick(unitCell(rowIndex))
  return unitCell(rowIndex).querySelector('input, textarea') as HTMLInputElement
}

const type = (input: HTMLInputElement, value: string) => fireEvent.change(input, { target: { value } })

afterEach(() => vi.useRealTimers())

describe('dropdown cell', () => {
  it('opens with every value of the column, once each, and the current one highlighted', () => {
    render(<SpreadsheetTable columns={columnsWith()} data={data()} />)
    expect(list()).toBeNull()
    const input = open(2)
    expect(options()).toEqual(['sq ft', 'each', 'running ft'])
    expect(document.querySelector('[aria-selected="true"]')?.textContent).toBe('each')
    expect(input.getAttribute('role')).toBe('combobox')
    expect(addRow()).toBeNull()
  })

  it('opens with the whole text selected, so typing replaces it', () => {
    render(<SpreadsheetTable columns={columnsWith()} data={data()} />)
    const input = open(3)
    expect(input.value).toBe('running ft')
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 'running ft'.length])
    type(input, 'runn')
    fireEvent.keyDown(input, { key: 'Escape' })
    const again = open(3)
    expect(again.value).toBe('running ft')
    expect([again.selectionStart, again.selectionEnd]).toEqual([0, 'running ft'.length])
  })

  it('narrows as you type and Enter takes the best match', () => {
    const onCellChange = vi.fn()
    render(<SpreadsheetTable columns={columnsWith()} data={data()} onCellChange={onCellChange} />)
    const input = open(0)
    type(input, 'rnng')
    expect(options()).toEqual(['running ft'])
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onCellChange).toHaveBeenCalledWith(0, 'unit', 'running ft')
    expect(list()).toBeNull()
  })

  it('offers typed text that is not in the list as a new entry, and lists it for the next cell', () => {
    const onCellChange = vi.fn()
    const onOptionAdded = vi.fn()
    render(<SpreadsheetTable columns={columnsWith({ onOptionAdded })} data={data()} onCellChange={onCellChange} />)
    const input = open(0)
    type(input, 'sheet')
    expect(options()).toEqual([])
    expect(addRow()?.textContent).toBe('Add “sheet”')
    fireEvent.click(addRow() as Element)
    expect(onCellChange).toHaveBeenCalledWith(0, 'unit', 'sheet')
    expect(onOptionAdded).toHaveBeenCalledWith('sheet', 'unit')
    open(1)
    expect(options()).toEqual(['sheet', 'sq ft', 'each', 'running ft'])
  })

  it('does not offer a near-duplicate as new, and stores the existing spelling', () => {
    const onCellChange = vi.fn()
    render(<SpreadsheetTable columns={columnsWith()} data={data()} onCellChange={onCellChange} />)
    const input = open(2)
    type(input, 'SQ  FT')
    expect(addRow()).toBeNull()
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onCellChange).toHaveBeenCalledWith(2, 'unit', 'sq ft')
  })

  it('moves the highlight with the arrow keys and picks with a click', () => {
    const onCellChange = vi.fn()
    render(<SpreadsheetTable columns={columnsWith()} data={data()} onCellChange={onCellChange} />)
    const input = open(0)
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(document.querySelector('[aria-selected="true"]')?.textContent).toBe('running ft')
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onCellChange).toHaveBeenCalledWith(0, 'unit', 'each')
    open(1)
    fireEvent.click(document.querySelectorAll('[data-jt="dropdown-option"]')[2])
    expect(onCellChange).toHaveBeenCalledWith(1, 'unit', 'running ft')
  })

  it('Escape leaves the cell as it was', () => {
    const onCellChange = vi.fn()
    render(<SpreadsheetTable columns={columnsWith()} data={data()} onCellChange={onCellChange} />)
    const input = open(0)
    type(input, 'each')
    fireEvent.keyDown(input, { key: 'Escape' })
    expect(list()).toBeNull()
    expect(onCellChange).not.toHaveBeenCalled()
  })

  it('with new entries switched off, refuses text that is not in the list', () => {
    const onCellChange = vi.fn()
    render(<SpreadsheetTable columns={columnsWith({ allowNew: false })} data={data()} onCellChange={onCellChange} />)
    const input = open(0)
    type(input, 'sheet')
    expect(addRow()).toBeNull()
    expect(document.querySelector('[data-jt="dropdown-empty"]')).toBeTruthy()
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onCellChange).not.toHaveBeenCalled()
  })

  it('uses the list a page hands over, alone or with the column values', () => {
    const { unmount } = render(<SpreadsheetTable columns={columnsWith({ options: ['sheet', 'each'] })} data={data()} />)
    open(0)
    expect(options()).toEqual(['sheet', 'each', 'sq ft', 'running ft'])
    unmount()
    render(<SpreadsheetTable columns={columnsWith({ options: ['sheet', 'each'], optionsFromColumn: false })} data={data()} />)
    open(0)
    expect(options()).toEqual(['sheet', 'each'])
  })

  it('searches the columns named beside it and shows what matched there', () => {
    render(<SpreadsheetTable columns={columnsWith({ searchColumns: ['section'] })} data={data()} />)
    const input = open(0)
    type(input, 'hardware')
    expect(document.querySelectorAll('[data-jt="dropdown-option"]')).toHaveLength(1)
    expect(document.querySelector('[data-jt="dropdown-option"]')?.textContent).toBe('eachHardware')
  })

  it('waits the configured time after the last keystroke before searching', () => {
    vi.useFakeTimers()
    render(<SpreadsheetTable columns={columnsWith({ searchDelayMs: 300 })} data={data()} />)
    const input = open(0)
    type(input, 'each')
    expect(options()).toEqual(['sq ft', 'each', 'running ft'])
    act(() => void vi.advanceTimersByTime(299))
    expect(options()).toEqual(['sq ft', 'each', 'running ft'])
    act(() => void vi.advanceTimersByTime(1))
    expect(options()).toEqual(['each'])
  })

  it('Enter during the wait still takes the best match for what was typed', () => {
    vi.useFakeTimers()
    const onCellChange = vi.fn()
    render(<SpreadsheetTable columns={columnsWith({ searchDelayMs: 300 })} data={data()} onCellChange={onCellChange} />)
    const input = open(0)
    type(input, 'runn')
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onCellChange).toHaveBeenCalledWith(0, 'unit', 'running ft')
  })

  it('applies the width, classes and styles a page sets on the input and the list', () => {
    const settings: DropdownSettings = {
      inputClassName: 'my-input',
      inputStyle: { border: '2px solid rgb(255, 0, 0)', fontFamily: 'serif' },
      listClassName: 'my-list',
      listStyle: { fontSize: '18px' },
      optionClassName: 'my-option',
      listWidth: 320,
      listMaxHeight: 200,
    }
    render(<SpreadsheetTable columns={columnsWith(settings)} data={data()} />)
    const input = open(0)
    expect(input.className).toContain('my-input')
    expect(input.style.border).toBe('2px solid rgb(255, 0, 0)')
    expect(input.style.fontFamily).toBe('serif')
    expect(list()?.className).toContain('my-list')
    expect(list()?.style.fontSize).toBe('18px')
    expect(list()?.style.width).toBe('320px')
    expect(parseFloat(list()?.style.maxHeight ?? '0')).toBeLessThanOrEqual(200)
    expect(document.querySelector('[data-jt="dropdown-option"]')?.className).toContain('my-option')
    fireEvent.keyDown(input, { key: 'Escape' })
    expect(unitCell(0).querySelectorAll('input, textarea').length).toBe(1)
    expect(unitCell(0).querySelector('input, textarea')!.className).not.toContain('my-input')
  })

  it('leaves a formula alone', () => {
    render(<SpreadsheetTable columns={columnsWith()} data={data()} />)
    const input = open(0)
    type(input, '=A1')
    expect(list()).toBeNull()
    expect(screen.queryByRole('listbox')).toBeNull()
  })
})
