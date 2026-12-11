import { CellContext, RowData } from '@tanstack/react-table'
import React from 'react'
import { format as formatDate, parseISO, isValid } from 'date-fns'
import { DayPicker } from 'react-day-picker'
import 'react-day-picker/style.css'
import { useCellSelectionActions, useCellSelectionValue } from '../useCellSelection'
import { TableMeta } from '../tableModels'
import {
  alignmentFor,
  formatCellValue,
  isDateType,
  isNumericType,
} from '../columnTypes'
import {
  createAttachment,
  fileIconFor,
  initialsOf,
  isAttachment,
  isImageAttachment,
  releaseAttachment,
} from '../attachments'
import { useThumbnailMetrics } from '../thumbnailSize'
import { DropdownList } from '../dropdown/DropdownList'
import { columnOptions, useDropdownEditor } from '../dropdown/useDropdownEditor'
import { resolveFormat, useFormatVersion } from '../formatting'
import { extractReferences } from '../formula'
import { formulaRefs } from '../formulaRefs'
import { crossSheet } from '../crossSheet'
import { highlightFormula, type HighlightKind } from '../formulaHighlight'
import {
  beginSession,
  cycleAtCaret,
  cycleSession,
  PointSession,
  PointTarget,
  referenceAllowedAt,
  writeTarget,
} from '../formulaPointing'
import FileDropzone from './FileDropzone'

/**
 * Colours for the live formula overlay (see `formulaHighlight.ts` and the
 * `formulaOverlay` block further down).
 *
 * `sheet` and `ref` are the two the user asked for and are the two that carry
 * MEANING: a token wears one only when it resolved to a real sheet / a real
 * column. `plain` is deliberately absent — an unresolved token inherits the
 * cell's own text colour, so "not understood" looks exactly like ordinary
 * typing rather than like a second kind of highlight.
 *
 * Chosen against the light cell background the editor always paints on
 * (`--jt-*` theming does not reach inside the input), and kept saturated enough
 * to read at the 12–13px the grid uses.
 */
const HIGHLIGHT_COLORS: Partial<Record<HighlightKind, string>> = {
  sheet: '#7c3aed',
  // Rose, the danger tone used everywhere else in this app: an `@name(` that
  // names a real tab but truncated at a `(` in the tab's own name. It is the
  // one wrong reference with a specific fix, so it gets a colour of its own
  // rather than the grey that just means "not understood".
  'sheet-quote': '#e11d48',
  ref: '#2563eb',
  func: '#0f766e',
  number: '#b45309',
  operator: '#64748b',
}

// The arrow keys point mode takes over, and the row/column step each one means.
const ARROW_DELTA: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
}

// Keys that leave a live pointing session standing. EVERY other key ends it
// before doing its normal job — which is exactly what makes "type an operator,
// then arrow again" start a NEW reference instead of moving the previous one
// (requirement 5), without that behaviour needing a rule of its own. The bare
// modifiers are here because Shift+arrow arrives as two keydowns and the first
// of them must not tear the session down.
const POINT_SAFE_KEYS = new Set([
  ...Object.keys(ARROW_DELTA),
  'F4',
  'Escape',
  'Enter',
  'Tab',
  'Shift',
  'Control',
  'Alt',
  'Meta',
  'CapsLock',
])

// Coerce a stored value into a `Date` for the calendar / time editors. Tolerant
// of ISO dates ('yyyy-MM-dd'), full ISO instants and raw timestamps; returns
// undefined for anything that is not a usable date.
function toEditableDate(value: unknown): Date | undefined {
  if (value === null || value === undefined || value === '') return undefined
  if (value instanceof Date) return isValid(value) ? value : undefined
  if (typeof value === 'number') {
    const d = new Date(value)
    return isValid(d) ? d : undefined
  }
  if (typeof value !== 'string') return undefined
  const iso = parseISO(value)
  if (isValid(iso)) return iso
  const loose = new Date(value)
  return isValid(loose) ? loose : undefined
}

