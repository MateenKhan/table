export type EditorAnchor = 'left' | 'right' | 'center'

export type EditorBoxInput = {
  cellWidth: number
  contentWidth: number
  roomLeft: number
  roomRight: number
  anchor: EditorAnchor
}

export type EditorBoxPlan = {
  width: number
  offsetX: number
  wraps: boolean
}

export type EditorPadding = { top: number; bottom: number }

export function planEditorPadding(innerHeight: number, lineHeight: number, bottomMost: number): EditorPadding {
  const top = Math.max(0, (innerHeight - lineHeight) / 2)
  return { top, bottom: Math.min(bottomMost, top) }
}

export function anchorFor(textAlign: string | undefined): EditorAnchor {
  if (textAlign === 'right' || textAlign === 'end') return 'right'
  if (textAlign === 'center') return 'center'
  return 'left'
}

export function planEditorBox({ cellWidth, contentWidth, roomLeft, roomRight, anchor }: EditorBoxInput): EditorBoxPlan {
  const left = Math.max(0, roomLeft)
  const right = Math.max(0, roomRight)
  const spare = { left: right, right: left, center: 2 * Math.min(left, right) }[anchor]
  const widest = cellWidth + spare
  const width = Math.min(Math.max(contentWidth, cellWidth), widest)
  const grown = width - cellWidth
  const offsetX = { left: 0, right: -grown, center: -grown / 2 }[anchor]
  return { width, offsetX, wraps: contentWidth > widest }
}
