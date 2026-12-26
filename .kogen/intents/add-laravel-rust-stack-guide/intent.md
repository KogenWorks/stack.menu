# Add Laravel Rust stack guide

Slug: add-laravel-rust-stack-guide
Model: not applicable — adding a static standalone guide page and its Markdown, sitemap, and llms.txt build outputs introduces no stateful transitions.
Acceptance:
- .kogen/intents/add-laravel-rust-stack-guide/acceptance.feature
- features/steps/add-laravel-rust-stack-guide__guide.js

Add a standalone informational guide for Laravel for Rust at `/laravel-rust/`, built the same way `/blood/` is (`src/design/laravel-rust.html`, registered in `scripts/design_site.py`, linked under `## Language stack guides` in `scripts/build-agent-content.py`, and finalized by `scripts/finalize.py`). It is an informational guide for a beta stack, not a curated profile or a recommendation.

Include all guide content in the initial HTML inside the existing layout shell (`src/layouts/Menu.astro`) with a unique `<title>`, `<meta name="description">`, and canonical `https://stack.menu/laravel-rust/`. The build must emit `dist/laravel-rust/index.html`, `dist/laravel-rust.md` (at least 300 words), `dist/agent-content/laravel-rust.md` (at least 300 words), `<loc>https://stack.menu/laravel-rust/</loc>` in `dist/sitemap.xml`, canonical `Link` headers in `dist/_headers` (keeping total rules at or below 100), and a link to `(/laravel-rust/)` in `dist/llms.txt` under `## Language stack guides` only while keeping every entry already there.

Caveat to show near the top, quoted verbatim from the maker:
`Laravel for Rust is currently in beta. Releases before 1.0 may include breaking changes to APIs and configuration.`

Facts from primary sources, read `2026-12-26` (recheck them and the versions before writing; show `2026-12-26` as the source review date, and if a recheck changes a fact, show the recheck date beside it):
- Official Laravel project, announced `2026-12-01` as the first beta. A full-stack framework built on Axum and Tokio with routing, validation, models, queues, authentication, mail and testing.
- Needs `Rust 1.99` or later, `Node.js` and `Git`. Install the Laravel CLI with `curl -fsSL https://laravel.com/install.sh | sh`, then `laravel new example-app --rust`.
- New apps default to `PostgreSQL`, with `Inertia`, `React`, `TypeScript`, `Tailwind` and `Vite Plus`.
- Latest tag `v0.6.0` on `2026-12-26`. `MIT` license. Deploys to a Linux server or Laravel Cloud.
- The `2026-12-01` announcement says: `"near feature parity to Laravel PHP, and the small gaps that remain will be closed within the coming weeks"`. It does not list the gaps; the pages read give no unsupported list.
- Editorial advice to state as ours: moving a PHP Laravel app is an application port. Inventory PHP packages, Livewire, sessions and queued jobs; no compatibility is established.

Sources to link on the page with clean URLs in `src/design/laravel-rust.html` (so the existing build tagger adds `utm_source=stackmenu`):
- `https://laravel.com/rust`
- `https://laravel.com/rust/docs/installation`
- `https://laravel.com/blog/introducing-laravel-for-rust`
- `https://github.com/laravel/rust-framework`

Additional content requirements:
- Say that Laravel Rust is not one of the curated profiles, and when to try it against the curated guides: `/stacks/laravel-livewire-postgresql/` and `/stacks/rust-service/`.
- Claim no performance, production readiness or compatibility beyond the sources, and no independent run of any command.
- State the independence note as `/blood/` does: self-hosted-first defaults, no sponsor is active on `/laravel-rust/`, any future placement is labeled `Paid sponsor of stack.menu`.
- Plain engineering prose: no em dashes, no exclamation marks outside code, no hype words.
- Add a focused test under `tests/scenarios/` as the Blood guide has.

Leave unchanged: `menu/profiles.json`, `menu/recommendations.json`, `menu/generators/`, `lib/selection-index.json`, `lib/outbound-links.js`, `package.json`, `package-lock.json`, `spec/`, sponsor pages and placements, and earlier Intents. Add no new dependencies. Keep `sh spec/check.sh` and `npm run check` passing.

