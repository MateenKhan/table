import * as React from 'react'
import { createPortal } from 'react-dom'
import type { DropdownSettings } from '../columnTypes'
import type { OptionRange } from './optionSearch'
import type { DropdownRow } from './useDropdownEditor'

const ROWS_PER_STEP = 50
const LOAD_MORE_WITHIN_PX = 80
const EDGE_PX = 8
const GAP_PX = 4
const DEFAULT_MAX_HEIGHT_PX = 280
const SMALLEST_HEIGHT_PX = 96
const ROOM_WANTED_PX = 160
const NARROWEST_PX = 220
const LAYER = 90

type Placement = React.CSSProperties

function placeUnder(anchor: HTMLElement, settings?: DropdownSettings): Placement {
  const cell = anchor.getBoundingClientRect()
  const view = window.visualViewport
  const top = view?.offsetTop ?? 0
  const viewHeight = view?.height ?? window.innerHeight
  const viewWidth = view?.width ?? window.innerWidth
  const below = top + viewHeight - cell.bottom - GAP_PX - EDGE_PX
  const above = cell.top - top - GAP_PX - EDGE_PX
  const opensUp = below < ROOM_WANTED_PX && above > below
  const wanted = settings?.listMaxHeight ?? DEFAULT_MAX_HEIGHT_PX
  const width = settings?.listWidth ?? Math.min(Math.max(cell.width, NARROWEST_PX), viewWidth - EDGE_PX * 2)
  const left = typeof width === 'number' ? Math.max(EDGE_PX, Math.min(cell.left, viewWidth - width - EDGE_PX)) : cell.left
  return {
    position: 'fixed',
    zIndex: LAYER,
    left,
    width,
    maxHeight: Math.max(SMALLEST_HEIGHT_PX, Math.min(wanted, opensUp ? above : below)),
    ...(opensUp ? { bottom: window.innerHeight - cell.top + GAP_PX } : { top: cell.bottom + GAP_PX }),
  }
}

function Marked({ text, ranges }: Readonly<{ text: string; ranges: OptionRange[] }>) {
  const parts: React.ReactNode[] = []
  let at = 0
  for (const [start, end] of ranges) {
    if (start > at) parts.push(text.slice(at, start))
    parts.push(<b key={start}>{text.slice(start, end)}</b>)
    at = end
  }
  if (at < text.length) parts.push(text.slice(at))
  return <>{parts}</>
}

type DropdownListProps = Readonly<{
  anchor: HTMLElement | null
  listId: string
  rows: DropdownRow[]
  activeIndex: number
  waiting: boolean
  settings?: DropdownSettings
  onPick: (value: string) => void
  onHover: (index: number) => void
}>

export function DropdownList({ anchor, listId, rows, activeIndex, waiting, settings, onPick, onHover }: DropdownListProps) {
  const [placement, setPlacement] = React.useState<Placement | null>(null)
  const [limit, setLimit] = React.useState(ROWS_PER_STEP)
  const listRef = React.useRef<HTMLDivElement>(null)

  React.useLayoutEffect(() => {
    if (!anchor) return undefined
    let frame = 0
    const place = () => setPlacement(placeUnder(anchor, settings))
    const later = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(place)
    }
    place()
    window.addEventListener('scroll', later, true)
    window.addEventListener('resize', later)
    window.visualViewport?.addEventListener('resize', later)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', later, true)
      window.removeEventListener('resize', later)
      window.visualViewport?.removeEventListener('resize', later)
    }
  }, [anchor, settings])

  React.useEffect(() => setLimit(ROWS_PER_STEP), [rows])
  React.useEffect(() => {
    if (activeIndex >= limit) setLimit(activeIndex + ROWS_PER_STEP)
    listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest' })
  }, [activeIndex, limit])

  if (!anchor || !placement) return null

  const onScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const list = event.currentTarget
    if (limit < rows.length && list.scrollHeight - list.scrollTop - list.clientHeight < LOAD_MORE_WITHIN_PX) setLimit(limit + ROWS_PER_STEP)
  }

  const rowClass = (index: number) =>
    `flex min-h-9 cursor-pointer items-center gap-2 px-2.5 py-1.5 [@media(pointer:coarse)]:min-h-[44px] ${
      index === activeIndex ? 'bg-sky-100 text-slate-900' : 'text-slate-700'
    } ${settings?.optionClassName ?? ''}`

  return createPortal(
    <div
      ref={listRef}
      id={listId}
      role="listbox"
      data-jt="dropdown-list"
      data-waiting={waiting || undefined}
      className={`jt-dropdown-list overflow-y-auto overscroll-contain rounded-lg border border-slate-200 bg-white text-sm shadow-lg ${settings?.listClassName ?? ''}`}
      style={{ ...placement, ...settings?.listStyle }}
      onMouseDown={(event) => event.preventDefault()}
      onScroll={onScroll}
    >
      {rows.length === 0 ? (
        <div data-jt="dropdown-empty" className="px-2.5 py-2 text-slate-400">
          No matches
        </div>
      ) : null}
      {rows.slice(0, limit).map((row, index) => {
        const value = row.kind === 'add' ? row.value : row.option.value
        return (
          <div
            key={`${row.kind}:${value}`}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            data-jt={row.kind === 'add' ? 'dropdown-add' : 'dropdown-option'}
            className={rowClass(index)}
            onMouseMove={() => index !== activeIndex && onHover(index)}
            onClick={() => onPick(value)}
          >
            {row.kind === 'add' ? (
              <span className="min-w-0 break-words">
                Add “<b>{value}</b>”
              </span>
            ) : (
              <>
                <span className="min-w-0 flex-1 break-words">
                  <Marked text={value} ranges={row.option.ranges} />
                </span>
                {row.option.viaRelated && row.option.related ? (
                  <span className="max-w-[45%] shrink-0 truncate text-xs text-slate-400">{row.option.related}</span>
                ) : null}
              </>
            )}
          </div>
        )
      })}
    </div>,
    document.body,
  )
}
