import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { SpreadsheetTable, type ColumnDef } from './lib'
import { anchorFor, planEditorBox, planEditorPadding } from './editorBox'

type Row = Record<string, unknown>

const CELL_LEFT_PX = 100
const CELL_TOP_PX = 50
const CELL_WIDTH_PX = 120
const CELL_HEIGHT_PX = 40
const FRAME_WIDTH_PX = 600
const GUTTER_WIDTH_PX = 40
const CHAR_PX = 8
const LINE_PX = 20
const BORDER_PX = 2
const TEXT_TOP_PX = 2
const TEXT_BOTTOM_PX = 2
const ROOM_RIGHT_PX = FRAME_WIDTH_PX - CELL_LEFT_PX - CELL_WIDTH_PX
const WIDEST_PX = CELL_WIDTH_PX + ROOM_RIGHT_PX

const columns: ColumnDef<Row>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'unit', header: 'Unit', meta: { type: 'dropdown' } },
  { accessorKey: 'rate', header: 'Rate', meta: { type: 'decimal', decimals: 2 } },
]
const data: Row[] = Array.from({ length: 6 }, (_, index) => ({ name: `Item ${index}`, unit: 'each', rate: index + 0.5 }))

const saved: Array<[object, string, PropertyDescriptor | undefined]> = []
function stub(target: object, name: string, descriptor: PropertyDescriptor): void {
  saved.push([target, name, Object.getOwnPropertyDescriptor(target, name)])
  Object.defineProperty(target, name, { configurable: true, ...descriptor })
}

const pixels = (value: string) => parseFloat(value) || 0
const isFrame = (element: Element) => element.hasAttribute('data-row-drag-scroll')
const innerWidthOf = (field: HTMLElement) => pixels(field.parentElement!.style.width)
const textWidthOf = (field: HTMLTextAreaElement) => Math.max(...field.value.split('\n').map((line) => line.length)) * CHAR_PX

beforeAll(() => {
  const computed = window.getComputedStyle.bind(window)
  stub(window, 'getComputedStyle', {
    value(element: Element, pseudo?: string | null) {
      const style = computed(element, pseudo)
      if (element.tagName !== 'TEXTAREA') return style
      return new Proxy(style, {
        get: (target, key) => (key === 'lineHeight' ? `${LINE_PX}px` : (target as unknown as Record<PropertyKey, unknown>)[key]),
      })
    },
  })
  stub(Element.prototype, 'clientWidth', {
    get(this: HTMLElement) {
      if (this.tagName === 'TEXTAREA') return innerWidthOf(this)
      return isFrame(this) ? FRAME_WIDTH_PX : CELL_WIDTH_PX
    },
  })
  stub(Element.prototype, 'clientHeight', { get: () => CELL_HEIGHT_PX })
  stub(Element.prototype, 'scrollWidth', {
    get(this: HTMLTextAreaElement) {
      return Math.max(innerWidthOf(this), textWidthOf(this))
    },
  })
  stub(Element.prototype, 'scrollHeight', {
    get(this: HTMLTextAreaElement) {
      const wrapped = this.style.whiteSpace === 'pre-wrap'
      const rowsOf = (line: string) => (wrapped ? Math.max(1, Math.ceil((line.length * CHAR_PX) / innerWidthOf(this))) : 1)
      const lines = this.value.split('\n').reduce((total, line) => total + rowsOf(line), 0)
      return lines * LINE_PX + pixels(this.style.paddingTop) + pixels(this.style.paddingBottom)
    },
  })
  stub(Element.prototype, 'getBoundingClientRect', {
    value(this: Element) {
      const frame = isFrame(this)
      const gutter = this.tagName === 'TD' && !this.hasAttribute('data-col-id')
      const left = frame || gutter ? 0 : CELL_LEFT_PX
      const top = frame ? 0 : CELL_TOP_PX
      const width = frame ? FRAME_WIDTH_PX : gutter ? GUTTER_WIDTH_PX : CELL_WIDTH_PX
      return { left, top, width, height: CELL_HEIGHT_PX, right: left + width, bottom: top + CELL_HEIGHT_PX, x: left, y: top, toJSON: () => ({}) }
    },
  })
})

afterAll(() => {
  for (const [target, name, descriptor] of saved.reverse()) {
    if (descriptor) Object.defineProperty(target, name, descriptor)
    else delete (target as Record<string, unknown>)[name]
  }
})

afterEach(cleanup)

const cell = (columnId: string, rowIndex: number) =>
  document.querySelectorAll<HTMLElement>(`tbody td[data-col-id="${columnId}"]`)[rowIndex]
