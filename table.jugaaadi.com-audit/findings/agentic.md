# Agentic Readiness Re-audit: https://table.jugaaadi.com/

Checked 2026-10-21. Standards facts per vendor-matrix.md (checked 2026-09-23).

## Score
- Overall agentic readiness (judgment): 78/100
- Lighthouse Agentic Browsing: unavailable. PSI returned HTTP 429 (daily quota, no API key) for mobile and desktop. No X/N reported.
- Agent-UX heuristic: 80/100, status PARTIAL (accessibility tree exceeded the capture bounds at 10000 nodes). Separate from the Lighthouse fraction.

## Findings

### P0
- Server-rendered content (warn, improved): 109 words visible without JS, no JS-shell marker. Static hero/h1, intro and docs links now in #root. Passes the basic test; still thin vs the app. Fix (optional): add a short feature list and install snippet to the static block.
- robots.txt (pass): reachable, 9 groups. Named: GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, PerplexityBot, Google-Extended, CCBot. No search crawler blocked at root.

### P1
- ai-catalog.json (FAIL against ARD 1.0 validator): has specVersion "1.0" and entries array, but entry #0 lacks `identifier` (urn:air:<publisher>[:ns]:<name>), `displayName`, `type`, and has no 2-5 `representativeQueries`. It uses non-ARD fields (name, description, category, license, pricing, capabilities, install, links, author). Not signalled (no Agentmap line, link rel, or Link header), so it likely does not add a Lighthouse counted failure today, but it would if signalled. Also, ARD lists agent-facing resources (MCP server cards, A2A cards, skills); a React library docs site has none. Fix: either delete the file, or rewrite the entry as e.g. identifier `urn:air:jugaaadi.com:table-docs`, displayName, a valid `type`, exactly one of url/data, and 2-5 representativeQueries ("How do I add a spreadsheet to React?"). Move the extra metadata to llms.txt / JSON-LD. Draft with agentic_fix.py ai-catalog.
- llms.txt (pass): 200 text/plain, 1395 bytes, Lighthouse rules pass with no errors or notes; llms-full.txt also 200. Markdown links are accepted. (Google Search ignores llms.txt; community spec.)
- 404 handling (pass): real 404.
- Content-Signal (info, draft/proposal): no line. Optional, e.g. `Content-Signal: search=yes, ai-input=yes, ai-train=no` per group. Google says it does not act on it.
- Markdown delivery (info, opportunity): none (Vary: Accept present, /index.md 404). Optional.

### P2/P3
- WebMCP (draft, W3C CG, not a standard): none; no forms. Opportunity only.
- Agent-UX: 1177 interactive nodes lack accessible names (-20). 1490 buttons, 5002 inputs without aria, 9 landmarks. Cause is almost certainly the live demo grid rendering thousands of cell inputs/buttons. Fix: aria-label on cell inputs and toolbar icon buttons (e.g. "Row 3, Column B"), consider row/column virtualization so the tree stays bounded, and gridcell/grid roles. Because the tree was truncated, true score may be lower.
- .well-known api-catalog, oauth, agent-card, ucp: 404, not applicable.

## Access policy lines
- Training (GPTBot, ClaudeBot, Google-Extended, CCBot): named groups present, not blocked at root; no Content-Signal stated.
- Search (OAI-SearchBot, Claude-SearchBot, PerplexityBot, Googlebot): allowed, none blocked.
- User-triggered (ChatGPT-User, Claude-User, Perplexity-User, Google-Agent): not blocked. Vendors differ: Claude-User honours robots.txt; ChatGPT-User may not apply; Perplexity-User and Google-Agent generally ignore it.

## Standards status (checked 2026-09-23)
- ARD 1.0 / ai-catalog.json: spec, validated by Lighthouse 13.5 ard-schema.
- WebMCP: W3C Community Group draft, WebKit opposes, Mozilla neutral.
- Content-Signal: Cloudflare policy + IETF draft; preference only.
- llms.txt: community spec.
No ranking, citation or traffic effects are promised.

## Structured findings (audit-data.json, AI Search Readiness)
```json
[
 {"title":"ai-catalog.json fails ARD 1.0 validation","severity":"medium","description":"Entry lacks identifier, displayName, type, representativeQueries; uses non-ARD fields.","recommendation":"Rewrite to ARD entry shape or remove the file; no agent resources to list."},
 {"title":"Interactive nodes without accessible names","severity":"medium","description":"1177 unnamed interactive nodes in capped a11y tree (Agent-UX 80, partial).","recommendation":"Label grid cell inputs and icon buttons; bound the rendered DOM."},
 {"title":"Lighthouse Agentic fraction unavailable","severity":"info","description":"PSI HTTP 429 quota.","recommendation":"Configure Google API key and rerun."},
 {"title":"No Content-Signal / Markdown / WebMCP","severity":"low","description":"Optional drafts/opportunities.","recommendation":"Add Content-Signal lines per robots group if a policy is wanted."}
]
```
