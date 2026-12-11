import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { SpreadsheetTable, type ColumnDef } from './lib'

type Row = Record<string, unknown>

const columns: ColumnDef<Row>[] = [{ accessorKey: 'name', header: 'Name' }]
const data = [{ name: 'Ada' }]

describe('SpreadsheetTable — hideControls', () => {
  it('hides the controls above the grid when the host says so, and brings the same ones back', () => {
    const { container, rerender } = render(<SpreadsheetTable columns={columns} data={data} />)
    const controls = () => container.querySelector('[data-jt="controls"]') as HTMLElement
    const grid = () => container.querySelector('[data-row-drag-scroll]')
    expect(controls().hidden).toBe(false)
    const search = controls().querySelector('input')
    expect(search).toBeTruthy()
    expect(controls().contains(grid())).toBe(false)

    rerender(<SpreadsheetTable columns={columns} data={data} hideControls />)
    expect(controls().hidden).toBe(true)
    expect(grid()).toBeTruthy()

    rerender(<SpreadsheetTable columns={columns} data={data} hideControls={false} />)
    expect(controls().hidden).toBe(false)
    expect(controls().querySelector('input')).toBe(search)
  })
})
