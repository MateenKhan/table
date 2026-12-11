import React from 'react'
import { CELL_LINE_HEIGHT, LINE_BREAK, anchorFor, planEditorBox, planEditorPadding } from '../editorBox'

const EDITOR_BORDER_PX = 2
const EDITOR_PAD_TOP_LEAST_PX = 4
const EDITOR_PAD_BOTTOM_PX = 2
const EDITOR_CARET_ROOM_PX = 2
const EDITOR_LAYER = 6
const EDITING_CELL_LAYER = 2
const EDITOR_ACCENT = 'var(--jt-accent, #ff3b1d)'
const EDITOR_SHADOW = '0 2px 6px rgba(15, 23, 42, 0.2)'
const SCROLL_FRAME_SELECTOR = '[data-row-drag-scroll]'
const BLANK_LINE = '\u00a0'

export type CellEditorElement = HTMLInputElement | HTMLTextAreaElement

type FieldProps = Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'style' | 'className' | 'rows'>

export type CellEditorBoxProps = {
  editorRef: React.MutableRefObject<CellEditorElement | null>
  value: string
  textStyle: React.CSSProperties
  background: string
  wrap: boolean
  restLines: number
  overlay?: React.ReactNode
  className?: string
  style?: React.CSSProperties
  field: FieldProps
}

const pixels = (value: string): number => {
  const parsed = parseFloat(value)
  return Number.isFinite(parsed) ? parsed : 0
}

const INHERITED_TEXT: React.CSSProperties = {
  fontFamily: 'inherit',
  fontSize: 'inherit',
  fontWeight: 'inherit',
  fontStyle: 'inherit',
  letterSpacing: 'inherit',
  lineHeight: CELL_LINE_HEIGHT,
  overflowWrap: 'anywhere',
  boxSizing: 'border-box',
  margin: 0,
}

function fitEditor(box: HTMLElement, field: HTMLTextAreaElement, overlay: HTMLElement | null, wrap: boolean, restLines: number): void {
  const cell = box.closest<HTMLElement>('td') ?? box.parentElement
  if (!cell) return
  const parent = (box.offsetParent as HTMLElement | null) ?? cell
  const frame = cell.closest<HTMLElement>(SCROLL_FRAME_SELECTOR)
  const cellRect = cell.getBoundingClientRect()
  const parentRect = parent.getBoundingClientRect()
  const cellLeft = cellRect.left + cell.clientLeft
  const cellTop = cellRect.top + cell.clientTop
  const cellWidth = cell.clientWidth
  const cellHeight = cell.clientHeight
  const frameLeft = frame ? frame.getBoundingClientRect().left + frame.clientLeft : 0
  const frameWidth = frame ? frame.clientWidth : document.documentElement.clientWidth
  let clearLeft = frameLeft
  let clearRight = frameLeft + frameWidth
  for (const other of cell.parentElement?.children ?? []) {
    if (other === cell || !(other instanceof HTMLElement) || other.style.position !== 'sticky') continue
    const pinned = other.getBoundingClientRect()
    if (other.style.left) clearLeft = Math.max(clearLeft, pinned.right)
    else if (other.style.right) clearRight = Math.min(clearRight, pinned.left)
  }
  const cellStyle = getComputedStyle(cell)
  const padding = planEditorPadding(
    cellHeight - 2 * EDITOR_BORDER_PX,
    restLines * pixels(getComputedStyle(field).lineHeight),
    Math.max(pixels(cellStyle.paddingTop), EDITOR_PAD_TOP_LEAST_PX) - EDITOR_BORDER_PX,
    EDITOR_PAD_BOTTOM_PX,
  )
  const layers = overlay ? [field, overlay] : [field]
  const flow = (whiteSpace: string) => layers.forEach((layer) => { layer.style.whiteSpace = whiteSpace })

  for (const layer of layers) {
    layer.style.paddingLeft = `${Math.max(0, pixels(cellStyle.paddingLeft) - EDITOR_BORDER_PX)}px`
    layer.style.paddingRight = `${Math.max(0, pixels(cellStyle.paddingRight) - EDITOR_BORDER_PX)}px`
    layer.style.paddingTop = `${padding.top}px`
    layer.style.paddingBottom = `${padding.bottom}px`
  }

  box.style.width = `${cellWidth}px`
  flow('pre')
  const overflows = field.scrollWidth > field.clientWidth
  const contentWidth = overflows ? field.scrollWidth + 2 * EDITOR_BORDER_PX + EDITOR_CARET_ROOM_PX : cellWidth
  const plan = planEditorBox({
    cellWidth,
    contentWidth,
    roomLeft: cellLeft - clearLeft,
    roomRight: clearRight - cellLeft - cellWidth,
    anchor: anchorFor(field.style.textAlign),
  })
  const wraps = wrap && plan.wraps

  box.style.width = `${plan.width}px`
  box.style.left = `${cellLeft - parentRect.left - parent.clientLeft + plan.offsetX}px`
  box.style.top = `${cellTop - parentRect.top - parent.clientTop}px`
  flow(wraps ? 'pre-wrap' : 'pre')
  field.style.height = '0px'
  box.style.height = `${Math.max(cellHeight, field.scrollHeight + 2 * EDITOR_BORDER_PX)}px`
  field.style.height = '100%'
  if (!plan.wraps) field.scrollLeft = 0
  if (overlay) {
    overlay.scrollLeft = field.scrollLeft
    overlay.scrollTop = field.scrollTop
  }
}