// Which picker `accept` string a mixed column's `acceptedTypes` implies: any
// file when it takes `file`, images only when it takes `image` (and not file),
// otherwise unrestricted.
function mixedAcceptFor(kinds?: string[]): string | undefined {
  if (!kinds || kinds.includes('file')) return undefined
  if (kinds.includes('image')) return 'image/*'
  return undefined
}

// The default cell renderer. Outside edit mode it shows the *computed* value
// (formulas store their result in `data`); while editing it shows the raw
// `=...` source so the formula can be changed.
function EditableCellInner<T extends RowData>({
  getValue,
  row,
  column,
  table,
}: CellContext<T, unknown>) {
  const selection = useCellSelectionActions()
  const dataIndex = row.index
  const columnId = column.id
  const cellKey = `${row.id}::${columnId}`
  const isEditing = useCellSelectionValue((api) => api?.editingKey === cellKey)
  const readOnlyColumn = useCellSelectionValue((api) => api?.isReadOnlyColumn(columnId) ?? false)
  const locked = useCellSelectionValue((api) => api?.isLockedColumn(columnId) ?? false)
  useFormatVersion()
  // The column's declared type drives formatting, alignment and what the
  // editor will accept.
  const typeOptions = column.columnDef.meta
  const numeric = isNumericType(typeOptions?.type)

  const value = getValue()
  const formula = useCellSelectionValue((api) => api?.getFormula(dataIndex, columnId))

  // The cell's effective formatting (column < row < cell). CustomTable subscribes
  // to the store's version and re-renders, so reading it here is enough — the
  // input has its own text color/alignment, which would otherwise mask the <td>.
  const fmt = resolveFormat(columnId, dataIndex)

  const [draft, setDraft] = React.useState('')
  const inputRef = React.useRef<HTMLInputElement>(null)
  const draftRef = React.useRef('')
  draftRef.current = draft
  const wasEditing = React.useRef(false)
  const cancelled = React.useRef(false)
  const pendingSelect = React.useRef(false)
  const dropdownTouched = React.useRef(false)
  const openedWith = React.useRef('')
  // Formula point mode. `pointSession` is non-null exactly while a reference
  // cursor is live — i.e. while the arrow keys belong to the GRID rather than
  // to this input's text caret. `pendingCaret` restores the caret after a
  // programmatic rewrite of the draft (React re-renders the value, which would
  // otherwise dump the caret at the end of the new text).
  const pointSession = React.useRef<PointSession | null>(null)
  const pendingCaret = React.useRef<number | null>(null)

  // Extra editors: a `date` popover anchored to the cell, and a mixed-cell
  // thumbnail. These hooks run for every cell (rules-of-hooks) but only matter
  // for the relevant column type.
  const metrics = useThumbnailMetrics()
  const dateType = isDateType(typeOptions?.type)
  const isDatetime = typeOptions?.type === 'datetime'
  const mixed = typeOptions?.type === 'mixed'
  const dropdownType = typeOptions?.type === 'dropdown'
  const dropdownSettings = typeOptions?.dropdown
  const dropdownOpen = dropdownType && isEditing && !draft.trimStart().startsWith('=')
  const dropdownOptions = React.useMemo(
    () => (dropdownType && isEditing ? columnOptions(table, columnId, dropdownSettings) : []),
    [dropdownType, isEditing, table, columnId, dropdownSettings],
  )
  const dropdown = useDropdownEditor({
    active: dropdownOpen,
    draft,
    touched: dropdownTouched.current,
    options: dropdownOptions,
    columnId,
    settings: dropdownSettings,
  })
  const dropdownListId = React.useId()
  // Time-of-day for a `datetime` cell while it is being edited (HH:mm).
  const [timeStr, setTimeStr] = React.useState('00:00')
  // Container for the date popover, so the input's blur can tell "focus moved
  // into my own calendar" (keep editing) from "focus left the cell" (commit).
  const popoverRef = React.useRef<HTMLDivElement>(null)
  // Broken-image fallback for mixed image thumbnails.
  const [imgBroken, setImgBroken] = React.useState(false)
  const attachmentUrl = isAttachment(value) ? value.url : null
  React.useEffect(() => {
    setImgBroken(false)
  }, [attachmentUrl])

  // Standalone fallback for when no selection provider is mounted: behave like
  // the original plain editable input.
  const [fallback, setFallback] = React.useState(value)
  React.useEffect(() => {
    if (!selection) setFallback(value)
  }, [value, selection])

  // Layout effect (not rAF) so focus lands even when the tab is throttled -
  // otherwise a cell can get stuck in edit mode with nothing focused.
  React.useLayoutEffect(() => {
    if (isEditing) {
      wasEditing.current = true
      cancelled.current = false
      // A fresh edit never inherits a reference cursor from the last one.
      pointSession.current = null
      pendingCaret.current = null
      const typed = selection?.takeInitialInput() ?? null
      dropdownTouched.current = typed !== null
      // F2 asks for the caret at the end (value preserved, not selected); Enter
      // and double-click select all. Typing supplies its own char, so no select.
      const caret = selection?.takeEditCaret() ?? false
      // Date columns seed the editor with the formatted display (e.g.
      // '2026-07-25') rather than the raw stored ISO, so typing stays natural;
      // every other type keeps its exact stored text.
      const seed =
        dateType && value ? formatCellValue(value, typeOptions) : String(value ?? '')
      openedWith.current = typed ?? formula ?? seed
      setDraft(openedWith.current)
      // Seed the time editor from the stored instant when a datetime cell opens.
      if (isDatetime) {
        const d = toEditableDate(value)
        setTimeStr(d ? formatDate(d, 'HH:mm') : '00:00')
      }
      pendingSelect.current = typed === null && (!caret || dropdownType)
      inputRef.current?.focus()
      return
    }

    if (wasEditing.current) {
      wasEditing.current = false
      // Hand focus back to the grid's focus sink so its keyboard navigation
      // (which ignores events targeted at inputs) takes over again — blurring to
      // the bare document would leave nav with nowhere to run.
      if (document.activeElement === inputRef.current) {
        inputRef.current?.blur()
        selection?.focusGrid()
      }
      if (!cancelled.current) {
        selection?.commitEdit(dataIndex, columnId, draftRef.current)
      }
      cancelled.current = false
    }
  }, [isEditing])

  // `draft` is only populated on the render after editing starts, so the
  // select-all has to wait for it to land.
  React.useLayoutEffect(() => {
    if (!isEditing || !pendingSelect.current) return
    if (dropdownType && draft !== openedWith.current) return
    pendingSelect.current = false
    inputRef.current?.select()
  }, [isEditing, draft])

  // Put the caret back after point mode rewrote the draft. A layout effect (not
  // an effect) so it lands in the same frame the new text does — a caret that
  // visibly jumps to the end and back would be worse than not moving it at all.
  React.useLayoutEffect(() => {
    const at = pendingCaret.current
    if (at === null) return
    pendingCaret.current = null
    inputRef.current?.setSelectionRange(at, at)
  }, [draft])

  /* ------------------------------------------------------------ point mode */

  /**
   * Splice a reference the grid has just pointed at into the draft.
   *
   * This is the editor's whole contribution to point mode: the grid decides
   * WHICH cell (and spells it through the live letter space), this decides
   * WHERE in the text it goes and rewrites the span in place, so moving the
   * cursor replaces the reference rather than appending to it.
   *
   * Also the grid's click hook. Returning false means "the caret is not
   * somewhere a reference may go" — the grid then treats the click as an
   * ordinary click, which is what keeps clicking-away-to-commit working while
   * a non-formula (or non-operand-position) draft is open.
   *
   * Reads the draft and the caret through refs / the DOM rather than through
   * render state so it is safe to register once and call at any time.
   */
  // Adopt a draft point mode has rewritten, and remember where it left the
  // caret. `draftRef` is updated immediately (not just via the re-render): a
  // drag fires several rewrites before React paints, and each must splice into
  // the previous spelling rather than the one on screen.
  const writeDraft = (next: { draft: string; caret: number }) => {
    draftRef.current = next.draft
    pendingCaret.current = next.caret
    setDraft(next.draft)
  }
  // Reached through a ref so the sink below can stay a stable callback (it is
  // registered with the grid once per edit).
  const writeDraftRef = React.useRef(writeDraft)
  writeDraftRef.current = writeDraft

  const acceptPointTarget = React.useCallback((target: PointTarget): boolean => {
    const input = inputRef.current
    if (!input) return false
    const current = draftRef.current
    let session = pointSession.current
    if (!session) {
      // A non-collapsed selection means the keys are collapsing a text
      // selection (or the value was just select-all'd on opening the editor),
      // never pointing.
      if (input.selectionStart !== input.selectionEnd) return false
      const start = input.selectionStart ?? current.length
      if (!referenceAllowedAt(current, start)) return false
      session = beginSession(start)
    }
    const next = writeTarget(current, session, target)
    pointSession.current = next.session
    writeDraftRef.current(next)
    return true
  }, [])

  // Leave point mode, keeping whatever it has written. Idempotent.
  const endPointing = () => {
    if (!pointSession.current) return
    pointSession.current = null
    selection?.pointerClear()
  }

  // Offer the grid somewhere to send a pointed reference, for as long as this
  // cell is the one being edited. The grid clears its own side when editing
  // ends, so this only has to cover the cell's own lifetime.
  React.useEffect(() => {
    if (!isEditing || !selection) return
    selection.registerPointerSink(acceptPointTarget)
    return () => selection.registerPointerSink(null)
  }, [isEditing, selection, acceptPointTarget])

  // Live formula-reference highlight. While this cell is being edited with a
  // formula draft (`=…`), publish the cells the formula reads so CustomTable can
  // outline them live as they are typed; a non-formula draft clears it. Only the
  // editing cell ever writes the shared store (this body no-ops otherwise), so a
  // non-editing cell can never stomp the active draft's highlight.
  //
  // References inside `@other(…)` are resolved to a sheet id and published with
  // it, so the store can drop the ones that land on a sheet that is not on
  // screen — see `formulaRefs.ts`. Painting them locally would claim the
  // formula reads a cell it does not read.
  React.useEffect(() => {
    if (!isEditing) return
    if (draft.trimStart().startsWith('=')) {
      formulaRefs.set(
        extractReferences(draft, dataIndex, crossSheet.resolveName),
        crossSheet.activeSheetId,
      )
    } else {
      formulaRefs.clear()
    }
  }, [isEditing, draft, dataIndex])

  // Clear the highlight when editing ends (commit / cancel / navigation) or the
  // cell unmounts. Gated on `isEditing` so the cleanup only ever runs for the
  // cell that was actually editing.
  React.useEffect(() => {
    if (!isEditing) return
    return () => formulaRefs.clear()
  }, [isEditing])

  /**
   * The editor's keyboard handler — and, while a cell is being edited, the ONLY
   * keyboard handler that runs.
   *
   * The grid's window-level layer bails out on `editingRef` and on an INPUT
   * target (see `useCellSelection`), and neither of those gates has been
   * touched: point mode is not two handlers racing for the arrow keys, it is
   * this handler CALLING the grid. That is what makes the riskiest part of this
   * feature safe — the grid's keyboard layer is unreachable from here, so it
   * cannot regress, and ordinary editing is unchanged because a key is consumed
   * only when a reference is legal at the caret.
   */
  const commitDropdown = (typed: string, useHighlighted: boolean, move?: 'down' | 'right') => {
    const value = dropdown.resolve(typed, useHighlighted)
    if (value === null) {
      cancelled.current = true
    } else {
      draftRef.current = value
      setDraft(value)
    }
    selection?.stopEditing(move)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const input = inputRef.current
    if (dropdownOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      dropdown.move(event.key === 'ArrowDown' ? 1 : -1)
      return
    }
    if (dropdownOpen && (event.key === 'Enter' || event.key === 'Tab')) {
      event.preventDefault()
      commitDropdown(draftRef.current, true, event.key === 'Enter' ? 'down' : 'right')
      return
    }
    const caret = input?.selectionStart ?? draft.length
    const modified = event.ctrlKey || event.metaKey || event.altKey
    const delta = ARROW_DELTA[event.key]

    // Anything that is not part of pointing drops the reference cursor first,
    // and then behaves exactly as it always has.
    if (pointSession.current && (modified || !POINT_SAFE_KEYS.has(event.key))) {
      endPointing()
    }

    if (event.key === 'Escape') {
      // Escape peels off ONE layer. With a reference cursor live it leaves
      // point mode and keeps the draft — reference and all — so a mis-pointed
      // ref costs a keystroke, not the whole formula; a second Escape then
      // cancels the edit exactly as before.
      if (pointSession.current) {
        event.preventDefault()
        endPointing()
        return
      }
      event.preventDefault()
      cancelled.current = true
      selection?.stopEditing()
      return
    }

    if (delta && !modified) {
      // The arrows belong to point mode exactly when a reference is already
      // being pointed, or when one would be legal where the caret is. The
      // preventDefault is what pins the TEXT caret in place while the reference
      // cursor moves over the grid. In every other case we do nothing at all
      // and the browser moves the caret, as it always did.
      const collapsed = !input || input.selectionStart === input.selectionEnd
      const pointing =
        !!pointSession.current || (collapsed && referenceAllowedAt(draft, caret))
      if (!pointing || !selection) return
      event.preventDefault()
      const target = selection.pointerStep(delta[0], delta[1], event.shiftKey)
      // A refused move (off the grid, a grouped row, a column with no letter)
      // leaves both the cursor and the draft alone rather than inventing a ref.
      if (target) acceptPointTarget(target)
      return
    }

    if (event.key === 'F4') {
      // F4 anchors a reference. Inside a session it respells the one being
      // pointed at, so nothing moves and the ants stay put; outside one it
      // cycles the reference next to the caret, which is how an already-typed
      // formula gets its `$`. Left entirely alone on a non-formula draft.
      if (!draft.trimStart().startsWith('=')) return
      const session = pointSession.current
      if (session) {
        const result = cycleSession(draft, session)
        if (!result) return
        event.preventDefault()
        pointSession.current = result.session
        writeDraft(result)
        return
      }
      const result = cycleAtCaret(draft, caret)
      if (!result) return
      event.preventDefault()
      writeDraft(result)
      return
    }

    if (event.key === 'Enter') {
      event.preventDefault()
      endPointing()
      selection?.stopEditing('down')
      return
    }
    if (event.key === 'Tab') {
      event.preventDefault()
      endPointing()
      selection?.stopEditing('right')
    }
  }

  if (!selection) {
    const commitFallback = () => {
      ;(table.options.meta as TableMeta).updateData(
        dataIndex,
        columnId,
        fallback,
      )
    }

    return (
      <input
        className="input-sm"
        value={fallback as string}
        onChange={(event) => setFallback(event.target.value)}
        onBlur={commitFallback}
      />
    )
  }

  // Outside edit mode the value is shown through the column's formatter
  // (thousands separators, currency symbol, fixed decimals); editing always
  // exposes the raw number so it can be retyped.
  const display = formatCellValue(value, typeOptions)

  /**
   * While editing, the draft accepts anything. Validation happens on commit.
   *
   * This used to drop any keystroke that left the draft failing the column's
   * type check, and drop it *silently* — no beep, no rejection, the character
   * simply never appeared. On a numeric column that made formulas impossible
   * to type over an existing value: editing `166` and typing `=100+200` gives
   * the intermediate draft `166=`, which is not a valid number, so the `=` was
   * discarded — and every digit after it just concatenated onto the old value,
   * turning the cell into `166100200`.
   *
   * Per-keystroke type checking cannot work, because valid input passes
   * through invalid intermediate states. It is also not how a spreadsheet
   * behaves: Excel and Sheets let you type freely and decide what the value is
   * when you commit. `coerceValue` already does exactly that here.
   */
  const onDraftChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    dropdownTouched.current = true
    setDraft(event.target.value)
  }

  // Committing an edit while focus is still inside the cell's own date popover
  // must NOT close it (clicking the calendar / time control moves focus there);
  // only focus leaving the cell commits. Non-date cells keep the old behaviour.
  const onInputBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    if (dateType && popoverRef.current?.contains(event.relatedTarget as Node)) {
      return
    }
    if (dropdownOpen) {
      commitDropdown(draftRef.current, false)
      return
    }
    selection.stopEditing()
  }

  /* ------------------------------------------- live formula highlighting */
  //
  // The user asked for `@sheet1` to be highlighted "when understood as the
  // sheet", and the same for cells. An <input> cannot colour parts of its own
  // value, so this is the standard overlay: an absolutely-positioned div holds
  // the same text in coloured <span>s, and the real input sits on top of it
  // with TRANSPARENT text but a visible caret. The input keeps every bit of its
  // behaviour — caret, selection, IME, point mode, blur/commit — because it is
  // still the thing being typed into; only its glyphs are hidden.
  //
  // The whole illusion depends on the two layers laying out identically, so
  // every property that affects text metrics is set from the SAME values on
  // both, and the overlay copies the input's `scrollLeft` on every keystroke
  // and scroll (a formula longer than the cell scrolls the input; without the
  // sync the colours would slide out from under the text).
  //
  // Only ever mounted while this cell is being edited with a `=` draft. A
  // non-formula edit renders exactly the input it always did.
  const showOverlay = isEditing && draft.trimStart().startsWith('=')
  const overlayRef = React.useRef<HTMLDivElement>(null)
  const syncOverlayScroll = React.useCallback(() => {
    const input = inputRef.current
    const overlay = overlayRef.current
    if (input && overlay) overlay.scrollLeft = input.scrollLeft
  }, [])
  // Runs after the draft renders, so the overlay is already showing the new
  // text when its scroll offset is set — doing this in an ordinary effect would
  // show one frame of misaligned colour on every character typed.
  React.useLayoutEffect(() => {
    if (showOverlay) syncOverlayScroll()
  }, [showOverlay, draft, syncOverlayScroll])

  const textStyle: React.CSSProperties = {
    // Store colour/alignment/font win over the type default so a
    // column/row/cell format set from the popup shows on editor cells too,
    // not just the bg.
    color: fmt.fg || '#0f172a',
    textAlign: fmt.align ?? alignmentFor(typeOptions?.type),
    ...(fmt.fontSize ? { fontSize: fmt.fontSize } : {}),
    ...(fmt.fontFamily ? { fontFamily: fmt.fontFamily } : {}),
  }

  const textInput = (
    <input
      ref={inputRef}
      value={isEditing ? draft : display}
      readOnly={!isEditing}
      tabIndex={isEditing ? 0 : -1}
      title={formula && !isEditing ? formula : undefined}
      inputMode={numeric ? 'decimal' : undefined}
      role={dropdownOpen ? 'combobox' : undefined}
      aria-expanded={dropdownOpen || undefined}
      aria-autocomplete={dropdownOpen ? 'list' : undefined}
      aria-controls={dropdownOpen ? dropdownListId : undefined}
      aria-activedescendant={
        dropdownOpen && dropdown.activeIndex >= 0 ? `${dropdownListId}-${dropdown.activeIndex}` : undefined
      }
      onChange={onDraftChange}
      onKeyDown={onKeyDown}
      // Clicking into the text moves the caret away from the reference the
      // cursor owns, so the session cannot survive it.
      onMouseDown={endPointing}
      onBlur={onInputBlur}
      onScroll={showOverlay ? syncOverlayScroll : undefined}
      className={`w-full bg-transparent outline-none${
        formula && !isEditing ? ' italic' : ''
      }${dropdownOpen && dropdownSettings?.inputClassName ? ` ${dropdownSettings.inputClassName}` : ''}`}
      style={{
        ...textStyle,
        // The overlay draws the glyphs; the input keeps the caret. `caretColor`
        // has to be restated because `color: transparent` would take it too.
        // `position`/`zIndex` are applied ONLY while the overlay is up, so a
        // cell that is not editing a formula keeps the exact stacking it had
        // before — the grid paints several absolute layers into this same <td>
        // (border overlay, reference highlight, selection decoration) and their
        // order is load bearing.
        ...(showOverlay
          ? {
              color: 'transparent',
              caretColor: fmt.fg || '#0f172a',
              position: 'relative' as const,
              zIndex: 1,
            }
          : null),
        // Let mouse events fall through to the <td> so click-drag selection and
        // the fill handle keep working; the input is only interactive in edit
        // mode.
        pointerEvents: isEditing ? 'auto' : 'none',
        cursor: readOnlyColumn ? 'default' : 'cell',
        ...(dropdownOpen ? dropdownSettings?.inputStyle : null),
      }}
    />
  )

  const formulaOverlay = showOverlay ? (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre"
      style={{
        ...textStyle,
        // The positioned ancestor is the <td>, so `inset-0` covers its PADDING
        // box while the input starts at the content box. `px-2` (0.5rem) is the
        // <td>'s horizontal padding in `CustomTable`; restating it here is what
        // puts the two texts on the same left edge. Vertical padding needs no
        // match — it is symmetric, so centring over either box is the same
        // line, which is also what the <td>'s `vertical-align: middle` does to
        // the input.
        boxSizing: 'border-box',
        paddingLeft: '0.5rem',
        paddingRight: '0.5rem',
        display: 'flex',
        alignItems: 'center',
        zIndex: 0,
      }}
    >
      <span className="whitespace-pre" style={{ minWidth: '100%' }}>
        {highlightFormula(draft, {
          resolveSheet: crossSheet.resolveName,
          columnsOfSheet: (name) => crossSheet.columnIdsFor(name),
        }).map((token, index) => (
          <span
            // Index keys are safe here: the list is rebuilt from scratch on
            // every keystroke and nothing in it holds state.
            key={index}
            style={
              HIGHLIGHT_COLORS[token.kind]
                ? {
                    color: HIGHLIGHT_COLORS[token.kind],
                    fontWeight:
                      token.kind === 'sheet' || token.kind === 'sheet-quote'
                        ? 600
                        : undefined,
                    // The wavy underline is the second channel: colour alone
                    // would not tell a red-green colourblind user that this
                    // reference is the broken one.
                    ...(token.kind === 'sheet-quote'
                      ? {
                          textDecoration: 'underline',
                          textDecorationStyle: 'wavy' as const,
                          textDecorationSkipInk: 'none' as const,
                        }
                      : null),
                  }
                : undefined
            }
          >
            {token.text}
          </span>
        ))}
      </span>
    </div>
  ) : null

  /* ------------------------------------------------------------ date editor */

  if (dropdownType) {
    return (
      <>
        {formulaOverlay}
        {textInput}
        {dropdownOpen ? (
          <DropdownList
            anchor={inputRef.current?.closest('td') ?? inputRef.current}
            listId={dropdownListId}
            rows={dropdown.rows}
            activeIndex={dropdown.activeIndex}
            waiting={dropdown.waiting}
            settings={dropdownSettings}
            onPick={(value) => commitDropdown(value, false, 'down')}
            onHover={dropdown.setActiveIndex}
          />
        ) : null}
      </>
    )
  }

  if (dateType) {
    // Flush a picked value through the existing edit-teardown path: seed the
    // draft, then stopEditing flips `isEditing` off, and the teardown effect
    // commits `draftRef` (now the picked value) via `commitEdit`, which runs
    // `parseTypedValue` and normalises it to a stored ISO string.
    const commitDate = (raw: string) => {
      setDraft(raw)
      selection.stopEditing('down')
    }
    const handleDatePick = (day?: Date) => {
      if (!day) return
      const dayStr = formatDate(day, 'yyyy-MM-dd')
      commitDate(isDatetime ? `${dayStr}T${timeStr || '00:00'}` : dayStr)
    }
    const onTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const next = event.target.value
      setTimeStr(next)
      // Keep the draft in step so an Enter / outside-click commits the new time
      // even when the day is not re-picked.
      const day = toEditableDate(value)
      if (day) setDraft(`${formatDate(day, 'yyyy-MM-dd')}T${next || '00:00'}`)
    }

    return (
      <>
        {formulaOverlay}
        {textInput}
        {isEditing ? (
          <div
            ref={popoverRef}
            className="absolute left-0 top-full z-[90] mt-1 flex gap-2 rounded-lg border border-slate-200 bg-white p-2 text-sm shadow-lg"
          >
            <DayPicker
              mode="single"
              selected={toEditableDate(value)}
              defaultMonth={toEditableDate(value)}
              onSelect={handleDatePick}
            />
            {isDatetime ? (
              <input
                type="time"
                value={timeStr}
                onChange={onTimeChange}
                className="input-sm h-8 self-start"
                aria-label="Time"
              />
            ) : null}
          </div>
        ) : null}
      </>
    )
  }

  /* ----------------------------------------------------------- mixed editor */

  if (mixed) {
    const tableMeta = table.options.meta as TableMeta | undefined
    const accept = mixedAcceptFor(typeOptions?.acceptedTypes)

    const storeFile = (files: File[]) => {
      const file = files[0]
      if (!file || !tableMeta || locked) return
      // Revoke the outgoing object URL before overwriting, mirroring
      // AttachmentCell's ownership handling.
      releaseAttachment(value)
      tableMeta.updateData(dataIndex, columnId, createAttachment(file))
    }
    const removeValue = () => {
      if (!tableMeta || locked) return
      releaseAttachment(value)
      tableMeta.updateData(dataIndex, columnId, '')
    }

    // A stored attachment renders as media; while the cell is being edited the
    // text editor takes over so it can be replaced with typed text.
    if (isAttachment(value) && !isEditing) {
      const showsImage = isImageAttachment(value)
      return (
        <FileDropzone
          accept={accept}
          onFiles={storeFile}
          noClick
          overlayLabel={showsImage ? 'Drop to replace' : 'Drop file'}
          className="flex min-w-0 items-center gap-1"
        >
          {() => (
            <>
              {showsImage ? (
                imgBroken ? (
                  <div
                    title={`${value.name} (preview unavailable)`}
                    className="flex select-none items-center justify-center rounded-lg border border-slate-300 bg-slate-100 text-slate-500"
                    style={{
                      width: metrics.thumb,
                      height: metrics.thumb,
                      flex: '0 0 auto',
                      fontSize: Math.max(9, Math.round(metrics.thumb / 3)),
                    }}
                  >
                    {initialsOf(value.name)}
                  </div>
                ) : (
                  <img
                    src={value.url}
                    alt={value.name}
                    title={value.name}
                    draggable={false}
                    onError={() => setImgBroken(true)}
                    className="block rounded-lg border border-slate-300 bg-slate-100 object-cover"
                    style={{
                      width: metrics.thumb,
                      height: metrics.thumb,
                      flex: '0 0 auto',
                    }}
                  />
                )
              ) : (
                <a
                  href={value.url}
                  download={value.name}
                  title={`Download ${value.name}`}
                  onClick={(event) => event.stopPropagation()}
                  className="flex min-w-0 flex-1 items-center gap-1 text-slate-900 no-underline"
                >
                  <span className="flex-none text-base">
                    {fileIconFor(value)}
                  </span>
                  <span className="truncate text-xs">{value.name}</span>
                </a>
              )}
              {locked ? null : (
                <button
                  type="button"
                  aria-label="Remove attachment"
                  title="Remove"
                  onClick={(event) => {
                    event.stopPropagation()
                    removeValue()
                  }}
                  className="flex-none rounded-lg border border-slate-300 bg-white px-1 py-0.5 text-2xs leading-none text-rose-600 transition-colors sm:hover:bg-rose-50"
                >
                  ×
                </button>
              )}
            </>
          )}
        </FileDropzone>
      )
    }

    // Text / empty (or editing over an attachment): the normal editor, but a
    // dropped file is captured as an attachment through the same store path.
    return (
      <FileDropzone
        accept={accept}
        onFiles={storeFile}
        noClick
        overlayLabel="Drop file"
        className="w-full"
      >
        {/* No formula overlay here. The dropzone is its own positioned box
            (`relative w-full`, no padding), so the overlay's `inset-0` would
            measure from a different origin than in every other cell and the
            colours would sit 8px off the text. Mixed / attachment columns are
            `#ERROR` for arithmetic anyway, so a formula typed here has nothing
            to highlight that would be worth showing. */}
        {textInput}
      </FileDropzone>
    )
  }

  return (
    <>
      {formulaOverlay}
      {textInput}
    </>
  )
}

export const EditableCell = React.memo(EditableCellInner) as typeof EditableCellInner

export default EditableCell