const boxes = () => [...document.querySelectorAll<HTMLElement>('[data-jt="editor"]')]
const shown = (columnId: string, rowIndex: number) => (cell(columnId, rowIndex).querySelector('input') as HTMLInputElement).value
const linesShown = (columnId: string, rowIndex: number) => cell(columnId, rowIndex).querySelector<HTMLElement>('[data-jt="cell-lines"]')
const caretOf = (field: HTMLTextAreaElement) => [field.selectionStart, field.selectionEnd]
const selectedCells = () =>
  [...document.querySelectorAll<HTMLElement>('tbody td[data-col-id]')].filter((td) => td.querySelector('[data-jt="selection"]'))

function open(columnId: string, rowIndex: number): { box: HTMLElement; field: HTMLTextAreaElement } {
  fireEvent.mouseDown(cell(columnId, rowIndex), { button: 0 })
  fireEvent.mouseUp(cell(columnId, rowIndex), { button: 0 })
  fireEvent.doubleClick(cell(columnId, rowIndex))
  const box = cell(columnId, rowIndex).querySelector<HTMLElement>('[data-jt="editor"]')!
  return { box, field: box?.querySelector('textarea') as HTMLTextAreaElement }
}

const type = (field: HTMLTextAreaElement, value: string) => fireEvent.change(field, { target: { value } })