export function CellEditorBox({
  editorRef,
  value,
  textStyle,
  background,
  wrap,
  restLines,
  overlay,
  className,
  style,
  field,
}: CellEditorBoxProps) {
  const boxRef = React.useRef<HTMLDivElement>(null)
  const fieldRef = React.useRef<HTMLTextAreaElement | null>(null)
  const overlayRef = React.useRef<HTMLDivElement>(null)
  const hasOverlay = overlay != null

  const attachField = React.useCallback(
    (node: HTMLTextAreaElement | null) => {
      fieldRef.current = node
      editorRef.current = node
    },
    [editorRef],
  )

  React.useLayoutEffect(() => {
    const cell = boxRef.current?.closest<HTMLElement>('td')
    if (!cell) return
    const before = cell.style.zIndex
    cell.style.zIndex = String(Math.max(pixels(before), EDITING_CELL_LAYER))
    return () => {
      cell.style.zIndex = before
    }
  }, [])

  React.useLayoutEffect(() => {
    if (boxRef.current && fieldRef.current) fitEditor(boxRef.current, fieldRef.current, overlayRef.current, wrap, restLines)
  }, [value, wrap, restLines, hasOverlay, textStyle.textAlign, textStyle.fontSize, textStyle.fontFamily])

  const followScroll = () => {
    if (!overlayRef.current || !fieldRef.current) return
    overlayRef.current.scrollLeft = fieldRef.current.scrollLeft
    overlayRef.current.scrollTop = fieldRef.current.scrollTop
  }

  return (
    <>
      {restLines > 1 ? (
        <div
          aria-hidden="true"
          data-jt="editor-rest"
          style={{ ...textStyle, visibility: 'hidden', whiteSpace: 'pre', lineHeight: CELL_LINE_HEIGHT }}
        >
          {Array.from({ length: restLines }, () => BLANK_LINE).join(LINE_BREAK)}
        </div>
      ) : (
        <span aria-hidden="true" data-jt="editor-rest" style={{ visibility: 'hidden' }}>
          {BLANK_LINE}
        </span>
      )}
      <div
        ref={boxRef}
        data-jt="editor"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: '100%',
          height: '100%',
          boxSizing: 'border-box',
          border: `${EDITOR_BORDER_PX}px solid ${EDITOR_ACCENT}`,
          boxShadow: EDITOR_SHADOW,
          background,
          zIndex: EDITOR_LAYER,
          overflow: 'hidden',
          cursor: 'text',
        }}
      >
        {hasOverlay ? (
          <div
            ref={overlayRef}
            aria-hidden="true"
            style={{
              ...INHERITED_TEXT,
              ...textStyle,
              position: 'absolute',
              inset: 0,
              overflow: 'hidden',
              pointerEvents: 'none',
              zIndex: 0,
            }}
          >
            {overlay}
          </div>
        ) : null}
        <textarea
          {...field}
          ref={attachField}
          rows={1}
          value={value}
          onScroll={hasOverlay ? followScroll : undefined}
          className={className}
          style={{
            ...INHERITED_TEXT,
            ...textStyle,
            display: 'block',
            position: 'relative',
            zIndex: 1,
            width: '100%',
            height: '100%',
            minWidth: 0,
            minHeight: 0,
            border: 0,
            borderRadius: 0,
            background: 'transparent',
            outline: 'none',
            boxShadow: 'none',
            resize: 'none',
            overflow: 'hidden',
            ...style,
          }}
        />
      </div>
    </>
  )
}

export default CellEditorBox
