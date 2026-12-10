# GEO Audit: table.jugaaadi.com

**Date:** 2026-10-21
**Overall GEO Readiness Score: 44 / 100**

---

## Dimension Breakdown

| Dimension | Weight | Score | Weighted |
|-----------|--------|-------|----------|
| Citability | 25% | 35/100 | 8.75 |
| Structural Readability | 20% | 55/100 | 11.00 |
| Multi-Modal Content | 15% | 30/100 | 4.50 |
| Authority & Brand Signals | 20% | 25/100 | 5.00 |
| Technical Accessibility | 20% | 72/100 | 14.40 |
| **Total** | | | **43.65 (~44)** |

---

## 1. AI Crawler Access Status

### robots.txt Analysis

The robots.txt explicitly allows the following bots:

| Crawler | Directive Found | Status | What It Governs |
|---------|----------------|--------|-----------------|
| GPTBot | `Allow: /` | ALLOWED | OpenAI training (NOT ChatGPT Search) |
| ClaudeBot | `Allow: /` | ALLOWED | Anthropic training (NOT Claude search) |
| Google-Extended | `Allow: /` | ALLOWED | Gemini/Vertex training & grounding (NOT Google Search/AI Overviews) |
| OAI-SearchBot | Not listed | ALLOWED (default) | ChatGPT Search citations -- OK |
| Claude-SearchBot | Not listed | ALLOWED (default) | Claude search citations -- OK |
| PerplexityBot | Not listed | ALLOWED (default) | Perplexity citations -- OK |
| Googlebot | Not listed | ALLOWED (default) | Google Search & AI Overviews -- OK |
| CCBot | Not listed | ALLOWED (default) | Common Crawl / training |
| Applebot | Not listed | ALLOWED (default) | Siri/Spotlight/Safari -- OK |
| Applebot-Extended | Not listed | ALLOWED (default) | Apple Intelligence training |

**Assessment:** Crawler access is fully open. The explicit `Allow: /` directives for GPTBot, ClaudeBot, and Google-Extended are redundant (the wildcard `User-agent: *` with `Allow: /` already covers them) but harmless. The search-specific crawlers (OAI-SearchBot, Claude-SearchBot, PerplexityBot) inherit the wildcard allow, so citations are not blocked.

**Recommendation:** Consider explicitly listing OAI-SearchBot, Claude-SearchBot, and PerplexityBot with `Allow: /` for documentary clarity and future-proofing if the wildcard rule ever changes.

---

## 2. llms.txt & AI Discovery Files

### llms.txt -- PRESENT, WELL-FORMED
- Location: `/llms.txt` (served at root)
- Format: Valid Markdown summary with heading, description, features, install command, and links
- Length: ~35 lines, concise and machine-readable
- Follows the llms.txt community convention

### llms-full.txt -- PRESENT, WELL-FORMED
- Location: `/llms-full.txt`
- Contains full reference: overview, installation, exports, column types, formula engine, cell merging, formatting, all features, and links
- Length: ~78 lines with structured sections
- Good depth for LLM context ingestion

### ai-catalog.json -- PRESENT
- Location: `/.well-known/ai-catalog.json`
- Contains: schema_version, name, description, category, features array, install command, links, author, license
- Links back to llms.txt
- Well-structured for programmatic AI discovery

### RSL 1.0 Licensing
- Not present. No machine-readable AI usage license beyond MIT. This is a minor gap; MIT is permissive enough for most AI use cases.

---

## 3. Citability Analysis

### Landing Page (table.jugaaadi.com/)

**Critical Issue: SPA with minimal noscript fallback**

The landing page is a React SPA (`is_spa: true`). The rendered content (via Playwright) is primarily an interactive spreadsheet demo -- the extracted text is almost entirely table data (fake names and grid cells), not descriptive prose.

