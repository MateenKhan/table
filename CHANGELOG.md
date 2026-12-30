# Changelog

## 0.6.0-next.0 — Unreleased

- Both table components use TanStack Table 9.3.8 with the existing spreadsheet
  selection, editing and history. The preview requires Node 20+.
- Use this package's column types when migrating. See the
  [preview notes](README.md#tanstack-table-v9-preview) for renderer compatibility
  and the opt-in npm tag.

## 0.5.0 — 2026-12-11

### Added
- `virtualRows`: draws only the rows on screen (plus a few either side) instead of
  every row, so a table with hundreds of rows opens, selects and edits as fast as
  a short one. Off by default. Arrow keys, Enter, Tab and find scroll to rows that
  are not drawn yet; a cell being edited stays alive when scrolled out of view.
  Not applied while the table has merged cells. Column auto-fit measures the rows
  on screen.
- With `virtualRows`, moving the selection by keyboard scrolls the table to keep
  the selected cell in view.
- Line breaks inside a cell. While typing in a text cell, Ctrl+Enter, Alt+Enter
  or Cmd+Enter starts a new line where the caret is; Enter alone still saves. A
  pasted line break is kept. A saved cell with line breaks shows its lines and
  its row grows to fit them. Number, date and list cells and formulas stay on
  one line: there the same keys save as before and a pasted line break becomes a
  space.

- Column menu arrow: the letter of a selected column shows a small arrow that
  opens the column menu, the same one as right-click: column type, insert,
  delete, hide, pin, sort and group. It works on a phone and while the controls
  above the grid are hidden (`hideControls`), where the type choice could not be
  reached before. Reachable from CSS as `[data-jt="column-menu"]`.

### Changed
- Typing in a cell now happens in one box that covers the whole cell. The box
  grows sideways while the text is longer than the cell (to the right, or to the
  left for right-aligned cells), stops at the edge of the table frame or at a
  frozen column, and from there wraps and grows downwards. List and date cells
  stay on one line so their list or calendar stays under the cell. The text
  starts at the top of the box: in a row taller than its text it moves up from
  the middle when the box opens, and in a row with no room to spare it stays
  where it was.
- The box is a `<textarea>` inside `[data-jt="editor"]`. Page code or tests that
  looked for `td input` while a cell is being edited must look for `td textarea`.
  A cell at rest is still a read-only `<input>`, except a cell whose text has a
  line break, which is a `<div data-jt="cell-lines">`.
- Opening a cell (double-click, Enter, F2 or a second tap) leaves the caret after
  the text with nothing selected. Before, a cell that had been edited earlier
  reopened with all its text selected. List cells still open with their text
  selected.
- The selection outline, range fill, fill handle, formula reference outline and
  the editor box follow `--jt-accent`. Unset, they are the same colour as before.

### Fixed
- Lists and panels opened from the right-click menu (the column type list,
  colours, borders, number format, arrange) opened behind the menu, so nothing
  in them could be picked. They now open in front of it.
- In the right-click menu the "Column type" row had its label cut short by a
  second "Type" caption; the row now shows the whole label.
- A second ring was drawn inside a cell being edited: the keyboard focus ring
  landed on the text box as well as the selection outline around the cell.
- Dragging a column or row border no longer redraws the table on every move.
  The new size is written straight onto the cells of that column, or onto that
  row, while the pointer moves, and saved once on release. Frozen columns and
  group headings follow.
- Selecting a cell or dragging a range no longer redraws every cell in the table.
  Only the cells whose outline changed are redrawn, and a column's own `cell`
  renderer no longer runs again when the selection moves.

## 0.4.0 — 2026-12-11

### Added
- Dropdown cells: `meta: { type: 'dropdown' }` gives a column a searchable list
  editor. The list is the column's own distinct values, a list from the page, or
  both. Search is contains-first with fuzzy matches below (pieces of words, one
  wrong letter); typed text that is not in the list is offered as a new entry.
  Settings under `meta.dropdown`: `options`, `optionsFromColumn`, `allowNew`,
  `search`, `searchDelayMs`, `searchColumns`, `onOptionAdded`, and styling for the
  text box and the list (`inputClassName`, `inputStyle`, `listClassName`,
  `listStyle`, `optionClassName`, `listWidth`, `listMaxHeight`). The cell stores
  plain text. "Dropdown" is also offered in the column type menu.
- Exported types: `ColumnType`, `TypeOptions`, `DropdownSettings`,
  `DropdownOption`, `OptionSearch`.

## 0.3.1 — 2026-12-11

### Added
- One-way touch scroll on `SpreadsheetTable` and `ListTable`: a finger drag moves
  the table up and down or sideways, never both at once. Up and down stays the
  browser's own scrolling; a drag that starts sideways is moved under the finger
  and glides on after it lifts. Parts that handle their own touch (column
  drag, resize grips) are left alone. On by default;
  `disableOneWayTouchScroll` turns it off. `useOneWayTouchScroll` is exported.
- `SpreadsheetTable`: `hideControls` allows hiding the controls above the grid
  (search, cell tools, actions) with a custom button on the host page. The
  controls stay mounted while hidden, so a search in progress is kept. The area
  carries `data-jt="controls"`.

## 0.3.0 — 2026-10-18

### Added
- Shift + mouse wheel scrolls `ListTable` and `SpreadsheetTable` sideways
  inside the table. At either edge the wheel goes to the page. The list's
  horizontal scrollbar is always drawn. `useHorizontalWheel` is exported.
- `ListTable` column formats: a Format choice per column in the columns menu
  (date patterns with `dd-MMM-yyyy` as the default and relative; number
  decimals, grouping, Indian lakh grouping and percent; currency with
  `minorUnits`; text truncate or wrap). Also `meta.format`, `dateFormat`,
  `locale`, `columnFormats` / `onColumnFormatsChange`, `columnVisibility` /
  `onColumnVisibilityChange`, `storageKey` (keeps both in `localStorage`),
  `exportFormatted`, and the `formatValue` helper. Sorting, search and filters
  use raw values. Formatting is done with `Intl` only, so no new dependency.
- `SpreadsheetTable`: `dateFormat` (default for date columns),
  `columnFormats` / `onColumnFormatsChange` (controlled per-column formats,
  reporting the user's number-format choices).

### Changed
- Date columns in `ListTable` now show `dd-MMM-yyyy` unless told otherwise.
- The spreadsheet grid lets horizontal overscroll reach the page.

## 0.2.0 — 2026-10-16

### Added
- `ListTable`: `getRowProps` (row `className`, `style`, `data-testid`, `data-*`;
  `data-row-id` is kept), expandable rows (`renderExpanded`, `expanded` /
  `onExpandedChange`, `getRowCanExpand`, `showExpandColumn`, or
  `row.toggleExpanded()` from a cell), `searchLabel`, translatable `labels`
  (`DEFAULT_LABELS`), `hideToolbar`, `hidePagination` (`true` or `'auto'`),
  `theme`, and column `meta.wrap`.
- Long cell text is cut with an ellipsis, and the full text shows as a tooltip.
- Dark mode for the list: `prefers-color-scheme`, `theme="dark"`,
  `data-theme="dark"` or a `.jtl-dark` ancestor, all through `--jtl-*` CSS
  variables.
- 44px hit areas for list buttons, inputs and the pager on touch screens.

### Changed
- `list.css` is plain CSS with every class prefixed `jtl-`; it no longer ships
  Tailwind utilities. `style.css` now includes the list styles too.
- The list draws its own icons, so it does not need `lucide-react`.
- **package.json:** `dependencies` is only `@tanstack/react-table`. The
  spreadsheet's libraries (`@tanstack/match-sorter-utils`, `date-fns`,
  `framer-motion`, `lucide-react`, `lz-string`, `react-colorful`,
  `react-day-picker`, `react-dropzone`) are optional `peerDependencies`;
  `SpreadsheetTable` users install them. `fflate` is bundled into `table.js`,
  so it moved to `devDependencies`.

## 0.1.0 — 2026-10-16

### Added
- `ListTable` and a lean `@jugaaadi/table/list` entry (with `@jugaaadi/table/list.css`):
  a read-only list with search, sorting, column filters, pagination, column
  show/hide/resize/pin and CSV export, about 13 KB minified instead of ~330 KB.
- Server-side mode for `ListTable`: `manual`, `rowCount`, controlled or
  uncontrolled `pagination`, `sorting`, `globalFilter`, `columnFilters` with
  `on…Change` callbacks (debounced search and filters), `loading`,
  `emptyMessage`.
- Row interaction: `onRowClick`, `getRowHref` (a real link per row; middle and
  modified clicks open a new tab), `getRowId`. Clicks on buttons, links and
  inputs inside custom cell renderers do not trigger `onRowClick`.
- Phone widths: the list scrolls sideways inside its own box and the first
  column stays pinned.
- `SpreadsheetTable` `readOnly` prop and per-column `meta.readOnly`.
- `npm test` (vitest + testing-library) and a GitHub Actions workflow that
  publishes to npm when a `v*` tag is pushed.

### Changed
- The library build has two entries: `dist/table.js` and `dist/list.js`.
  Package types now point at `dist/table.d.ts` / `dist/list.d.ts`.
