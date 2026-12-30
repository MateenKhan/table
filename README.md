# Table

A world-class, **spreadsheet-style data table for React** — editable cells,
formulas, rich column types, cell & border formatting, a query builder, find &
replace, shareable views, and a "build your own" blank sheet. It's a full
spreadsheet UI, not just a grid.

## Built on — and crediting — TanStack Table

This project is an **extension of [TanStack Table v9](https://tanstack.com/table)**.
It began life as the official TanStack Table **"kitchen-sink" example** and grew
into a complete spreadsheet on top of it — TanStack Table remains the core engine
(columns, sorting, filtering, grouping, pinning, pagination, the row model).

Enormous thanks to **[Tanner Linsley](https://github.com/tannerlinsley)** and the
**TanStack** team. If you use this project, please also star and support
[TanStack Table](https://github.com/TanStack/table) — none of this exists without
it. Attribution is preserved in [`LICENSE`](./LICENSE).

---

## TanStack Table v9 preview

The `0.6.0-next.0` candidate uses [TanStack Table 9.3.8](https://tanstack.com/table/latest/docs/framework/react/guide/migrating)
and requires Node 20+ and React 18+. Existing applications can stay on
`@jugaaadi/table@latest`. Once the preview is published, opt in with
`npm install @jugaaadi/table@next` and keep the same component and CSS imports.

Import `ColumnDef<TData, TValue>` from this package or its `/list` entry. Both
accept `sortingFn`, `sortFn` and the existing three-argument aggregation callback.
Saved sheet layouts and snapshots still use `left` and `right`. Custom renderers
can read `table.getState()`. For direct TanStack APIs, use v9 row-object types,
call methods on their row or column, and pass `start` or `end` to `column.pin`.
Raw v8 TanStack types are not interchangeable with v9 types.

Maintainers should keep `publishConfig.tag` set to `next` for previews. The
existing release workflow publishes on version tags. Verify the preview with
consuming applications before authorizing a separate stable release and
removing the preview tag setting.

## Install & use

```bash
# the full spreadsheet (SpreadsheetTable) — its libraries are optional peers
npm i @jugaaadi/table @tanstack/match-sorter-utils date-fns framer-motion lucide-react lz-string react-colorful react-day-picker react-dropzone

# lists only (ListTable from @jugaaadi/table/list) — nothing else to install
npm i @jugaaadi/table
```

```tsx
import { SpreadsheetTable } from '@jugaaadi/table'
import '@jugaaadi/table/style.css' // import the stylesheet once

const columns = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age' },
]
const data = [
  { name: 'Ada', age: 36 },
  { name: 'Alan', age: 41 },
]

export default function App() {
  return <SpreadsheetTable columns={columns} data={data} />
}
```

- Use the exported `ColumnDef` type for `columns`. Omit `columns` and `data` to start with a blank sheet.
- **`react` / `react-dom` 18+** are peer dependencies (bring your own).
- Import **`@jugaaadi/table/style.css` once** — the component ships its compiled styles, so you don't need Tailwind configured in your app.

### A quick blank N×M sheet

Give `rows` and `cols` instead of `columns`/`data` to drop the user into an empty sheet they fill in (columns `col1…colN`, editable, with **add row / add column** built in):

```tsx
<SpreadsheetTable rows={4} cols={4} onDataChange={(rows) => console.log(rows)} />
```

## Read-only list with server-side paging

For admin lists (orders, customers, payments…) use the lean **`ListTable`** from
`@jugaaadi/table/list`. It is read-only and ships no formulas, attachments or
spreadsheet export, and its only dependency is `@tanstack/react-table`. Search, sorting, column
filters, pagination, column show/hide/resize/pin and CSV export come built in.

```tsx
import { ListTable, type ColumnDef, type PaginationState, type SortingState } from '@jugaaadi/table/list'
import '@jugaaadi/table/list.css'

type Order = { id: string; customer: string; total: number; status: 'paid' | 'pending'; createdAt: string }

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })

const columns: ColumnDef<Order, any>[] = [
  { accessorKey: 'customer', header: 'Customer' },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ getValue }) => (
      <span className={getValue() === 'paid' ? 'badge-green' : 'badge-amber'}>{getValue()}</span>
    ),
  },
  { accessorKey: 'total', header: 'Total', meta: { align: 'right' }, cell: ({ getValue }) => money.format(getValue()) },
  { accessorKey: 'createdAt', header: 'Created', cell: ({ getValue }) => new Date(getValue()).toLocaleDateString() },
  {
    id: 'actions',
    header: '',
    enableSorting: false,
    cell: ({ row }) => <button onClick={() => refund(row.original.id)}>Refund</button>,
  },
]

export function Orders() {
  const [pagination, setPagination] = React.useState<PaginationState>({ pageIndex: 0, pageSize: 25 })
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [search, setSearch] = React.useState('')
  const { data, isLoading } = useOrders({ pagination, sorting, search })

  return (
    <ListTable
      manual
      columns={columns}
      data={data?.rows ?? []}
      rowCount={data?.total ?? 0}
      getRowId={(order) => order.id}
      pagination={pagination}
      onPaginationChange={setPagination}
      sorting={sorting}
      onSortingChange={setSorting}
      globalFilter={search}
      onGlobalFilterChange={setSearch}
      loading={isLoading}
      emptyMessage="No orders yet"
      getRowHref={(order) => `/admin/orders/${order.id}`}
      onRowClick={(order) => navigate(`/admin/orders/${order.id}`)}
    />
  )
}
```

- **`manual`** switches off local sorting, filtering and paging (TanStack
  `manualPagination` / `manualSorting` / `manualFiltering`); `data` is the page
  the server returned and **`rowCount`** drives the page count. Changing the
  search, sort or a column filter moves back to the first page.
- Every piece of state can be **controlled** (`pagination`, `sorting`,
  `globalFilter`, `columnFilters`) or left to the table; the `on…Change`
  callbacks receive the next value either way. Search and column filters are
  debounced (`searchDebounceMs`, default 300).
- **Cells** are ordinary TanStack `cell` renderers — badges, money, dates,
  buttons. A click on a button, link, input or anything marked
  `data-row-click-ignore` inside a cell never triggers `onRowClick`.
- **`getRowHref`** renders the first cell of each row as a real `<a href>`, so
  keyboard, middle-click, Ctrl/Cmd-click and "copy link" work; a middle-click
  anywhere on the row opens the link in a new tab. With `onRowClick` too, a plain
  click goes to `onRowClick` (use it for client-side routing).
- **Phones:** only the table scrolls sideways, and the first column stays pinned
  (`stickyFirstColumn`, default on). The toolbar and pager wrap.
- **Expandable rows:** pass `renderExpanded(row)` and a toggle column appears
  (or set `showExpandColumn={false}` and call `row.toggleExpanded()` from your
  own cell). `expanded` / `onExpandedChange` control it; `getRowCanExpand`
  limits which rows expand.
- **Per-row attributes:** `getRowProps(row)` returns `className`, `style`,
  `data-testid` and any `data-*`; `data-row-id` is always the row id.
- **Long text** is cut with an ellipsis and the full text in a tooltip; set
  `meta: { wrap: true }` on a column to wrap it instead.
- **Labels** are all replaceable for translation: `searchLabel`,
  `searchPlaceholder`, `emptyMessage` and `labels` (pager buttons, "Rows",
  the "1–25 of 300" text, filter and expand labels — see `DEFAULT_LABELS`).
  `hideToolbar` and `hidePagination` (`true`, or `'auto'` to hide the pager
  when everything fits on one page) remove the chrome.
- **Theming:** every class is prefixed `jtl-` and `list.css` sets no global
  styles. Colours are CSS variables on `.jtl-root` (`--jtl-bg`, `--jtl-fg`,
  `--jtl-border`, `--jtl-bg-hover`, `--jtl-focus`, `--jtl-radius`, `--jtl-font`
  …). Dark mode follows `prefers-color-scheme`; force it with `theme="dark"` /
  `theme="light"`, or a `data-theme="dark"` / `.jtl-dark` ancestor.
- **Touch:** buttons, inputs and the pager get a 44px hit area on touch screens.
- **Horizontal scrolling:** Shift + mouse wheel scrolls the table sideways
  (trackpads scroll sideways natively). At either edge the wheel passes to the
  page. The horizontal scrollbar is always drawn. SpreadsheetTable does the same.
- **Column formats:** the columns menu gives each column a Format choice by
  type: dates (`dd-MMM-yyyy` by default, e.g. 18-Oct-2026; `dd-MMM-yyyy HH:mm`,
  `dd/MM/yyyy`, `yyyy-MM-dd`, relative), numbers (decimals, grouping, Indian
  lakh grouping, percent), currency (standard, Indian grouping, no decimals)
  and text (truncate / wrap). Date and text columns are detected from the data;
  number columns show raw values until a format is picked or set. Set
  defaults per column with `meta.format`, for example
  `{ kind: 'currency', currency: 'INR', minorUnits: true }` (`minorUnits`: the
  value is in paise/cents), and set the table-wide date default with
  `dateFormat`. The user's choices come back through `columnFormats` /
  `onColumnFormatsChange` (and `columnVisibility` / `onColumnVisibilityChange`)
  for apps that save them, or pass `storageKey` to keep both in the browser.
  Sorting, search and filters use the raw values. CSV export is raw unless you
  set `exportFormatted`. Custom `cell` renderers draw their own output; they
  can use the exported `formatValue(value, format)`.
- `ListTable` is also exported from `@jugaaadi/table`, but importing it from
  there pulls in spreadsheet code; use `@jugaaadi/table/list`.

| Prop | Type | Description |
| --- | --- | --- |
| `columns`, `data` | `ColumnDef[]`, `TData[]` | Columns and the rows to show (one page in `manual` mode). |
| `getRowId` | `(row, index) => string` | Stable row ids (rendered as `data-row-id`). |
| `onRowClick` | `(row, index, event) => void` | Row activation by click, or Enter/Space on a focused row. |
| `getRowHref` | `(row) => string \| undefined` | Real link per row. |
| `getRowProps` | `(row, index) => RowProps` | Extra row attributes (`className`, `style`, `data-*`). |
| `renderExpanded` / `expanded` / `onExpandedChange` | `(row, index) => ReactNode`, `ExpandedState` | Detail rows; `getRowCanExpand`, `showExpandColumn`. |
| `manual` | `boolean` | Server-side mode. |
| `rowCount` | `number` | Total rows on the server (`manual` only). |
| `pagination` / `onPaginationChange` | `{ pageIndex, pageSize }` | Page state. `pageSize` (default 25) and `pageSizeOptions` set the uncontrolled start and the picker. |
| `sorting` / `onSortingChange` | `SortingState` | Sort state. |
| `globalFilter` / `onGlobalFilterChange` | `string` | Search box. |
| `columnFilters` / `onColumnFiltersChange` | `ColumnFiltersState` | Per-column filters (toolbar filter button). |
| `loading`, `emptyMessage` | `boolean`, `ReactNode` | Loading and empty states. |
| `exportFileName` | `string \| false` | CSV export of the visible columns (the current page in `manual` mode); `false` hides it. |
| `searchLabel`, `searchPlaceholder`, `labels` | `string`, `Partial<ListLabels>` | Text for translation. |
| `hideToolbar`, `hidePagination` | `boolean`, `boolean \| 'auto'` | Hide the toolbar / pager. |
| `theme` | `'light' \| 'dark'` | Force a theme (default: follow the system). |
| `columnFormats` / `onColumnFormatsChange` | `ColumnFormats` | Per-column formats chosen by the user. |
| `dateFormat`, `locale` | `DatePattern`, `string` | Table-wide date default (`dd-MMM-yyyy`) and `Intl` locale. |
| `columnVisibility` / `onColumnVisibilityChange` | `VisibilityState` | Shown / hidden columns. |
| `storageKey` | `string` | Keep visibility and formats in `localStorage` under this key. |
| `exportFormatted` | `boolean` | Export the formatted text instead of raw values. |
| `toolbar`, `className`, `caption` | | Extra toolbar content (e.g. a "New order" button), root classes, an accessible caption. |

Column `meta.align` (`'left' | 'center' | 'right'`) aligns a column; `meta.wrap` wraps it.

### Read-only spreadsheet

`<SpreadsheetTable readOnly … />` keeps the full spreadsheet for viewing —
search, find, sort, filter, group, column show/hide/resize/pin, export — and
removes editing: typing, paste, fill, clear, formulas, formatting, add / rename
/ delete columns and rows, import, find & replace. A single column can be locked
with `meta: { readOnly: true }`.

## Props & events

| Prop | Type | Description |
| --- | --- | --- |
| `columns` | `ColumnDef[]` | Column definitions. Omit for a blank sheet. |
| `data` | `Row[]` | Initial rows (`Row = Record<string, unknown>`). |
| `rows`, `cols` | `number` | Blank-sheet size when no `columns`/`data` are given. |
| `readOnly` | `boolean` | View-only sheet: no editing, formulas, formatting, structure changes or import. Per column: `meta.readOnly`. |
| `dateFormat` | `string` | date-fns pattern for date columns that set no `meta.dateFormat` (e.g. `'dd-MMM-yyyy'`). |
| `columnFormats` / `onColumnFormatsChange` | `Record<columnId, TypeOptions \| presetId>` | Controlled per-column formats (`decimals`, `currency`, `locale: 'en-IN'` for lakh grouping, `useGrouping`, `dateFormat`, …). The user's choices from the number-format picker are reported here. |
| `pageSize` | `number` | Rows per page (defaults to every row passed). |
| `onDataChange` | `(rows) => void` | Fires after any change with **all** current rows — the way to read edits back out. Not fired on initial mount. |
| `onCellChange` | `(rowIndex, columnId, value) => void` | Fires **per cell** whose value changes (typing, fill, paste, clear, undo/redo). |
| `onColumnChange` | `(columns: ColumnInfo[]) => void` | Fires when columns change (add/remove/rename/retype/reorder/hide). |
| `onSelectionChange` | `(scope: SelectionScope) => void` | Fires when the selection changes (`kind` + row indices + column ids). |
| `onCellActivate` | `(info: CellEventInfo) => void` | Fires when a cell becomes active **by click or keyboard** — ideal for triggering an animation elsewhere in your app. |
| `onCellClick` | `(info, event) => void` | Cell click, with the native `MouseEvent`. |
| `onCellKeyDown` | `(info, event) => void` | Key pressed while a cell is active, with the native `KeyboardEvent`. |
| `onColumnHeaderClick` | `(columnId, event) => void` | A column header / letter (A, B, C…) was clicked. |
| `onRowHeaderClick` | `(rowIndex, event) => void` | A row-number gutter (1, 2, 3…) was clicked. |
| `maxFileSize` | `number` | Grid-wide max **upload** size in **bytes**. A per-column `meta.maxFileSize` wins over it. **Undefined = no limit** — there is no built-in default. |
| `onFileSizeLimitExceeded` | `(info: FileSizeLimitInfo) => boolean \| Promise<boolean>` | Called when an upload is over the limit. Return/resolve `true` to **keep**, `false` to **reject**. Omit to get the built-in agree/reject popup. |
| `onUploadToServer` | `(info: UploadToServerInfo) => void` | When set, an **upload-to-server button** appears on filled attachment cells; clicking it calls this with the attachment + original `File`. **No networking is shipped — you own the upload.** |
| `onUploadClick` / `onUploadKeyDown` / `onUploadMouseDown` / `onUploadMouseUp` / `onUploadDrop` | `(event, info: UploadCellInfo) => void` | Low-level upload interaction events, each with the native DOM event + the cell. |
| `exportEmbedLimit` | `number` | Max **bytes per attachment inline-embedded** into an exported `.json`/`.html`. Larger ones export as references. **Undefined = embed everything.** |
| `hideControls` | `boolean` | Hides the controls above the grid (search, cell tools, actions) so the host page can show and hide them with its own button. They stay mounted, so a search or a half-typed value is kept. Default `false`. |
| `disableOneWayTouchScroll` | `boolean` | Turns off one-way touch scroll (a finger drag moves the grid up and down or sideways, never both). Default `false`. |
| `virtualRows` | `boolean` | Draws only the rows on screen, plus a few either side, instead of every row. Use it for tables with hundreds of rows. Keyboard moves and find scroll to rows that are not drawn; a cell being edited stays alive when scrolled away. Off by default; not applied while cells are merged. |
| `classNames` | `TableClassNames` | Per-part extra classes: `root`, `toolbar`, `tooltip`, `popup`, `toast`, `lightbox`. See [Theming](#theming--css-override). |

`CellEventInfo` is `{ rowIndex, columnId, value }`; `ColumnInfo` is `{ id, header, type? }`;
`FileSizeLimitInfo` is `{ file, limit, rowIndex, columnId }`; `UploadToServerInfo` is
`{ attachment, file, rowIndex, columnId }`; `UploadCellInfo` is `{ rowIndex, columnId }`.
All types are exported alongside the component.

```tsx
// e.g. run an animation in your own component when a cell is clicked / focused
<SpreadsheetTable
  columns={columns}
  data={data}
  onCellActivate={({ rowIndex, columnId }) => myAnimation.trigger(rowIndex, columnId)}
  onDataChange={(rows) => save(rows)}
/>
```

---

## Media, uploads & attachments

Any column can hold **images, videos, audio, documents — any file at all**. Declare
it with a column `meta.type`:

```tsx
const columns = [
  { accessorKey: 'name',   header: 'Name' },
  { accessorKey: 'avatar', header: 'Avatar', meta: { type: 'image' } },     // images only
  { accessorKey: 'clip',   header: 'Clip',   meta: { type: 'file' } },      // ANY file (video, pdf, zip…)
]
```

- **`type: 'image'`** — accepts images; renders a thumbnail + click-to-zoom lightbox.
- **`type: 'file'`** — accepts **any** file. Images/videos/audio get an inline
  player in the lightbox; everything else is a download chip with an icon + size.
- Upload three ways: **click** (file picker), **drag-and-drop**, or **paste** into
  the active cell. Restrict the picker with `meta.accept` (e.g. `'video/*'`, `'.pdf,.zip'`).

### File-size limits — no hard-coded caps

There is **no built-in size limit**. You set one, per column or grid-wide, and you
decide what happens when a file is over it.

```tsx
const columns = [
  // per-column cap (bytes) — wins over the grid-wide prop
  { accessorKey: 'avatar', header: 'Avatar', meta: { type: 'image', maxFileSize: 5 * 1024 * 1024 } },
]

<SpreadsheetTable
  columns={columns}
  // grid-wide fallback cap (bytes); omit for unlimited
  maxFileSize={20 * 1024 * 1024}

  // OPTION A — omit onFileSizeLimitExceeded: a built-in, fully themeable
  // agree/reject popup asks "File is larger than allowed — add anyway?"

  // OPTION B — own the decision (sync or async). true = keep, false = reject.
  onFileSizeLimitExceeded={({ file, limit, rowIndex, columnId }) => {
    return myDialog.confirm(`${file.name} is ${file.size}B (max ${limit}B). Keep it?`)
    // ...or `return false` to always reject, or return a Promise<boolean>.
  }}
/>
```

### Upload-to-server button (bring your own backend)

The grid ships **zero networking**. Provide `onUploadToServer` and an upload button
appears on every filled attachment cell; clicking it hands you the attachment and
the original `File` so you can do the upload however you like:

```tsx
<SpreadsheetTable
  columns={columns}
  onUploadToServer={async ({ attachment, file, rowIndex, columnId }) => {
    if (!file) return
    const body = new FormData()
    body.append('file', file)
    await fetch('/api/upload', { method: 'POST', body })
  }}
/>
```

### Low-level upload events

Observe the raw interaction on any attachment cell — each fires with the native
event and `{ rowIndex, columnId }`:

```tsx
<SpreadsheetTable
  columns={columns}
  onUploadClick={(e, cell) => …}
  onUploadKeyDown={(e, cell) => …}
  onUploadMouseDown={(e, cell) => …}
  onUploadMouseUp={(e, cell) => …}
  onUploadDrop={(e, cell) => …}
/>
```

---

## Dropdown cells

A column with `meta: { type: 'dropdown' }` edits through a searchable list. The
cell still stores plain text, so sorting, grouping, filters, copy and paste, fill
and export work as they do for a text column, and an existing text column can be
switched over with no conversion.

```tsx
const columns = [
  { accessorKey: 'name', header: 'Name', meta: { type: 'dropdown', dropdown: { searchColumns: ['section', 'brand'] } } },
  { accessorKey: 'unit', header: 'Unit', meta: { type: 'dropdown' } },
  { accessorKey: 'grade', header: 'Grade', meta: { type: 'dropdown', dropdown: { options: ['A', 'B', 'C'], optionsFromColumn: false, allowNew: false } } },
]
```

Typing narrows the list. Matches that contain the typed words come first (exact,
then start of the entry, start of a word, anywhere); from the third letter,
pieces of words (`plywd`, `hmrmdf`) and one wrong letter (`gurjen`) also match,
listed below. The matched letters are bold. When nothing matches exactly the last
row reads Add “what you typed”; picking it stores the text, and the next cell
lists it. Arrow keys move, Enter or Tab picks, Escape cancels, an empty box
clears the cell. A formula (`=…`) is left alone.

All settings are optional and live under `meta.dropdown`:

| Setting | Type | Default | What it does |
|---|---|---|---|
| `options` | `string[]` | none | A fixed list from the page, listed first. |
| `optionsFromColumn` | `boolean` | `true` | Also list every distinct value already in the column. |
| `allowNew` | `boolean` | `true` | Offer typed text that is not in the list as a new entry. `false` accepts list entries only. |
| `search` | `'fuzzy' \| 'contains' \| (query, option) => number \| null` | `'fuzzy'` | The match style, or your own rule: return a score (higher first) or `null` for no match. |
| `searchDelayMs` | `number` | `0` up to 2,000 entries, `150` above | Wait this long after the last keystroke before searching, for example `300`. Enter during the wait still takes the best match. |
| `searchColumns` | `string[]` | none | Other columns of the same rows to search too; what matched there is shown small beside the entry. |
| `onOptionAdded` | `(value, columnId) => void` | none | Called when someone adds a new entry. |
| `inputClassName`, `inputStyle` | `string`, `CSSProperties` | none | Added to the cell's text box while the list is open: border, font, colour, padding, anything CSS. |
| `listClassName`, `listStyle` | `string`, `CSSProperties` | none | Added to the list panel. |
| `optionClassName` | `string` | none | Added to every row of the list. |
| `listWidth` | `number \| string` | the cell's width, at least 220 px | Width of the list. |
| `listMaxHeight` | `number` | `280` | Tallest the list grows, in px, before it scrolls. |

The list is also reachable from CSS as `[data-jt="dropdown-list"]`,
`[data-jt="dropdown-option"]`, `[data-jt="dropdown-add"]` and
`[data-jt="dropdown-empty"]`; the highlighted row carries `aria-selected="true"`.

## Import / export (with media)

**Export** the full view from the ⚙️ Settings → *Export & share* tab. Every path
captures the **complete view** — rows, formulas, **formatting (fill + text colors,
fonts, borders, alignment)**, column types, layout and merges — they differ only in
how the **media** travels:

- **`.zip`** *(best for media)* — a `view.json` **plus a `files/` folder of the real
  media files**, each linked from the JSON by name (`archivePath`). Re-import the
  whole `.zip` and every image/video/file is restored. This is the "real files,
  referenced by name" format.
- **`.json`** — one self-contained file; media is inlined as base64 `data:` URLs, so
  it opens anywhere but the file can get large.
- **`.html`** — a self-opening share page that reopens the app with this exact view.
- **Import** a previously exported `.zip`, `.json` or `.html` back in — media and all.

**Import is a true clone — identical down to the view state.** The export captures
the *entire* table, and import rebuilds all of it, so a view imported from a
completely different table (different columns, groups and types) turns the target
into an exact copy. What round-trips:

- **Column structure** — grouped headers, column order, per-column types, sizes,
  the row-select column, and computed (`accessorFn`) columns (their values are
  resolved into the data on export).
- **Data & media** — every cell, plus images / video / files (`.zip` keeps them
  as real files; `.json`/`.html` inline them).
- **Formatting** — fill + text colors, fonts, borders, alignment (per cell / row /
  column).
- **View state** — sorting, grouping, column filters, the search query, column
  visibility, pinning, column sizing, row pinning, per-row heights, row selection,
  and the page size.
- **Formulas** — including any **custom functions** the formulas call, and any
  **custom column-type presets** (units) a column uses, so both still work on
  another machine.

What a `.zip` contains:

```
table-view.zip
├── view.json                     # full snapshot; attachments link to files/ by name
├── files/
│   └── avatar/0-logo.png         # the real media, one file per attachment
└── README.txt
```

For the `.json`/`.html` paths, control how much media is inlined with
**`exportEmbedLimit`** (bytes): attachments larger than the cap export as references
instead of ballooning the file. Omit it to embed everything regardless of size. (The
`.zip` path always keeps media as real files, so this doesn't apply there.)

```tsx
<SpreadsheetTable columns={columns} exportEmbedLimit={50 * 1024 * 1024} />
```

> While editing, media lives in fast session-scoped `blob:` URLs; export reads the
> real bytes only at save time (into `files/` for `.zip`, or `data:` URLs for
> `.json`), so runtime stays snappy.

---

## Theming & CSS override

Every surface — **the whole app, and the portalled popups, tooltips and toasts** —
is restyleable, three ways you can mix freely.

### 1. Recolor with CSS variables

Set any `--jt-*` variable. On `:root` it reaches the portalled surfaces too (they
mount on `<body>`); on `.jt-root` it scopes to the grid.

```css
:root {
  --jt-accent: #7c3aed;        /* brand / focus */
  --jt-tooltip-bg: #111827;
  --jt-popup-bg: #ffffff;
  --jt-popup-radius: 0.75rem;
}
```

| Variable | Styles |
| --- | --- |
| `--jt-accent`, `--jt-accent-contrast` | Brand: selection outline, range fill, fill handle, the typing box, keyboard-focus ring |
| `--jt-surface`, `--jt-text` | App root surface + text |
| `--jt-tooltip-bg`, `--jt-tooltip-fg`, `--jt-tooltip-radius` | Tooltips |
| `--jt-popup-bg`, `--jt-popup-fg`, `--jt-popup-border`, `--jt-popup-radius`, `--jt-overlay` | Popups / dialogs (incl. the size-limit popup) |
| `--jt-toast-bg`, `--jt-toast-fg`, `--jt-toast-radius` | Toasts |
| `--jt-lightbox-overlay` | Media lightbox backdrop |

### 2. Restyle anything via `data-jt` attributes

Every surface carries a stable `data-jt="<part>"` you can target with **any** CSS —
these rules win over the library's own styles, even on the portalled surfaces:

```css
.jt-root [data-jt="toolbar"] { border-bottom: 1px solid #eee; }
[data-jt="tooltip"] { box-shadow: 0 4px 20px rgba(0,0,0,.25); }
[data-jt="popup"]   { border: 2px solid #7c3aed; }
[data-jt="toast"]   { font-family: ui-monospace, monospace; }
```

Parts: `root`, `toolbar`, `tooltip`, `popup` (+ `popup-overlay`), `toast`, `lightbox`.

### 3. Inject classes with `classNames`

Merge your own classes (Tailwind or otherwise) onto each part:

```tsx
<SpreadsheetTable
  columns={columns}
  classNames={{
    root: 'rounded-xl shadow',
    tooltip: 'font-mono',
    popup: 'border-2 border-violet-500',
  }}
/>
```

You must import the stylesheet once for any of this to apply:

```tsx
import '@jugaaadi/table/style.css'
```

---

## Features

### Cells & editing
- **Excel-style editing** — click to select, type to edit, `Enter`/`Tab` to move,
  keyboard navigation, and a **fill handle** for drag-fill.
- **One typing box, as in Google Sheets** — double-click a cell and the whole
  cell is the text box. It grows sideways with the text, stops at the edge of the
  table, then wraps and grows downwards.
- **Line breaks in a cell** — `Ctrl+Enter` (or `Alt+Enter` / `Cmd+Enter`) starts
  a new line while typing in a text cell; the saved cell shows its lines and the
  row grows to fit them.
- **Selection** — single cell, range, whole row, whole column, or the entire grid
  (Excel-style header/gutter clicks); the selection overlay never bleeds over the
  sticky header on scroll.
- **Copy / paste**, and **Clear** (empties the selection, with a confirm).
- **Undo / redo** history for edits and formulas.

### Formulas
- `=A1+B2` A1-style references, plus **column-name references** (e.g. `age1`).
- **Custom functions** you define and reuse.
- **Live highlighting** of the cells a formula references while you type it.

### Column types
- **Text, number, decimal, currency, date, date-time**, and **units**
  (feet, inches, mm, degrees, …) rendered with their symbols.
- **User-defined custom units** via a type registry.
- **Media columns** (`image` / `file`) for **any file — images, video, audio,
  docs** — with click / drag-drop / paste upload, inline players, a lightbox,
  per-file **size limits**, an **upload-to-server** hook, and media-embedding
  **export**. See [Media, uploads & attachments](#media-uploads--attachments).
- **Mixed-content columns** that accept **images / files / text** in one column.
- **Dropdown cells** — a searchable list editor with fuzzy search and
  add-a-new-entry. See [Dropdown cells](#dropdown-cells).

### Formatting
- Per-cell **fill color** and **text color** (palette + custom hex).
- **Text alignment** (left / center / right).
- **Drawable borders** — per-side, with color, style, and width (S / M / L or a
  custom 1–10).
- **Font size** and **font family**.

### Columns & rows
- **Resize**, **drag-reorder**, **pin / freeze**, **group**, **sort**,
  **hide / show**, and **merge / combine** columns.
- **Insert columns** left / right of any selected column, and **insert rows**
  above / below any selected row (from the contextual strip) — works on any
  table, grouped or flat, built-in or your own.
- Per-column **type** picker and an **Arrange** menu (pin / sort / group).
- **Column menu arrow** — select a column and its letter shows a small arrow
  that opens the column menu (type, insert, delete, hide, pin, sort, group), the
  same one as right-click. Works on a phone and with the controls hidden.
- **Freeze / lock rows** (with a lock indicator), per-**row height** (S / M / L),
  **delete row**, and **promote a row to the header**.

### Search, query & data ops
- A **token-based query builder** with schema-driven suggestions and common
  shortcuts, plus **saved queries**.
- **Find & replace** across the sheet.
- **Compact pagination**.
- **Format profiles** — save and reapply a view's formatting.

### Build-your-own sheet & persistence
- **Blank-sheet mode** — "Delete all" clears to a generic editable sheet: rename
  headers, add / insert / delete rows and columns, use-row-as-header.
- **Persistence** — a sheet you build **survives reloads** (localStorage); the
  demo data stays ephemeral, and **Restore** brings it back.
- **Export & share** — export the full view + data (**including embedded media**)
  as **JSON**, or a **shareable page** that opens with your exact columns, data,
  and formatting. See [Import / export](#import--export-with-media).

### UI / UX
- A single, **consolidated toolbar**: one contextual **Format** group whose icons
  appear/disappear with the selection, plus colour-coded **Pagination / Tools /
  Danger** groups; every control is icon-only with tooltips.
- **Responsive** — search / actions split on wide screens, wrap on narrow ones,
  and a **"⋯" overflow menu** collapses groups that don't fit.
- **Light / dark theme aware**, reduced-motion-safe animation, and accessible
  labels throughout.
- **Fast with many rows** — `virtualRows` draws only the rows on screen, and
  selecting a cell or dragging a column or row border redraws only what changed.
- **One-way touch scroll** — on a phone a finger drag moves the table up and
  down or sideways, never both at once.

---

## Run it locally

```bash
npm install
npm start          # dev server on http://localhost:5173
```

Other scripts:

```bash
npm run build      # production build to dist/
npm run serve      # preview the production build
npm run build:lib  # the npm library (dist/table.js, dist/list.js, style.css, list.css)
npm test           # vitest component tests
npm run typecheck
```

### Configuration

- **`VITE_APP_URL`** — the public origin that **Export & Share** links open
  against. Defaults to the current origin (`http://localhost:5173` in dev); set it
  to your deployed URL at build/deploy time.

> **Note on images:** while editing, uploaded media lives in session-scoped
> `blob:` URLs (fast, but gone on reload). **Exporting embeds it as `data:` URLs**
> so it travels inside the file (see [Import / export](#import--export-with-media)
> and `exportEmbedLimit`). For live persistence across reloads, wire
> `onUploadToServer` to your backend, or the attachment store to IndexedDB (see
> [`INTEGRATING.md`](./INTEGRATING.md)).

---

## Tech stack

React 18 · TypeScript · Vite 6 · **[TanStack Table v9](https://tanstack.com/table)** ·
Tailwind CSS · Framer Motion · react-colorful · react-day-picker · react-dropzone ·
fflate · lz-string.

## Contributing

Found a bug, or think a feature is genuinely needed? **Feel free to open a pull
request** on [github.com/MateenKhan/Table](https://github.com/MateenKhan/Table).
Keep changes focused and include a short description of the use case so it's easy
to review.

## Disclaimer

This software is provided **"as is", without warranty of any kind**, express or
implied. You use it at your own risk. The author (**Mateen Khan**) is **not
responsible or liable for any use of this library, or for any damage, data loss,
or other loss** arising from its use, in any project or context. It is your
responsibility to test and validate it for your own needs before relying on it.

## License

[MIT](./LICENSE) © 2026 Mateen Khan. Portions © TanStack Table
([Tanner Linsley](https://github.com/tannerlinsley)) — see [`LICENSE`](./LICENSE).
