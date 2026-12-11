import React from 'react'
import {
  Table2,
  Calculator,
  Merge,
  Columns3,
  Search,
  Paintbrush,
  Download,
  Undo2,
  Pin,
  GripVertical,
  Rows3,
  FileSpreadsheet,
  ListFilter,
  WrapText,
  Zap,
  ChevronDown,
  ChevronUp,
  Github,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react'

const FEATURES = [
  { icon: Table2, title: 'Editable Cells', desc: '15+ built-in column types including text, number, date, select, checkbox, rating, currency, percentage, email, URL, phone, image, file, color, and progress. Each type has custom rendering, validation, and inline editing.' },
  { icon: Calculator, title: 'Formula Engine', desc: 'Supports SUM, AVERAGE, COUNT, MIN, MAX, IF, CONCATENATE, and more. Reference cells across sheets using the @ syntax (e.g. @Sheet2!A1). Formulas auto-recalculate when dependencies change.' },
  { icon: Merge, title: 'Cell Merging', desc: 'Merge cells across rows and columns using the toolbar button or right-click context menu. Full colspan and rowspan support with proper rendering at any table size.' },
  { icon: Paintbrush, title: 'Rich Formatting', desc: 'Apply background and text colors, border styles, font families, bold/italic/underline, and text alignment. Number formatting for currency, percentages, and custom patterns.' },
  { icon: Search, title: 'Find & Replace', desc: 'Search across all sheets in the workbook and navigate between matches. Replace individual occurrences or perform bulk replacements across the entire dataset.' },
  { icon: Download, title: 'CSV Export & Import', desc: 'One-click CSV export with proper value escaping for safe data interchange. Import CSV files directly to populate the table. Handles special characters and multiline cell values.' },
  { icon: Undo2, title: 'Undo / Redo', desc: 'Complete action history with unlimited undo and redo. Every cell edit, formatting change, merge operation, and structural change is tracked and reversible.' },
  { icon: Pin, title: 'Column Pinning & Sorting', desc: 'Pin columns to the left or right edge so they stay visible during horizontal scroll. Sort by any column, group rows by values, and resize column widths freely.' },
  { icon: Rows3, title: 'Row Freezing & Pagination', desc: 'Freeze header rows so they remain visible as users scroll vertically. Built-in pagination with configurable page sizes for large datasets.' },
  { icon: FileSpreadsheet, title: 'Blank Sheet Mode', desc: 'Start from an empty spreadsheet and build your own structure. Add columns with any type, enter data freely, and apply formulas — like a mini Excel inside your React app.' },
  { icon: Columns3, title: 'List Mode', desc: 'A read-only tabular display mode with horizontal wheel scrolling, column-specific formatting, and expandable detail rows. Ideal for dashboards and data presentation views.' },
  { icon: GripVertical, title: 'Row Drag & Drop', desc: 'Reorder rows by dragging handles. Supports multi-row selection for batch reordering. Visual drop indicators show the exact insertion point during the drag.' },
  { icon: ListFilter, title: 'Dropdown Cells', desc: 'Give a column a searchable list editor. The list is the column\'s own values, a list you pass in, or both. Search finds partial and misspelled matches, and text that is not in the list can be added as a new entry.' },
  { icon: WrapText, title: 'Sheets-style Cell Editor', desc: 'Double-click a cell and the whole cell becomes the text box. It grows sideways with the text, then wraps and grows downwards at the edge of the table. Ctrl+Enter starts a new line inside a cell, and the row grows to show every line.' },
  { icon: Zap, title: 'Fast With Many Rows', desc: 'Turn on virtualRows and only the rows on screen are drawn, so a table with hundreds of rows opens, selects and edits as fast as a short one. Selecting a cell or dragging a column border redraws only what changed.' },
]

const FAQS: { q: string; a: string }[] = [
  { q: 'Is Jugaaadi Table free to use?', a: 'Yes. Jugaaadi Table is completely free and open source under the MIT license. You can use it in personal and commercial projects without restrictions.' },
  { q: 'Does it support formulas like Excel?', a: 'Yes. The built-in formula engine supports SUM, AVERAGE, COUNT, MIN, MAX, IF, CONCATENATE, and more. You can also reference cells across sheets using the @ syntax (e.g. @Sheet2!A1).' },
  { q: 'Can I merge cells?', a: 'Yes. Jugaaadi Table supports cell merging with both colspan and rowspan. Select multiple cells and use the merge button in the toolbar, or right-click for the context menu.' },
  { q: 'Does it work with Next.js?', a: 'Yes. Jugaaadi Table is a standard React component that works with Next.js, Remix, Vite, Create React App, and any other React framework. Import it and use it like any other component.' },
  { q: 'How many rows can it handle?', a: 'Set the virtualRows prop and only the rows on screen are drawn, so a long table opens, selects and edits as fast as a short one. Built-in pagination handles very large datasets: the demo loads 1,000 rows, and tens of thousands work with pagination enabled.' },
  { q: 'Can a cell hold more than one line of text?', a: 'Yes. While typing in a text cell, press Ctrl+Enter (or Alt+Enter, or Cmd+Enter on a Mac) to start a new line. The saved cell shows every line and its row grows to fit. Enter on its own still saves the cell.' },
  { q: 'Does it have dropdown or select cells?', a: 'Yes. Set a column\'s type to dropdown and it edits through a searchable list of the column\'s own values, your own list, or both. Search matches partial and misspelled text, and new entries can be added by typing them.' },
  { q: 'What column types are available?', a: 'Over 15 built-in types: text, number, date, select, multi-select, checkbox, rating, currency, percentage, email, URL, phone, image, file, color, and progress. Each type has custom rendering, editing, and validation.' },
  { q: 'Can I export data to CSV?', a: 'Yes. One-click CSV export with proper value escaping. You can also import CSV files to populate the table.' },
  { q: 'Is it built on TanStack Table?', a: 'Yes. Jugaaadi Table extends TanStack Table v8 with a rich editing layer — formulas, formatting, cell merging, and more — while keeping the full power of TanStack\'s sorting, filtering, grouping, and pagination.' },
]

function CopyInstallButton() {
  const [copied, setCopied] = React.useState(false)
  const cmd = 'npm install @jugaaadi/table'
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(cmd).then(() => {
          setCopied(true)
          setTimeout(() => setCopied(false), 2000)
        })
      }}
      className="group inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 font-mono text-sm text-gray-100 transition hover:bg-gray-800"
      title="Copy install command"
    >
      <span className="text-gray-400">$</span>
      <span>{cmd}</span>
      {copied ? (
        <Check size={14} className="text-emerald-400" />
      ) : (
        <Copy size={14} className="text-gray-500 group-hover:text-gray-300" />
      )}
    </button>
  )
}

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = React.useState(false)
  return (
    <div className="border-b border-gray-200">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between py-4 text-left text-base font-medium text-gray-900 hover:text-sky-600 transition-colors"
        aria-expanded={open}
      >
        {q}
        {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>
      {open && <p className="pb-4 text-sm leading-relaxed text-gray-600">{a}</p>}
    </div>
  )
}

