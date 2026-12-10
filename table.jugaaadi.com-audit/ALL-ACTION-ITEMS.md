# All SEO Action Items — table.jugaaadi.com

## index.html Changes

- [ ] Title: `Jugaaadi Table — Open Source React Spreadsheet Component with Formulas`
- [ ] `<meta name="description" content="Free, open-source React spreadsheet component with cell merging, formulas, 15+ column types, formatting, find & replace, CSV export, and a full blank-sheet mode. Built on TanStack Table v8.">`
- [ ] `<link rel="canonical" href="https://table.jugaaadi.com/">`
- [ ] `<meta name="robots" content="index, follow">`
- [ ] `<meta name="author" content="Mateen Khan">`
- [ ] `<meta name="theme-color" content="#0ea5e9">`
- [ ] `<meta property="og:title" content="Jugaaadi Table — React Spreadsheet Component">`
- [ ] `<meta property="og:description" content="Free, open-source spreadsheet for React with formulas, merge cells, column types, and CSV export.">`
- [ ] `<meta property="og:image" content="https://table.jugaaadi.com/og-image.png">`
- [ ] `<meta property="og:image:width" content="1200">`
- [ ] `<meta property="og:image:height" content="630">`
- [ ] `<meta property="og:url" content="https://table.jugaaadi.com/">`
- [ ] `<meta property="og:type" content="website">`
- [ ] `<meta property="og:site_name" content="Jugaaadi">`
- [ ] `<meta name="twitter:card" content="summary_large_image">`
- [ ] `<meta name="twitter:title" content="Jugaaadi Table — React Spreadsheet Component">`
- [ ] `<meta name="twitter:description" content="Free, open-source spreadsheet for React with formulas, merge cells, column types, and CSV export.">`
- [ ] `<meta name="twitter:image" content="https://table.jugaaadi.com/og-image.png">`
- [ ] JSON-LD: SoftwareApplication schema (name, description, category, offers, author, url, codeRepository, version, license)
- [ ] JSON-LD: Organization schema for Jugaaadi (name, url, sameAs)
- [ ] `<noscript>` block with product name, description, feature list, install command, links to GitHub/npm
- [ ] `<link rel="icon" type="image/svg+xml" href="/favicon.svg">`
- [ ] `<link rel="icon" type="image/x-icon" href="/favicon.ico">`
- [ ] `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`
- [ ] `<link rel="manifest" href="/manifest.json">`

## Static Files to Create

- [ ] `public/robots.txt` — User-agent rules, AI bot directives (GPTBot, ClaudeBot), sitemap pointer
- [ ] `public/sitemap.xml` — `<url>` entry for `/`
- [ ] `public/manifest.json` — PWA manifest (name, icons, theme_color, background_color)
- [ ] `public/favicon.svg` — Branded SVG icon
- [ ] `public/favicon.ico` — Legacy favicon
- [ ] `public/apple-touch-icon.png` — 180x180 PNG
- [ ] `public/og-image.png` — 1200x630 screenshot of demo with data
- [ ] `public/llms.txt` — Plain-text site description for AI crawlers
- [ ] `public/llms-full.txt` — Comprehensive text with features, API, usage
- [ ] `public/.well-known/ai-catalog.json` — Machine-readable library catalog
- [ ] `public/.well-known/security.txt` — Security contact info

## React App / Content Changes (src/)

- [ ] Add `<header>` with hero section above the demo
- [ ] H1: `Jugaaadi Table` with subtitle
- [ ] Feature badges: Formulas, Merge Cells, 15+ Column Types, CSV Export, Formatting
- [ ] Install command with copy button: `npm install @jugaaadi/table`
- [ ] CTA buttons: "View on GitHub", "npm", "Read the Docs"
- [ ] Wrap demo in `<main>` element
- [ ] Add feature showcase `<section>` below demo with keyword-rich descriptions
- [ ] Features to highlight: Editable cells, Formulas with cross-sheet refs, Cell merging, 15+ column types, Find & replace, Formatting, CSV export, Undo/redo, Column pinning/sorting/grouping, Row freezing, Pagination
- [ ] Add installation code `<section>` with npm/yarn/pnpm blocks + basic usage example
- [ ] Add FAQ `<section>` (5-8 questions: Is it free? Formulas? Merge cells? Next.js? Row limit?)
- [ ] FAQPage JSON-LD schema for the FAQ section
- [ ] Add "Why Jugaaadi Table?" comparison section vs AG Grid, Handsontable, React Table
- [ ] Add `<footer>` with links to jugaaadi.com, GitHub, npm, docs
- [ ] Author attribution in footer with GitHub link
- [ ] MIT license badge, npm version badge, GitHub stars badge
- [ ] "Built with" links to TanStack Table, React
- [ ] Proper heading hierarchy: H1 → H2 → H3
- [ ] Mobile: show screenshot/video on small screens with "Best viewed on desktop" note
- [ ] Lazy-load demo component, show hero immediately for better LCP
- [ ] Custom 404 route

## package.json

- [ ] Add keywords: `merge-cells`, `cell-merge`, `column-types`, `csv-export`, `find-replace`, `formatting`, `borders`, `data-table`, `react-component`, `open-source`

## Hosting / Server Config (at deploy time)

- [ ] HTTPS with valid certificate
- [ ] HTTP → HTTPS redirect (301)
- [ ] www → non-www redirect (301)
- [ ] Security headers: HSTS, X-Frame-Options, X-Content-Type-Options, CSP
- [ ] Gzip/Brotli compression
- [ ] Cache headers: immutable for hashed assets, short TTL for HTML

## Post-Launch

- [ ] Verify in Google Search Console
- [ ] Submit sitemap to Google
- [ ] Verify in Bing Webmaster Tools
- [ ] Set up Plausible or GA4
- [ ] GitHub repo About section → link to table.jugaaadi.com
- [ ] README.md → prominent demo link
- [ ] Submit to awesome-react, React component directories
- [ ] Write launch blog post on Dev.to / Hashnode
- [ ] Monitor Core Web Vitals, crawl errors, index coverage
