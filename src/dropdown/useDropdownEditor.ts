import * as React from 'react'
import type { RowData } from '@tanstack/react-table'
import type { Table } from '../list/tanstack'
import type { DropdownSettings } from '../columnTypes'
import { existingOption, searchOptions, type DropdownOption, type RankedOption } from './optionSearch'

export type DropdownRow = { kind: 'option'; option: RankedOption } | { kind: 'add'; value: string }

const SEARCH_AT_ONCE_UP_TO = 2000
const LARGE_LIST_DELAY_MS = 150
const RELATED_KEPT = 6
const RELATED_JOINER = ' · '
const NONE = -1

const textOf = (value: unknown): string => (value === null || value === undefined ? '' : String(value).trim())

export function columnOptions<T extends RowData>(table: Table<T>, columnId: string, settings?: DropdownSettings): DropdownOption[] {
  const related = new Map<string, Set<string>>()
  for (const value of settings?.options ?? []) if (textOf(value)) related.set(textOf(value), new Set())
  if (settings?.optionsFromColumn !== false) {
    const beside = settings?.searchColumns ?? []
    for (const row of table.getCoreRowModel().rows) {
      const value = textOf(row.getValue(columnId))
      if (!value) continue
      const kept = related.get(value) ?? new Set<string>()
      related.set(value, kept)
      for (const other of beside) {
        const text = textOf(row.getValue(other))
        if (text && kept.size < RELATED_KEPT) kept.add(text)
      }
    }
  }
  return Array.from(related, ([value, kept]) => (kept.size ? { value, related: Array.from(kept).join(RELATED_JOINER) } : { value }))
}

function rowsFor(query: string, options: DropdownOption[], settings?: DropdownSettings): DropdownRow[] {
  const rows: DropdownRow[] = searchOptions(query, options, settings?.search).map((option) => ({ kind: 'option', option }))
  const typed = query.trim()
  if (typed && settings?.allowNew !== false && !existingOption(typed, options)) rows.push({ kind: 'add', value: typed })
  return rows
}

const valueOf = (row: DropdownRow | undefined): string | null => (row ? (row.kind === 'add' ? row.value : row.option.value) : null)

export function searchDelayFor(optionCount: number, settings?: DropdownSettings): number {
  return Math.max(0, settings?.searchDelayMs ?? (optionCount > SEARCH_AT_ONCE_UP_TO ? LARGE_LIST_DELAY_MS : 0))
}

type DropdownEditorInput = {
  active: boolean
  draft: string
  touched: boolean
  options: DropdownOption[]
  columnId: string
  settings?: DropdownSettings
}

export function useDropdownEditor({ active, draft, touched, options, columnId, settings }: DropdownEditorInput) {
  const query = active && touched ? draft : ''
  const delay = searchDelayFor(options.length, settings)
  const [settled, setSettled] = React.useState(query)
  React.useEffect(() => {
    if (delay <= 0 || query === settled) return undefined
    const timer = setTimeout(() => setSettled(query), delay)
    return () => clearTimeout(timer)
  }, [query, settled, delay])
  const shown = delay > 0 ? settled : query

  const rows = React.useMemo(() => (active ? rowsFor(shown, options, settings) : []), [active, shown, options, settings])
  const startIndex = React.useMemo(() => {
    if (!touched) return rows.findIndex((row) => row.kind === 'option' && row.option.value === draft.trim())
    return shown.trim() && rows.length ? 0 : NONE
  }, [touched, rows, shown, draft])

  const [moved, setMoved] = React.useState<number | null>(null)
  React.useEffect(() => setMoved(null), [shown, touched, active])
  const activeIndex = moved ?? startIndex

  const move = (delta: number): void => {
    if (!rows.length) return
    const from = activeIndex === NONE ? (delta > 0 ? NONE : rows.length) : activeIndex
    setMoved(Math.min(rows.length - 1, Math.max(0, from + delta)))
  }

  const highlighted = (): string | null => {
    if (delay > 0 && settled !== query) {
      const fresh = rowsFor(query, options, settings)
      return query.trim() ? valueOf(fresh[0]) : null
    }
    return valueOf(rows[activeIndex])
  }

  const resolve = (text: string, useHighlighted: boolean): string | null => {
    const wanted = ((useHighlighted ? highlighted() : null) ?? text).trim()
    if (!wanted) return ''
    const existing = existingOption(wanted, options)
    if (existing) return existing
    if (settings?.allowNew === false) return null
    settings?.onOptionAdded?.(wanted, columnId)
    return wanted
  }

  return { rows, activeIndex, move, setActiveIndex: setMoved, resolve, waiting: delay > 0 && settled !== query }
}