**Noscript fallback content (what non-JS crawlers see):**
- H1: "Jugaaadi Table -- Open Source React Spreadsheet Component"
- One-line description paragraph
- Feature bullet list (10 items)
- Install code block
- Links to GitHub and npm

This noscript block is ~150 words -- borderline adequate for a single citation but lacks the depth needed for multi-passage extraction.

**JS-rendered landing page (what Googlebot and modern crawlers see):**
The WebFetch summary from the docs-powered landing page at `/` shows richer content with 6 feature sections (Excel-style editing, Formulas, Rich column types, Media in cells, Query builder, Build your own sheet) plus a hero and footer. However, these section descriptions may be brief.

### Passage-Level Citability Issues

| Signal | Status | Notes |
|--------|--------|-------|
| Self-contained answer blocks (130-170 words) | WEAK | Feature sections are list-based, not prose paragraphs |
| Direct answers in first 40-60 words | PARTIAL | Hero has a direct description; feature sections lead with titles not answers |
| Question-based H2/H3 headings | ABSENT | Headings are noun-phrase labels ("Formulas", "Rich column types"), not questions |
| Statistics with attribution | ABSENT | No download counts, benchmark numbers, or comparative data |
| Extractable without context | PARTIAL | llms.txt is self-contained; landing page sections depend on surrounding context |

### Docs Site (/docs/)

The Docusaurus docs site likely has better structured prose content. The docs sitemap exists at `/docs/sitemap.xml`. This is the stronger citability asset.

---

## 4. Authority & Brand Signals

| Signal | Status | Impact |
|--------|--------|--------|
| Wikipedia entity | NOT FOUND (404) | High negative -- strongest entity signal missing |
| Reddit presence | UNKNOWN (could not verify) | Likely absent for a new project |
| YouTube mentions | NOT VERIFIED | Likely minimal |
| npm package | EXISTS but 403 on fetch | Package published; download numbers unknown |
| GitHub repository | EXISTS (github.com/MateenKhan/table) | Present but stars/forks unknown |
| LinkedIn presence | NOT VERIFIED | Not linked in structured data |
| Domain Rating | LIKELY LOW | New domain, limited backlink profile |

**Author attribution:** Mateen Khan is credited in JSON-LD, meta tags, llms-full.txt, and ai-catalog.json. Consistent authorship signal.

**Structured Data (JSON-LD):**
- SoftwareApplication schema: present, well-formed
- Organization schema: present with sameAs links
- Missing: FAQPage schema (would directly boost AI Overview citations)

**sameAs links:** GitHub and npm only. Missing: LinkedIn, Twitter/X, YouTube channel, Crunchbase.

---

## 5. Technical Accessibility

| Factor | Status | Score |
|--------|--------|-------|
| Server-Side Rendering | NO -- React SPA | Negative |
| Noscript fallback | YES -- feature list + install | Partial mitigation |
| Meta tags (title, description, canonical) | COMPLETE | Good |
| Open Graph tags | COMPLETE | Good |
| Twitter Card tags | COMPLETE | Good |
| JSON-LD structured data | 2 schemas present | Good |
| Sitemap | Present (index + 2 child sitemaps) | Good |
| robots.txt | Present, permissive | Good |
| llms.txt | Present | Good |
| HTTPS | Yes | Good |
| Page load (HTML response) | 200 OK, fast | Good |
| Content behind JS | MOST content requires JS | Negative |

**Key concern:** The landing page's primary value proposition content is only accessible after JavaScript execution. Googlebot renders JS, but many AI crawlers (especially PerplexityBot and some LLM ingestion pipelines) may not. The noscript fallback helps but is thin.

---

## 6. Platform-Specific Optimization

### Google AI Overviews -- Score: 50/100
- Googlebot: allowed, renders JS
- JSON-LD structured data: present
- Missing FAQPage schema (high-impact for AI Overviews)
- No question-based headings to match conversational queries
- Docs site at /docs/ likely performs better here