## Decisions
- Build /laravel-rust/ as a standalone static guide page using the Blood guide pattern in src/design/laravel-rust.html, scripts/design_site.py, scripts/build-agent-content.py, and scripts/finalize.py (decision: D1, round 1) (evidence: src/design/blood.html; src/design/one.html; scripts/design_site.py; scripts/build-agent-content.py; scripts/finalize.py; src/layouts/Menu.astro) (source: request)
- Store clean source URLs in src/design/laravel-rust.html and rely on scripts/tag-outbound-links.mjs via scripts/finalize.py to append utm_source=stackmenu in published output while keeping code blocks untagged (decision: D2, round 1) (evidence: scripts/finalize.py; scripts/tag-outbound-links.mjs; lib/outbound-links.js) (source: request)
- Add /laravel-rust/ only to the Language stack guides list in scripts/build-agent-content.py and add a focused scenario test under tests/scenarios/ matching the Blood guide test coverage (decision: D3, round 1) (evidence: scripts/build-agent-content.py; tests/scenarios/15-blood-guide.test.js; tests/scenarios/18-one-guide.test.js; package.json) (source: request)
- Leave curated profiles, recommendations, generators, selection index, outbound link tagger, package manifests, spec, sponsors, and earlier Intents unchanged, keeping dist/_headers at or below 100 rules (decision: D4, round 1) (evidence: scripts/finalize.py; tests/scenarios/15-blood-guide.test.js; tests/scenarios/18-one-guide.test.js) (source: request)
- Plain engineering prose without hype words in the Laravel Rust guide needs human evaluation (source: request)
- Ensuring the Laravel Rust guide makes no performance, production readiness, or compatibility claims beyond the primary sources and claims no independent run of any command needs human evaluation (source: request)

## Source comparison
- Request acceptance 1 (`npm run build && test -f dist/laravel-rust/index.html && test $(wc -w < dist/laravel-rust.md) -ge 300 && test $(wc -w < dist/agent-content/laravel-rust.md) -ge 300`): addressed in Scenario 1 of `acceptance.feature`.
- Request acceptance 2 (`npm run build && test $(wc -w < dist/laravel-rust.md) -ge 300 && grep -q '<link rel="canonical" href="https://stack.menu/laravel-rust/"' dist/laravel-rust/index.html && grep -q '<loc>https://stack.menu/laravel-rust/</loc>' dist/sitemap.xml`): addressed in Scenario 1 of `acceptance.feature`.
- Request acceptance 3 (`npm run build && test $(wc -w < dist/laravel-rust.md) -ge 300 && grep -q '(/laravel-rust/)' dist/llms.txt`): addressed in Scenario 3 of `acceptance.feature`.
- Request acceptance 4 (`npm run build && test $(wc -w < dist/laravel-rust.md) -ge 300 && python3 -c "import pathlib; r=pathlib.Path('dist'); q='Laravel for Rust is currently in beta. Releases before 1.0 may include breaking changes to APIs and configuration.'; assert all(q in (r/p).read_text() for p in ('laravel-rust/index.html','laravel-rust.md','agent-content/laravel-rust.md'))"`): addressed in Scenario 2 of `acceptance.feature`.
- Request acceptance 5 (`npm run build && test $(wc -w < dist/laravel-rust.md) -ge 300 && python3 -c "import pathlib; t=pathlib.Path('dist/laravel-rust.md').read_text(); assert all(k in t for k in ['https://laravel.com/rust/docs/installation?utm_source=stackmenu','https://github.com/laravel/rust-framework?utm_source=stackmenu','Rust 1.99','--rust','Axum','PostgreSQL','Inertia','/stacks/laravel-livewire-postgresql/','/stacks/rust-service/','2026-12-26','Paid sponsor of stack.menu']); assert chr(8212) not in t"`): addressed in Scenario 2 of `acceptance.feature`.
- Content rules 1-7, primary source facts, clean source URLs, curated profile separation, and unchanged paths: addressed in `intent.md` and Scenarios 1-3 of `acceptance.feature` (with plain engineering prose without hype words and no unsupported claims beyond sources marked for human evaluation in `## Decisions`).
- Content rule 8 (focused test under `tests/scenarios/`): addressed in `intent.md` and `## Tests` (not asserted by new test filename in `acceptance.feature`).

## Tests
- Laravel Rust guide HTML, Markdown twins, canonical metadata, sitemap, bounded header rules, and curated profile separation: add a focused scenario test under tests/scenarios/ modeled on tests/scenarios/15-blood-guide.test.js verifying dist/laravel-rust/index.html, dist/laravel-rust.md, dist/agent-content/laravel-rust.md, dist/sitemap.xml, dist/_headers, dist/selection-index.json, and dist/recommendations.json (scenario)
- Laravel Rust guide beta caveat, primary facts, tagged source links, migration advice, curated guide comparisons, review date, independence note, and mechanical prose checks: assert all required content, clean source URLs, tagged dist URLs, and absence of em dashes or exclamation marks outside code in the new Laravel Rust guide test under tests/scenarios/ (scenario)
- /llms.txt Language stack guides listing without disturbing existing entries or other sections: assert in the new Laravel Rust guide test under tests/scenarios/ that /laravel-rust/ appears under ## Language stack guides only while preserving existing entries (scenario)
- Existing site representations, outbound link tagging, Blood, Elixir, and One guides, and living specification remain unbroken: run npm run check and sh spec/check.sh (existing)

## Feasibility
- none