describe('SpreadsheetTable — the box a cell is typed in', () => {
  it('opens one box that covers the whole cell, with the caret in it and no ring of its own', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    expect(boxes().length).toBe(0)
    const { box, field } = open('name', 2)
    expect(boxes().length).toBe(1)
    expect(cell('name', 2).querySelectorAll('input, textarea').length).toBe(1)
    expect(document.activeElement).toBe(field)
    expect(field.value).toBe('Item 2')
    expect(field.style.outline).toContain('none')
    expect(pixels(box.style.left)).toBe(0)
    expect(pixels(box.style.top)).toBe(0)
    expect(pixels(box.style.width)).toBe(CELL_WIDTH_PX)
    expect(pixels(box.style.height)).toBe(CELL_HEIGHT_PX)
    expect(field.style.width).toBe('100%')
    expect(field.style.height).toBe('100%')
  })

  it('puts the caret at the top of the cell, not in the middle of it', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const { box, field } = open('name', 2)
    expect(pixels(field.style.paddingTop)).toBe(TEXT_TOP_PX)
    expect(pixels(field.style.paddingTop)).toBeLessThan((CELL_HEIGHT_PX - 2 * BORDER_PX - LINE_PX) / 2)
    expect(pixels(box.style.height)).toBe(CELL_HEIGHT_PX)
    const number = open('rate', 2)
    expect(pixels(number.field.style.paddingTop)).toBe(TEXT_TOP_PX)
  })

  it('opens with the caret after the text and nothing selected, also the second time', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const first = open('name', 1)
    expect([first.field.selectionStart, first.field.selectionEnd]).toEqual([6, 6])
    type(first.field, 'Hinge')
    fireEvent.keyDown(first.field, { key: 'Enter' })
    const again = open('name', 1)
    expect(again.field.value).toBe('Hinge')
    expect([again.field.selectionStart, again.field.selectionEnd]).toEqual([5, 5])
    fireEvent.keyDown(again.field, { key: 'Escape' })
    const list = open('unit', 1)
    expect([list.field.selectionStart, list.field.selectionEnd]).toEqual([0, 4])
  })

  it('grows to the right while the text is longer than the cell', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const { box, field } = open('name', 1)
    type(field, 'x'.repeat(30))
    const width = pixels(box.style.width)
    expect(width).toBeGreaterThanOrEqual(30 * CHAR_PX)
    expect(width).toBeLessThan(WIDEST_PX)
    expect(pixels(box.style.left)).toBe(0)
    expect(pixels(box.style.height)).toBe(CELL_HEIGHT_PX)
    expect(field.style.whiteSpace).toBe('pre')
    type(field, 'x')
    expect(pixels(box.style.width)).toBe(CELL_WIDTH_PX)
  })

  it('stops at the edge of the table frame and carries on downwards', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const { box, field } = open('name', 1)
    type(field, 'x'.repeat(200))
    expect(pixels(box.style.width)).toBe(WIDEST_PX)
    expect(field.style.whiteSpace).toBe('pre-wrap')
    expect(pixels(box.style.height)).toBeGreaterThanOrEqual(4 * LINE_PX)
    expect(pixels(box.style.top)).toBe(0)
  })

  it('grows a right-aligned cell to the left, no further than the row numbers that stay in place', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const { box, field } = open('rate', 1)
    type(field, '1'.repeat(20))
    const width = pixels(box.style.width)
    expect(width).toBeGreaterThan(CELL_WIDTH_PX)
    expect(pixels(box.style.left)).toBe(CELL_WIDTH_PX - width)
    type(field, '1'.repeat(200))
    expect(pixels(box.style.width)).toBe(CELL_WIDTH_PX + CELL_LEFT_PX - GUTTER_WIDTH_PX)
    expect(pixels(box.style.left)).toBe(GUTTER_WIDTH_PX - CELL_LEFT_PX)
  })

  it('keeps a list cell on one line so its list stays under it', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const { box, field } = open('unit', 1)
    type(field, 'x'.repeat(200))
    expect(pixels(box.style.width)).toBe(WIDEST_PX)
    expect(field.style.whiteSpace).toBe('pre')
    expect(pixels(box.style.height)).toBe(CELL_HEIGHT_PX)
  })

  it('lifts the cell over its neighbours only while it is typed in', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const before = cell('name', 3).style.zIndex
    const { field } = open('name', 3)
    expect(Number(cell('name', 3).style.zIndex)).toBeGreaterThan(Number(cell('unit', 3).style.zIndex))
    fireEvent.keyDown(field, { key: 'Escape' })
    expect(cell('name', 3).style.zIndex).toBe(before)
  })

  it('saves on Enter, removes the box and hands the keys back to the table', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const { field } = open('name', 1)
    type(field, 'Hinge')
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(boxes().length).toBe(0)
    expect(shown('name', 1)).toBe('Hinge')
    expect(selectedCells()).toEqual([cell('name', 2)])
    expect(document.activeElement).not.toBe(document.body)
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
    expect(selectedCells()).toEqual([cell('name', 3)])
  })

  it('drops the edit on Escape', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const { field } = open('name', 1)
    type(field, 'Hinge')
    fireEvent.keyDown(field, { key: 'Escape' })
    expect(boxes().length).toBe(0)
    expect(shown('name', 1)).toBe('Item 1')
  })

  it('starts a new line where the caret is on Ctrl+Enter, Alt+Enter or Cmd+Enter, and keeps typing', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const { box, field } = open('name', 1)
    expect(pixels(box.style.height)).toBe(CELL_HEIGHT_PX)
    field.setSelectionRange(4, 4)
    fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true })
    expect(boxes().length).toBe(1)
    expect(document.activeElement).toBe(field)
    expect(field.value).toBe('Item\n 1')
    expect(caretOf(field)).toEqual([5, 5])
    expect(pixels(box.style.height)).toBe(2 * LINE_PX + TEXT_TOP_PX + TEXT_BOTTOM_PX + 2 * BORDER_PX)
    expect(pixels(box.style.width)).toBe(CELL_WIDTH_PX)
    const twoLines = pixels(box.style.height)
    fireEvent.keyDown(field, { key: 'Enter', altKey: true })
    expect(field.value).toBe('Item\n\n 1')
    expect(caretOf(field)).toEqual([6, 6])
    expect(pixels(box.style.height)).toBe(twoLines + LINE_PX)
    field.setSelectionRange(0, 4)
    fireEvent.keyDown(field, { key: 'Enter', metaKey: true })
    expect(field.value).toBe('\n\n\n 1')
    expect(caretOf(field)).toEqual([1, 1])
  })

  it('shows the lines in the cell once saved, and opens them again where they were', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    expect(linesShown('name', 1)).toBeNull()
    const first = open('name', 1)
    const oneLinePadding = pixels(first.field.style.paddingTop)
    expect(oneLinePadding).toBe(TEXT_TOP_PX)
    type(first.field, 'Soft')
    first.field.setSelectionRange(4, 4)
    fireEvent.keyDown(first.field, { key: 'Enter', ctrlKey: true })
    type(first.field, 'Soft\nclose')
    fireEvent.keyDown(first.field, { key: 'Enter' })
    expect(boxes().length).toBe(0)
    const lines = linesShown('name', 1)!
    expect(lines.textContent).toBe('Soft\nclose')
    expect(lines.style.whiteSpace).toBe('pre')
    expect(cell('name', 1).querySelectorAll('input, textarea').length).toBe(0)
    expect(linesShown('name', 2)).toBeNull()
    const again = open('name', 1)
    expect(again.field.value).toBe('Soft\nclose')
    expect(caretOf(again.field)).toEqual([10, 10])
    expect(pixels(again.field.style.paddingTop)).toBeLessThan(oneLinePadding)
    expect(cell('name', 1).querySelector('[data-jt="editor-rest"]')!.textContent!.split('\n').length).toBe(2)
    type(again.field, 'Soft close')
    fireEvent.keyDown(again.field, { key: 'Enter' })
    expect(linesShown('name', 1)).toBeNull()
    expect(shown('name', 1)).toBe('Soft close')
  })

  it('keeps a pasted line break in a text cell', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const { field } = open('name', 1)
    type(field, 'Soft\r\nclose')
    expect(field.value).toBe('Soft\nclose')
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(linesShown('name', 1)!.textContent).toBe('Soft\nclose')
  })

  it('keeps a number, a list choice and a formula on one line', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const rate = open('rate', 1)
    type(rate.field, '12\n5')
    expect(rate.field.value).toBe('12 5')
    type(rate.field, '125')
    rate.field.setSelectionRange(2, 2)
    fireEvent.keyDown(rate.field, { key: 'Enter', ctrlKey: true })
    expect(boxes().length).toBe(0)
    expect(shown('rate', 1)).toBe('125.00')
    const unit = open('unit', 2)
    type(unit.field, 'ea\nch')
    expect(unit.field.value).toBe('ea ch')
    fireEvent.keyDown(unit.field, { key: 'Escape' })
    const formula = open('name', 3)
    type(formula.field, '=1+\n2')
    expect(formula.field.value).toBe('=1+ 2')
    fireEvent.keyDown(formula.field, { key: 'Enter', ctrlKey: true })
    expect(boxes().length).toBe(0)
    expect(linesShown('name', 3)).toBeNull()
  })

  it('saves when the box loses the caret to something else', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    const { field } = open('name', 1)
    type(field, 'Hinge')
    fireEvent.blur(field)
    expect(boxes().length).toBe(0)
    expect(shown('name', 1)).toBe('Hinge')
  })
})

