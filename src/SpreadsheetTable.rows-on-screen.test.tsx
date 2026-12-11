import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { act, fireEvent, render } from '@testing-library/react'
import { SpreadsheetTable, type ColumnDef } from './lib'

type Row = Record<string, unknown>

const ROWS = 300
const VIEW_PX = 600
const CONTENT_PX = 1_000_000
const MOST_DRAWN = 60
const columns: ColumnDef<Row>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'unit', header: 'Unit' },
  { accessorKey: 'rate', header: 'Rate', meta: { type: 'decimal', decimals: 2 } },
]
const data: Row[] = Array.from({ length: ROWS }, (_, index) => ({ name: `Item ${index}`, unit: 'each', rate: index + 0.5 }))

const saved: Array<[object, string, PropertyDescriptor | undefined]> = []
function stub(target: object, name: string, descriptor: PropertyDescriptor): void {
  saved.push([target, name, Object.getOwnPropertyDescriptor(target, name)])
  Object.defineProperty(target, name, { configurable: true, ...descriptor })
}

beforeAll(() => {
  stub(HTMLElement.prototype, 'offsetHeight', {
    get(this: HTMLElement) {
      return this.tagName === 'TR' ? parseFloat(this.style.height) : VIEW_PX
    },
  })
  stub(HTMLElement.prototype, 'offsetWidth', { get: () => 1000 })
  stub(Element.prototype, 'clientHeight', { get: () => VIEW_PX })
  stub(Element.prototype, 'clientWidth', { get: () => 1000 })
  stub(Element.prototype, 'scrollHeight', { get: () => CONTENT_PX })
  stub(Element.prototype, 'getBoundingClientRect', {
    value(this: Element) {
      const top = -(this.closest('table')?.parentElement?.scrollTop ?? 0)
      return { top, bottom: top, left: 0, right: 0, width: 0, height: 0, x: 0, y: top, toJSON: () => ({}) }
    },
  })
  stub(Element.prototype, 'scrollTo', {
    value(this: Element, options: ScrollToOptions) {
      this.scrollTop = options.top ?? 0
      fireEvent.scroll(this)
    },
  })
})

afterAll(() => {
  for (const [target, name, descriptor] of saved.reverse()) {
    if (descriptor) Object.defineProperty(target, name, descriptor)
    else delete (target as Record<string, unknown>)[name]
  }
})

const bodyRows = () => [...document.querySelectorAll<HTMLTableRowElement>('tbody tr[data-data-index]')]
const drawnNames = () => bodyRows().map((row) => (row.querySelector('td[data-col-id="name"] input') as HTMLInputElement).value)
const cellOf = (columnId: string, name: string) =>
  bodyRows()
    .find((row) => (row.querySelector('td[data-col-id="name"] input') as HTMLInputElement).value === name)
    ?.querySelector<HTMLElement>(`td[data-col-id="${columnId}"]`) ?? null
const rowPx = () => parseFloat(bodyRows()[0].style.height)
const scroller = () => document.querySelector('table')!.parentElement as HTMLElement
const gapHeights = () => [...document.querySelectorAll<HTMLElement>('tr[data-jt="rows-gap"]')].map((row) => parseFloat(row.style.height))

async function scrollTo(top: number): Promise<void> {
  await act(async () => {
    scroller().scrollTop = top
    fireEvent.scroll(scroller())
  })
}

function press(target: HTMLElement): void {
  fireEvent.mouseDown(target, { button: 0 })
  fireEvent.mouseUp(target, { button: 0 })
}

describe('SpreadsheetTable — only the rows on screen are drawn', () => {
  it('draws every row unless asked to draw only what shows', () => {
    render(<SpreadsheetTable columns={columns} data={data} />)
    expect(bodyRows().length).toBe(ROWS)
    expect(gapHeights()).toEqual([])
  })

  it('draws a screenful and leaves room for the rest', () => {
    render(<SpreadsheetTable columns={columns} data={data} virtualRows />)
    const drawn = bodyRows().length
    expect(drawn).toBeGreaterThan(VIEW_PX / rowPx() - 1)
    expect(drawn).toBeLessThan(MOST_DRAWN)
    expect(drawnNames()[0]).toBe('Item 0')
    expect(gapHeights().reduce((sum, height) => sum + height, 0) + drawn * rowPx()).toBe(ROWS * rowPx())
  })

  it('draws the rows scrolled to, in order, and drops the ones left behind', async () => {
    render(<SpreadsheetTable columns={columns} data={data} virtualRows />)
    await scrollTo(150 * rowPx())
    const names = drawnNames()
    expect(names.length).toBeLessThan(MOST_DRAWN)
    expect(names).toContain('Item 150')
    expect(names).toContain('Item 160')
    expect(names).not.toContain('Item 0')
    const numbers = names.map((name) => Number(name.slice(5)))
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b))
    expect(gapHeights()[0]).toBe(numbers[0] * rowPx())
    expect(gapHeights().reduce((sum, height) => sum + height, 0) + names.length * rowPx()).toBe(ROWS * rowPx())
  })

  it('keeps the selection on its row after scrolling away and back', async () => {
    render(<SpreadsheetTable columns={columns} data={data} virtualRows />)
    press(cellOf('unit', 'Item 3')!)
    await scrollTo(200 * rowPx())
    expect(cellOf('unit', 'Item 3')).toBeNull()
    expect(document.querySelectorAll('[data-jt="selection"]').length).toBe(0)
    await scrollTo(0)
    expect(cellOf('unit', 'Item 3')!.querySelector('[data-jt="selection"]')).toBeTruthy()
    expect(document.querySelectorAll('[data-jt="selection"]').length).toBe(1)
  })

  it('follows the arrow keys to rows that were not drawn', async () => {
    render(<SpreadsheetTable columns={columns} data={data} virtualRows />)
    press(cellOf('unit', 'Item 2')!)
    for (let step = 0; step < 100; step += 1) {
      await act(async () => {
        fireEvent.keyDown(document.activeElement ?? document.body, { key: 'ArrowDown' })
      })
    }
    expect(scroller().scrollTop).toBeGreaterThan(0)
    expect(cellOf('unit', 'Item 102')!.querySelector('[data-jt="selection"]')).toBeTruthy()
  })

  it('keeps what is being typed when its row is scrolled off screen', async () => {
    render(<SpreadsheetTable columns={columns} data={data} virtualRows />)
    fireEvent.doubleClick(cellOf('unit', 'Item 4')!)
    const input = cellOf('unit', 'Item 4')!.querySelector('input, textarea') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'running ft' } })
    await scrollTo(200 * rowPx())
    expect(drawnNames()).toContain('Item 200')
    expect(bodyRows().length).toBeLessThan(MOST_DRAWN)
    const kept = cellOf('unit', 'Item 4')!.querySelector('input, textarea') as HTMLInputElement
    expect(kept).toBe(input)
    expect(kept.value).toBe('running ft')
    expect(gapHeights().reduce((sum, height) => sum + height, 0) + bodyRows().length * rowPx()).toBe(ROWS * rowPx())
    fireEvent.keyDown(kept, { key: 'Enter' })
    await scrollTo(0)
    expect((cellOf('unit', 'Item 4')!.querySelector('input, textarea') as HTMLInputElement).value).toBe('running ft')
  })
})