export default function LandingPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-900">
      {/* Hero */}
      <header className="bg-gradient-to-br from-sky-500 to-sky-600 text-white px-4 py-12 sm:py-16">
        <div className="mx-auto max-w-5xl text-center">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
            Jugaaadi Table
          </h1>
          <p className="mt-4 text-lg sm:text-xl text-sky-100 max-w-2xl mx-auto">
            A free, open-source React spreadsheet component with formulas, cell merging,
            15+ column types, formatting, and CSV export. Built on TanStack Table v8.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {['Formulas', 'Merge Cells', '15+ Column Types', 'CSV Export', 'Formatting', 'Undo/Redo'].map(
              (badge) => (
                <span
                  key={badge}
                  className="rounded-full bg-white/15 px-3 py-1 text-sm font-medium backdrop-blur-sm"
                >
                  {badge}
                </span>
              ),
            )}
          </div>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <CopyInstallButton />
            <div className="flex gap-3">
              <a
                href="/docs/intro/"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-sky-600 transition hover:bg-sky-50"
              >
                Get Started
              </a>
              <a
                href="https://github.com/MateenKhan/table"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-4 py-2.5 text-sm font-medium backdrop-blur-sm transition hover:bg-white/25"
              >
                <Github size={16} /> GitHub
              </a>
              <a
                href="https://www.npmjs.com/package/@jugaaadi/table"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-4 py-2.5 text-sm font-medium backdrop-blur-sm transition hover:bg-white/25"
              >
                npm <ExternalLink size={14} />
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main>
        {/* Intro */}
        <section className="px-4 py-10 sm:py-12 bg-white">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-base sm:text-lg leading-relaxed text-gray-700">
              <strong>Jugaaadi Table</strong> is an open-source React data grid and editable table
              component that brings spreadsheet-level functionality to your React app. It supports
              formulas with cross-sheet references, cell merging, 15+ column types, rich formatting,
              find &amp; replace, CSV export, undo/redo, and a blank-sheet mode for building
              spreadsheets from scratch. Written in TypeScript and built on{' '}
              <a href="https://tanstack.com/table" target="_blank" rel="noopener noreferrer" className="text-sky-600 hover:underline">TanStack Table v8</a>,
              it works with Next.js, Remix, Vite, and any React framework.
            </p>
            <nav className="mt-4 flex flex-wrap justify-center gap-4 text-sm" aria-label="Quick links">
              <a href="/docs/" className="text-sky-600 font-medium hover:underline">Documentation</a>
              <a href="/docs/intro/" className="text-sky-600 font-medium hover:underline">Getting Started</a>
              <a href="/docs/integrating/" className="text-sky-600 font-medium hover:underline">Integration Guide</a>
            </nav>
          </div>
        </section>

        {/* Demo */}
        <section className="px-2 sm:px-4 py-6">
          <h2 className="text-center text-2xl font-semibold text-gray-800 mb-4">
            Interactive Demo
          </h2>
          <div className="mx-auto max-w-[1400px] h-[70vh] min-h-[500px] rounded-xl border border-gray-200 shadow-lg overflow-hidden">
            {children}
          </div>
        </section>

        {/* Features */}
        <section className="px-4 py-12 sm:py-16 bg-gray-50">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center text-2xl sm:text-3xl font-semibold text-gray-800 mb-10">
              Everything You Need in a React Spreadsheet
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {FEATURES.map((f) => (
                <div
                  key={f.title}
                  className="rounded-xl bg-white p-5 shadow-sm border border-gray-100"
                >
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                    <f.icon size={20} />
                  </div>
                  <h3 className="text-base font-semibold text-gray-900">{f.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Install */}
        <section className="px-4 py-12 sm:py-16">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl sm:text-3xl font-semibold text-gray-800 mb-6">
              Get Started in Seconds
            </h2>
            <div className="space-y-3">
              {[
                { label: 'npm', cmd: 'npm install @jugaaadi/table' },
                { label: 'yarn', cmd: 'yarn add @jugaaadi/table' },
                { label: 'pnpm', cmd: 'pnpm add @jugaaadi/table' },
              ].map(({ label, cmd }) => (
                <div
                  key={label}
                  className="flex items-center gap-3 rounded-lg bg-gray-900 px-4 py-3 text-left font-mono text-sm text-gray-100"
                >
                  <span className="text-gray-500 select-none w-12 shrink-0">{label}</span>
                  <span className="flex-1">{cmd}</span>
                </div>
              ))}
            </div>
            <div className="mt-8 rounded-lg bg-gray-50 border border-gray-200 p-5 text-left">
              <h3 className="text-base font-semibold text-gray-800 mb-3">Basic Usage</h3>
              <pre className="overflow-x-auto rounded bg-gray-900 p-4 text-sm text-gray-100">
{`import { SpreadsheetTable } from '@jugaaadi/table'
import '@jugaaadi/table/style.css'

function App() {
  return (
    <SpreadsheetTable
      data={myData}
      columns={myColumns}
    />
  )
}`}
              </pre>
            </div>
          </div>
        </section>

        {/* Comparison */}
        <section className="px-4 py-12 sm:py-16">
          <div className="mx-auto max-w-4xl">
            <h2 className="text-center text-2xl sm:text-3xl font-semibold text-gray-800 mb-8">
              How It Compares
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-gray-200 rounded-lg overflow-hidden">
                <thead>
                  <tr className="bg-gray-50 text-left text-gray-700 font-semibold">
                    <th className="px-4 py-3 border-b border-gray-200">Feature</th>
                    <th className="px-4 py-3 border-b border-gray-200 text-sky-600">Jugaaadi Table</th>
                    <th className="px-4 py-3 border-b border-gray-200">AG Grid</th>
                    <th className="px-4 py-3 border-b border-gray-200">Handsontable</th>
                  </tr>
                </thead>
                <tbody className="text-gray-600">
                  {[
                    ['License', 'MIT (fully free)', 'Free tier + paid Enterprise', 'Free for eval, paid for production'],
                    ['Formula engine', 'Built-in (SUM, IF, cross-sheet)', 'Not included', 'HyperFormula add-on'],
                    ['Cell merging', 'Built-in (colspan + rowspan)', 'Enterprise only', 'Built-in'],
                    ['Column types', '15+ (rating, currency, progress…)', 'Custom via renderers', '~10 built-in'],
                    ['Undo / Redo', 'Full history out of the box', 'Enterprise only', 'Built-in'],
                    ['Bundle size', '~180 KB (without demo data)', '~300 KB (community)', '~400 KB'],
                    ['Built on', 'TanStack Table v8', 'Custom engine', 'Custom engine'],
                    ['TypeScript', 'First-class', 'Supported', 'Supported'],
                  ].map(([feature, jt, ag, hot]) => (
                    <tr key={feature} className="border-b border-gray-100 last:border-0">
                      <td className="px-4 py-2.5 font-medium text-gray-800">{feature}</td>
                      <td className="px-4 py-2.5">{jt}</td>
                      <td className="px-4 py-2.5">{ag}</td>
                      <td className="px-4 py-2.5">{hot}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-center text-sm text-gray-500">
              Jugaaadi Table is ideal when you need spreadsheet features like formulas and cell merging without a commercial license.
            </p>
          </div>
        </section>

        {/* Author */}
        <section className="px-4 py-10 sm:py-12 bg-white">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-xl font-semibold text-gray-800 mb-3">Built by Mateen Khan</h2>
            <p className="text-sm leading-relaxed text-gray-600">
              Full-stack developer focused on developer tools and open-source React components.
              Jugaaadi Table started as a need for a truly free spreadsheet component with formula support
              and grew into a full-featured data grid. Contributions and feedback are welcome on{' '}
              <a href="https://github.com/MateenKhan/table" target="_blank" rel="noopener noreferrer" className="text-sky-600 hover:underline">GitHub</a>.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="px-4 py-12 sm:py-16 bg-gray-50">
          <div className="mx-auto max-w-2xl">
            <h2 className="text-center text-2xl sm:text-3xl font-semibold text-gray-800 mb-8">
              Frequently Asked Questions
            </h2>
            <div>
              {FAQS.map((faq) => (
                <FAQItem key={faq.q} q={faq.q} a={faq.a} />
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white px-4 py-8">
        <div className="mx-auto max-w-5xl flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-500">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-700">Jugaaadi Table</span>
            <span>·</span>
            <span>MIT License</span>
            <span>·</span>
            <span>Built by <a href="https://github.com/MateenKhan" target="_blank" rel="noopener noreferrer" className="text-sky-600 hover:underline">Mateen Khan</a></span>
          </div>
          <div className="flex items-center gap-4">
            <a href="/docs/" className="hover:text-gray-700 transition-colors">Docs</a>
            <a href="/docs/intro/" className="hover:text-gray-700 transition-colors">Getting Started</a>
            <a href="https://github.com/MateenKhan/table" target="_blank" rel="noopener noreferrer" className="hover:text-gray-700 transition-colors">GitHub</a>
            <a href="https://github.com/MateenKhan/table/issues" target="_blank" rel="noopener noreferrer" className="hover:text-gray-700 transition-colors">Issues</a>
            <a href="https://www.npmjs.com/package/@jugaaadi/table" target="_blank" rel="noopener noreferrer" className="hover:text-gray-700 transition-colors">npm</a>
            <a href="https://jugaaadi.com" target="_blank" rel="noopener noreferrer" className="hover:text-gray-700 transition-colors">jugaaadi.com</a>
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-gray-400">
          Built with <a href="https://tanstack.com/table" target="_blank" rel="noopener noreferrer" className="hover:text-gray-500">TanStack Table</a> and <a href="https://react.dev" target="_blank" rel="noopener noreferrer" className="hover:text-gray-500">React</a>
        </p>
      </footer>

      {/* FAQPage JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: FAQS.map((faq) => ({
              '@type': 'Question',
              name: faq.q,
              acceptedAnswer: {
                '@type': 'Answer',
                text: faq.a,
              },
            })),
          }),
        }}
      />
    </div>
  )
}
