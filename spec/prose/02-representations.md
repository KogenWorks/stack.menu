# Representations Specification

## REPR-1: Built catalogue, generator, choose guide, and shared browser script parity

Built outputs under `dist/` agree with their authored sources:
- `dist/recommendations.json` matches `menu/recommendations.json` once outbound `utm_source=stackmenu` tags are stripped, and source URLs carry `utm_source=stackmenu`.
- Every `menu/generators/*.json` file matches its `dist/generators/<id>.json` file and its entry in `dist/generators.json`.
- `dist/choose.md` lists every task, primary, override, and alternative matching `resolveRecommendation`.
- Every curated profile and rewrite source has its `guide_url`, `markdown_url`, and `json_url` built under `dist/`, and `dist/rewrite/sources.json` advertises every source from `menu/rewrite-sources.json`.
- Shared browser scripts `dist/design/recommendation-policy.js` and `dist/design/migration-fit.js` are byte-identical to `lib/`.

## REPR-2: Outbound link attribution and exceptions

Outbound HTTP(S) links carry `utm_source=stackmenu` joined before any URL fragment. Publisher domains and trees, legal/privacy pages, license files, standards/regulator hosts, local/example hosts, and already-sourced URLs remain unchanged. Only HTML anchor `href` attributes, whole-URL non-identifier JSON string values, and Markdown prose URLs (never code fences or inline code) are tagged.

## REPR-3: Accept negotiation and Markdown responses

`Accept` negotiation parses quality weights including whitespace around `=` and mixed-case media types. Negotiated HTML pages include `Vary: Accept` and `Link` headers pointing to the Markdown alternate, `/llms.txt`, and `/sitemap.xml`. Requests preferring `text/markdown` receive `200` with `text/markdown; charset=utf-8` when available, `404` Markdown for missing pages, and `503` Markdown when the backing Markdown asset is unavailable.

## REPR-4: Middleware apex redirect, security headers, and non-production noindex

The middleware redirects `www.stack.menu` to `https://stack.menu` with HTTP `301`, attaches `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and the configured `Content-Security-Policy` to served responses, and sets `X-Robots-Tag: noindex, nofollow` on non-production hostnames while omitting it on `stack.menu`.

## REPR-5: Crawlable compare entry, sitemap, robots, headers limit, and routes exclusion

The built site publishes a crawlable `/compare/` link in `dist/library/index.html`, a single canonical `https://stack.menu/compare/` URL listed once in `dist/sitemap.xml`, `dist/robots.txt` allowing `/` and pointing to `https://stack.menu/sitemap.xml`, `dist/_headers` within Cloudflare Pages' 100-rule limit, and `dist/_routes.json` including `/*` while excluding static asset patterns so `/route` remains routed through Functions.

## REPR-6: Standalone Go and Rust stack guides

Standalone guides `/go/` and `/rust/` are built directly from the maintained `go-service`, `go-cli`, `rust-service`, and `rust-cli` records as `data-page="language-guide"` pages without pre-release labels. Each publishes canonical HTML (`https://stack.menu/go/` and `https://stack.menu/rust/`), matching Markdown twins (`dist/go.md`, `dist/agent-content/go.md`, `dist/rust.md`, `dist/agent-content/rust.md`), single sitemap entries, canonical Link headers within the 100-rule `dist/_headers` limit, and links under `## Language stack guides` in `dist/llms.txt` only. Each includes overview, fit lists, curated profile links, tool defaults with limits and `utm_source=stackmenu`-tagged source URLs, starting and verification commands with review dates and evidence status, and the `Paid sponsor of stack.menu` independence note, with no em dashes or exclamation marks in Markdown prose outside code.