describe('planEditorBox', () => {
  const base = { cellWidth: 100, roomLeft: 50, roomRight: 300 }

  it('stays the size of the cell while the text fits', () => {
    expect(planEditorBox({ ...base, contentWidth: 100, anchor: 'left' })).toEqual({ width: 100, offsetX: 0, wraps: false })
    expect(planEditorBox({ ...base, contentWidth: 40, anchor: 'right' })).toEqual({ width: 100, offsetX: -0, wraps: false })
  })

  it('grows away from the side the text is aligned to', () => {
    expect(planEditorBox({ ...base, contentWidth: 250, anchor: 'left' })).toEqual({ width: 250, offsetX: 0, wraps: false })
    expect(planEditorBox({ ...base, contentWidth: 130, anchor: 'right' })).toEqual({ width: 130, offsetX: -30, wraps: false })
    expect(planEditorBox({ ...base, contentWidth: 160, anchor: 'center' })).toEqual({ width: 160, offsetX: -30, wraps: false })
  })

  it('stops at the room it has and reports that the text must wrap', () => {
    expect(planEditorBox({ ...base, contentWidth: 900, anchor: 'left' })).toEqual({ width: 400, offsetX: 0, wraps: true })
    expect(planEditorBox({ ...base, contentWidth: 900, anchor: 'right' })).toEqual({ width: 150, offsetX: -50, wraps: true })
    expect(planEditorBox({ ...base, contentWidth: 900, anchor: 'center' })).toEqual({ width: 200, offsetX: -50, wraps: true })
  })

  it('never shrinks below the cell when the cell is partly out of the frame', () => {
    expect(planEditorBox({ cellWidth: 100, roomLeft: -20, roomRight: -60, contentWidth: 500, anchor: 'left' })).toEqual({ width: 100, offsetX: 0, wraps: true })
  })

  it('starts the text at the top of a cell taller than it, and in the middle of a cell with no room to spare', () => {
    expect(planEditorPadding(52, 20, 2, 2)).toEqual({ top: 2, bottom: 2 })
    expect(planEditorPadding(52, 20, 6, 2)).toEqual({ top: 6, bottom: 2 })
    expect(planEditorPadding(22, 20, 6, 2)).toEqual({ top: 1, bottom: 1 })
    expect(planEditorPadding(76, 3 * 20, 2, 2)).toEqual({ top: 2, bottom: 2 })
    expect(planEditorPadding(36, 3 * 20, 2, 2)).toEqual({ top: 0, bottom: 0 })
    for (let innerHeight = 10; innerHeight <= 120; innerHeight += 1) {
      for (const lineHeight of [12, 17.5, 20, 28]) {
        for (const topMost of [0, 2, 6, 14]) {
          const padding = planEditorPadding(innerHeight, lineHeight, topMost, 2)
          expect(padding.top).toBeGreaterThanOrEqual(0)
          expect(padding.top).toBeLessThanOrEqual(topMost)
          expect(padding.bottom).toBeGreaterThanOrEqual(0)
          expect(padding.top + lineHeight + padding.bottom).toBeLessThanOrEqual(Math.max(innerHeight, lineHeight))
          if (innerHeight - lineHeight >= 2 * topMost) expect(padding.top).toBe(topMost)
        }
      }
    }
  })

  it('reads the side from the text alignment', () => {
    expect([anchorFor('right'), anchorFor('end'), anchorFor('center'), anchorFor('left'), anchorFor(undefined)]).toEqual(['right', 'right', 'center', 'left', 'left'])
  })
})
