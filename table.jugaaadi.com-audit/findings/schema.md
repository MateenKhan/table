# Schema / Structured Data Re-Audit: table.jugaaadi.com

Source: F:\code\ai\table\index.html (static, server-delivered) and src/LandingPage.tsx (client-rendered FAQPage). Live URL was not fetched; the audit reflects the codebase.

**Score: 88 / 100**

## Detection

| Block | Format | Delivery | Location |
|---|---|---|---|
| Single `@graph` (Organization, Person, WebSite, SoftwareApplication, SoftwareSourceCode) | JSON-LD | Static HTML, in `<head>` | index.html L37-96 |
| FAQPage | JSON-LD | Client-side (React `dangerouslySetInnerHTML`) | src/LandingPage.tsx L281-298 |

No Microdata or RDFa found.

## Validation

- Graph block: PASS. The JSON is valid, `@context` is `https://schema.org`, all URLs are absolute, dates are ISO 8601, and there is no placeholder text.
- Every `@id` reference resolves inside the graph:
  - WebSite.publisher points to the Organization.
  - SoftwareApplication.author points to the Person.
  - SoftwareApplication.publisher points to the Organization.
  - SoftwareSourceCode.targetProduct points to the SoftwareApplication.
- No orphaned or duplicate `@id` values.
- Types and properties are valid schema.org:
  - `installUrl` is valid on SoftwareApplication.
  - `dateModified` is inherited from CreativeWork and is valid.
  - `availability` sits correctly inside Offer.
  - `codeRepository`, `programmingLanguage` and `targetProduct` are valid on SoftwareSourceCode.
- Deprecated types: none used. HowTo and SpecialAnnouncement are absent.
- Resolved since the last audit: the two blocks are now one graph, and `image`, `installUrl`, `dateModified` and `availability` are present.

## Findings

### Warning / Low
1. SoftwareApplication is not eligible for the Google software-app rich result. That feature needs `offers` plus `aggregateRating` or `review`. No review data exists, and none should be fabricated. Do not add ratings unless they are real.
2. Organization `sameAs` lists the personal GitHub profile (`github.com/MateenKhan`). That is the same URL as the Person. Use org-level profiles (company GitHub org, X, LinkedIn) or move this link to the Person's `sameAs`. The Person also has no `sameAs` of its own.
3. SoftwareSourceCode `programmingLanguage` includes "React". React is a framework, not a language. Use `["TypeScript"]` and describe React in `runtimePlatform` or `description`.
4. SoftwareSourceCode has no `@id`, `author` or `license`. Add `"@id": ".../#source"` and `"license"`. Optionally add `"isBasedOn"` or a `"codeRepository"` link from the SoftwareApplication.
5. `softwareVersion` ("0.3.0") and `dateModified` ("2026-10-21") are hardcoded. They will go stale. Inject them from package.json at build time (a Vite `transformIndexHtml` plugin would do it).
6. The Organization `logo` is a 180px apple-touch-icon. Google prefers a logo that is at least 112x112 and a square-ish ImageObject. It is acceptable now, but a dedicated logo file is better. Organization `url` is `https://jugaaadi.com` without a trailing slash, while the `@id` uses `/#organization`. Normalize to `https://jugaaadi.com/`.
7. The page has no `WebPage` node. Add `{"@type":"WebPage","@id":".../#webpage","isPartOf":{"@id":".../#website"},"about":{"@id":".../#software"},"inLanguage":"en"}`. Also add `inLanguage` on WebSite and `mainEntityOfPage` on the SoftwareApplication. This is optional but completes the entity graph.

### Info
8. FAQPage (LandingPage.tsx): Google retired FAQ rich results for all sites on May 7, 2026, so it has no SERP benefit. Any AI/GEO benefit is unconfirmed. It is also client-rendered, so crawlers that don't run JS won't see it. It sits as a separate block outside the `@graph`. Options:
   - Leave it; it is harmless.
   - Remove it to cut the maintenance cost.
   - Keep the FAQ as visible on-page content only.
   Do not invest further in it. If you keep it, make sure the JSON-LD matches the visible FAQ text exactly.

### Passed / Strengths
- Single consolidated graph with stable `@id` values.
- Consistent naming between schema, title, OG and og:site_name.
- `offers` is free, with currency and availability.
- `image` is an absolute URL to the 1200x630 OG image.
- The schema is server-delivered and not dependent on JS (apart from the FAQ).

## Score breakdown
- Validity and syntax: 25/25
- Entity linking and graph structure: 22/25
- Property completeness and correctness (Org sameAs, language "React", missing @id/license on source, stale-prone values): 16/20
- Rich-result eligibility (no review or rating data; the FAQ feature is retired): 10/15
- Delivery (static, with the FAQ client-side): 15/15

## Recommended patch (optional additions)
```json
{
  "@type": "WebPage",
  "@id": "https://table.jugaaadi.com/#webpage",
  "url": "https://table.jugaaadi.com/",
  "name": "Jugaaadi Table - Open Source React Spreadsheet Component with Formulas",
  "isPartOf": { "@id": "https://table.jugaaadi.com/#website" },
  "about": { "@id": "https://table.jugaaadi.com/#software" },
  "inLanguage": "en"
}
```
```json
{
  "@type": "SoftwareSourceCode",
  "@id": "https://table.jugaaadi.com/#source",
  "name": "Jugaaadi Table source",
  "codeRepository": "https://github.com/MateenKhan/table",
  "programmingLanguage": "TypeScript",
  "license": "https://opensource.org/licenses/MIT",
  "author": { "@id": "https://github.com/MateenKhan#person" },
  "targetProduct": { "@id": "https://table.jugaaadi.com/#software" }
}
```
Also add `"sameAs": ["https://github.com/MateenKhan"]` to the Person, and replace the personal GitHub URL in the Organization `sameAs` with an org-level profile.
