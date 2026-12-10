# Technical SEO Re-audit: table.jugaaadi.com (2026-10-21)

**Technical score: 84/100** (prior fixes verified)

## Pass/Fail
| Category | Status |
|---|---|
| Crawlability (robots.txt, sitemap) | PASS |
| Indexability (canonicals, robots meta) | PASS |
| Security headers | FAIL (HSTS, CSP, X-Frame-Options, X-Content-Type-Options absent) |
| URL structure / redirects | PASS (minor) |
| Mobile | PASS |
| Core Web Vitals (source) | PASS w/ notes |
| Structured data | PASS |
| JS rendering | PASS (static fallback now present) |
| IndexNow | Not implemented |

## Verified fixes
- trailingSlash: /docs -> 301 /docs/; /docs/intro -> 301 /docs/intro/; canonicals on /docs/ and /docs/intro/ match served URLs with trailing slash. hreflang en/x-default self-referencing and consistent.
- Raw HTML of / now contains h1, intro paragraph and links (/docs/, /docs/intro/, /docs/integrating/) inside #root, plus a noscript fallback. Crawlers without JS see content.
- JSON-LD @graph is in raw HTML: Organization, Person, WebSite, SoftwareApplication (dateModified 2026-10-21), SoftwareSourceCode; @id references resolve (SoftwareSourceCode itself has no @id, fine).
- Meta description 152 chars; title, canonical, OG, Twitter card all present; og-image.png 200.
- robots.txt: User-agent * Allow /, explicit allow for GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, Google-Extended, PerplexityBot, CCBot; Sitemap declared and valid.
- Sitemap index (200) -> app-sitemap.xml (/) and docs/sitemap.xml (5 docs URLs, all trailing-slash). All resolve. llms.txt, manifest.json, favicon.svg 200.
- HTTP->HTTPS 301 single hop; Brotli enabled; Cloudflare HTTP/3.

## Issues
### High
1. Security headers missing on HTML responses (only Referrer-Policy seen, and only on the /docs redirect). No Strict-Transport-Security, Content-Security-Policy, X-Content-Type-Options, X-Frame-Options/frame-ancestors, Permissions-Policy. Add via nginx (origin is nginx/1.24.0 Ubuntu) or Cloudflare: `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, and a CSP.
### Medium
2. Soft-404: unknown URLs return a real 404 from nginx with a bare default page (good status, but unbranded and no links). Add a custom 404 page with navigation.
3. Docs meta description appears truncated mid-sentence ("...rich column") on /docs/intro/; shorten to a complete sentence under 160 chars (Docusaurus front-matter `description`).
4. Docs sitemap has no lastmod and uniform priority 0.5; landing sitemap lastmod is the deploy date. Keep lastmod tied to real content changes.
5. Only 5 docs pages; thin crawl surface. Add feature pages (formulas, merging, column types, CSV) for ranking breadth.
### Low
6. Cache-Control: no-cache on HTML; hashed assets should have long immutable caching (not verified on assets; check).
7. Static pre-JS block uses inline styles and a full-viewport hero; React replaces it on mount which may cause a visible layout shift (CLS risk). Keep static markup visually identical to the React hero, or add explicit dimensions.
8. Hero lacks a link to GitHub/npm in the pre-JS block (present only in noscript); add for internal/external signal parity.
9. Missing IndexNow key file; optional for Bing/Yandex.
10. Organization @id points at jugaaadi.com; ensure that domain serves matching Organization markup.
11. Landing page is a Vite SPA with module script in head (type=module is deferred, OK). Preload hero font/critical CSS if LCP is slow.

## Score breakdown
Crawlability 15/15, Indexability 18/20, Security 6/15, URLs/redirects 9/10, Mobile 9/10, CWV potential 8/10, Structured data 10/10, JS rendering 9/10 = about 84.