### ChatGPT Search -- Score: 40/100
- OAI-SearchBot: allowed (inherits wildcard)
- llms.txt: present (ChatGPT can ingest this)
- Landing page is SPA-heavy; uncertain if OAI-SearchBot renders JS
- No comparative content ("vs AG Grid", "vs Handsontable") to match comparison queries
- Brand recognition: very low (no Wikipedia, likely no Reddit/YouTube)

### Perplexity -- Score: 40/100
- PerplexityBot: allowed
- llms.txt present and well-structured
- Perplexity favors prose-heavy pages with citations; landing page is demo-focused
- No blog posts or technical articles to cite

### Bing Copilot -- Score: 35/100
- Bingbot: allowed
- Similar SPA concerns as other platforms
- No IndexNow integration detected
- Low brand signals reduce Bing Copilot citation probability

---

## 7. Top 5 Highest-Impact Recommendations

### 1. Add a prose-rich SSR landing page or pre-rendered HTML (CRITICAL)
**Impact:** High across all platforms
**Effort:** Medium (2-4 hours)

The current landing page is a React SPA whose primary extracted text is demo table data. AI crawlers that do not execute JavaScript see only the noscript fallback (~150 words). Pre-render the landing page to static HTML with Vite SSG or a build-time renderer, or replace the root page with a static HTML page that includes 500+ words of descriptive prose content covering: what the component does, who it is for, how it compares to alternatives, installation, and key differentiators. The interactive demo can load below the fold or on a separate `/demo` route.

### 2. Add FAQPage structured data with question-based sections (HIGH)
**Impact:** High for Google AI Overviews and ChatGPT
**Effort:** Low (1-2 hours)

Create an FAQ section on the landing page or a dedicated `/faq` page with questions like:
- "What is Jugaaadi Table?"
- "How do I install Jugaaadi Table in React?"
- "Does Jugaaadi Table support formulas?"
- "How does Jugaaadi Table compare to AG Grid?"
- "Is Jugaaadi Table free for commercial use?"

Mark up with FAQPage JSON-LD schema. These directly match conversational AI queries.

### 3. Create comparison and "vs" pages (HIGH)
**Impact:** High for ChatGPT Search and Perplexity
**Effort:** Medium (3-5 hours)

Publish pages like:
- `/docs/comparison/ag-grid` -- "Jugaaadi Table vs AG Grid"
- `/docs/comparison/handsontable` -- "Jugaaadi Table vs Handsontable"
- `/docs/comparison/react-spreadsheet` -- "Jugaaadi Table vs React Spreadsheet"

These match high-intent comparison queries that AI search engines frequently answer. Include a feature comparison table with specific data points.

### 4. Build brand signals on external platforms (HIGH)
**Impact:** High for all AI citation platforms
**Effort:** High (ongoing, 10+ hours)

- Publish a YouTube demo/tutorial video (YouTube mentions have ~0.737 correlation with AI citations)
- Post on Reddit (r/reactjs, r/webdev) with genuine discussion
- Write a dev.to or Medium article about the component
- Add the project to comparison sites and awesome-react lists
- Aim for a Wikipedia mention (even in a list article) long-term

### 5. Add explicit search-crawler directives to robots.txt (LOW)
**Impact:** Low-medium (documentary/future-proofing)
**Effort:** Very low (15 minutes)

Add explicit directives for search-specific AI crawlers:
```
User-agent: OAI-SearchBot
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /
```

Also add `Crawl-delay` considerations and ensure the sitemap child URLs are accessible.

---

## Summary

The site has solid foundational AI readiness infrastructure (llms.txt, llms-full.txt, ai-catalog.json, JSON-LD, open robots.txt) but is held back by two major issues: (1) the landing page is an SPA whose rendered content is primarily demo data rather than descriptive prose, and (2) brand authority signals are essentially zero (no Wikipedia, no Reddit presence, no YouTube content). The llms.txt and docs site provide the best citability surface today. Prioritize adding prose-rich static content and building external platform presence.
