import { afterEach, describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import type { ColumnDef } from '@tanstack/react-table'
import { ListTable } from './ListTable'
import { SpreadsheetTable, type ColumnDef as SheetColumnDef } from '../lib'
import { fakeScroller, fakeScrollTop, touch } from '../test/scroller'

type Row = { name: string }
const columns: ColumnDef<Row, any>[] = [{ accessorKey: 'name', header: 'Name' }]
const data = [{ name: 'Ada' }]
const sheetColumns: SheetColumnDef<Record<string, unknown>>[] = [{ accessorKey: 'name', header: 'Name' }]

function listScroller(props: { disableOneWayTouchScroll?: boolean } = {}) {
  const { container } = render(<ListTable columns={columns} data={data} {...props} />)
  const el = container.querySelector('.jtl-scroll') as HTMLElement
  fakeScroller(el, 1000, 400)
  fakeScrollTop(el)
  return el
}

afterEach(() => vi.restoreAllMocks())

describe('one-way touch scroll', () => {
  it('lets the browser scroll up and down only, by touch', () => {
    expect(listScroller().style.touchAction).toBe('pan-y pinch-zoom')
  })

  it('moves the table sideways under a finger that starts sideways, and never up or down', () => {
    const el = listScroller()
    const cell = el.querySelector('td') as HTMLElement
    touch(cell, 'touchstart', 200, 300)
    expect(touch(cell, 'touchmove', 190, 299).defaultPrevented).toBe(true)
    expect(el.scrollLeft).toBe(0)
    expect(touch(cell, 'touchmove', 150, 260).defaultPrevented).toBe(true)
    expect(el.scrollLeft).toBe(40)
    expect(el.scrollTop).toBe(0)
    touch(cell, 'touchmove', 170, 200)
    expect(el.scrollLeft).toBe(20)
    expect(el.scrollTop).toBe(0)
  })

  it('leaves a finger that starts up or down to the browser for the whole drag', () => {
    const el = listScroller()
    touch(el, 'touchstart', 200, 300, { at: 0 })
    expect(touch(el, 'touchmove', 196, 250, { at: 10 }).defaultPrevented).toBe(false)
    expect(touch(el, 'touchmove', 190, 200, { cancelable: false, at: 20 }).defaultPrevented).toBe(false)
    expect(touch(el, 'touchmove', 60, 195, { at: 30 }).defaultPrevented).toBe(false)
    expect(el.scrollLeft).toBe(0)
    expect(el.scrollTop).toBe(0)
  })

  it('scrolls up and down by hand when the browser has not taken a long up-down drag', () => {
    const el = listScroller()
    touch(el, 'touchstart', 200, 300, { at: 0 })
    expect(touch(el, 'touchmove', 200, 250, { at: 10 }).defaultPrevented).toBe(false)
    expect(touch(el, 'touchmove', 200, 240, { at: 140 }).defaultPrevented).toBe(true)
    touch(el, 'touchmove', 190, 200, { at: 150 })
    expect(el.scrollTop).toBe(40)
    expect(el.scrollLeft).toBe(0)
  })

  it('leaves alone a drag that starts on a part that handles its own touch', () => {
    const el = listScroller()
    const cell = el.querySelector('td') as HTMLElement
    const real = window.getComputedStyle.bind(window)
    vi.spyOn(window, 'getComputedStyle').mockImplementation((node, pseudo) =>
      node === cell ? ({ touchAction: 'none' } as CSSStyleDeclaration) : real(node, pseudo),
    )
    touch(cell, 'touchstart', 200, 300)
    expect(touch(cell, 'touchmove', 150, 299).defaultPrevented).toBe(false)
    expect(el.scrollLeft).toBe(0)
  })

  it('leaves a two-finger gesture alone', () => {
    const el = listScroller()
    touch(el, 'touchstart', 200, 300)
    const pinch = new Event('touchmove', { bubbles: true, cancelable: true })
    Object.defineProperty(pinch, 'touches', { value: [{ clientX: 150, clientY: 300 }, { clientX: 260, clientY: 300 }] })
    el.dispatchEvent(pinch)
    expect(pinch.defaultPrevented).toBe(false)
    expect(touch(el, 'touchmove', 100, 300).defaultPrevented).toBe(false)
    expect(el.scrollLeft).toBe(0)
  })

  it('does nothing when switched off', () => {
    const el = listScroller({ disableOneWayTouchScroll: true })
    expect(el.style.touchAction).not.toBe('pan-y pinch-zoom')
    touch(el, 'touchstart', 200, 300)
    expect(touch(el, 'touchmove', 150, 299).defaultPrevented).toBe(false)
    expect(el.scrollLeft).toBe(0)
  })

  it('works on the spreadsheet grid too', () => {
    const { container } = render(<SpreadsheetTable columns={sheetColumns} data={data} />)
    const grid = container.querySelector('[data-row-drag-scroll]') as HTMLElement
    fakeScroller(grid, 2000, 500)
    fakeScrollTop(grid)
    expect(grid.style.touchAction).toBe('pan-y pinch-zoom')
    touch(grid, 'touchstart', 300, 300)
    touch(grid, 'touchmove', 290, 300)
    expect(touch(grid, 'touchmove', 200, 280).defaultPrevented).toBe(true)
    expect(grid.scrollLeft).toBe(90)
    expect(grid.scrollTop).toBe(0)
  })
})
