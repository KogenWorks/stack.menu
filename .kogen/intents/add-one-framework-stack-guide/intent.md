# Add One framework stack guide

Slug: add-one-framework-stack-guide
Model: not applicable — adding a static standalone guide page and its Markdown, sitemap, and llms.txt build outputs introduces no stateful transitions.
Acceptance:
- .kogen/intents/add-one-framework-stack-guide/acceptance.feature
- features/steps/add-one-framework-stack-guide__guide.js

Add a standalone informational guide for the One framework (onestack.dev) at `/one/`, built the same way `/blood/` is (`src/design/one.html`, registered in `scripts/design_site.py`, linked under `## Language stack guides` in `scripts/build-agent-content.py`, and finalized by `scripts/finalize.py`). One is an alpha stack, not one of the 16 curated production profiles or recommendations.

Include all guide content in the initial HTML inside the existing layout shell (`src/layouts/Menu.astro`) with a unique `<title>`, `<meta name="description">`, and canonical `https://stack.menu/one/`. The build must emit `dist/one/index.html`, `dist/one.md` (at least 300 words), `dist/agent-content/one.md` (at least 300 words), `<loc>https://stack.menu/one/</loc>` in `dist/sitemap.xml`, canonical `Link` headers in `dist/_headers` (keeping total rules at or below 100), and a link to `(/one/)` in `dist/llms.txt` under `## Language stack guides` only while preserving every existing entry.

Required content and source facts (reviewed `2026-12-26`; recheck primary sources and versions before writing, and if a recheck changes any fact, show the recheck date beside `2026-12-26`):
- Caveat shown near the top, quoted verbatim from the maker: `One is in alpha.`
- Architecture: One runs React on its own engine, targeting native apps and the web from one source tree; its introduction says it bundles without Vite, Metro, or Babel.
- Per-platform maturity table from the status page (do not call One stable as a whole):
  - iOS: `Mostly Stable`
  - Web and macOS: `Developing`
  - Android: `Early`
  - Linux and Windows: `Experimental` (include the Windows note: `installed release builds and GPU scroll timing are still in progress`)
  - Data and sync: `Outside One`
- Platform support: quote `What runs differs by platform: a native implementation, a safe fallback, or nothing at all.` and link the platform support page instead of claiming API parity.
- Package and repository facts: version `3.26.3` on npm (package `one`) and GitHub (`2026-12-26`), MIT license, copyright Nate Wienert (who also publishes the npm package), repository `onejs/one`.
- Quick start: `curl -fsSL https://onestack.dev/install.sh | sh`, then `one create my-app`, `cd my-app`, `one dev`. Note that the docs state the binary needs no Node, Bun, npm, or sudo and runs on Apple Silicon Macs and Linux x64 and arm64, the README also lists Windows x64, and the iPhone simulator needs an Apple Silicon Mac with Xcode.
- Existing One v2 or React Native apps: link the upgrade guide, which lists the built-in sync module as removed and builds on its own native host by default.
- Primary sources to link with clean URLs in `src/design/one.html` (so the build tagger appends `utm_source=stackmenu` in published output):
  - `https://onestack.dev`
  - `https://onestack.dev/docs/status`
  - `https://onestack.dev/docs/introduction`
  - `https://onestack.dev/docs/quick-start`
  - `https://onestack.dev/native/platform-support`
  - `https://onestack.dev/docs/upgrade`
  - `https://github.com/onejs/one`
- Curated profile boundary and comparisons: state that One (onestack.dev) is not one of the curated profiles, and explain when to try it against `/stacks/expo-react-native/`, `/stacks/swift-swiftui-ios/`, `/stacks/kotlin-compose-android/`, and `/stacks/typescript-next-node/`.
- Boundaries and prose: claim no performance, production readiness, or compatibility beyond the sources and no independent execution of any command. State the independence note as `/blood/` does: self-hosted-first defaults, no sponsor is active on `/one/`, and any future optional placement is labeled `Paid sponsor of stack.menu`. Use plain engineering prose: no em dashes (`—`), no exclamation marks outside code, and no hype words.
- Add a focused test under `tests/scenarios/` modeled on `tests/scenarios/15-blood-guide.test.js`.

Leave unchanged: `menu/profiles.json`, `menu/recommendations.json`, `menu/generators/`, `lib/selection-index.json`, `lib/outbound-links.js`, `package.json`, `package-lock.json`, `spec/`, sponsor pages and placements, and earlier Intents. Add no new dependencies. Keep `sh spec/check.sh` and `npm run check` passing.

## Decisions
- Build /one/ as a standalone static guide page using the Blood guide pattern in src/design/one.html, scripts/design_site.py, scripts/build-agent-content.py, and scripts/finalize.py (decision: D1, round 1) (evidence: src/design/blood.html; scripts/design_site.py; scripts/build-agent-content.py; scripts/finalize.py; src/layouts/Menu.astro) (source: request)
- Store clean source URLs in src/design/one.html and rely on scripts/tag-outbound-links.mjs via scripts/finalize.py to append utm_source=stackmenu in published output while keeping code blocks untagged (decision: D2, round 1) (evidence: scripts/finalize.py; scripts/tag-outbound-links.mjs; lib/outbound-links.js) (source: request)
- Add /one/ only to the Language stack guides list in scripts/build-agent-content.py and add a focused scenario test under tests/scenarios/ matching the Blood guide test coverage (decision: D3, round 1) (evidence: scripts/build-agent-content.py; tests/scenarios/15-blood-guide.test.js; package.json) (source: request)
- Leave curated profiles, recommendations, generators, selection index, outbound link tagger, package manifests, spec, sponsors, and earlier Intents unchanged, keeping dist/_headers at or below 100 rules (decision: D4, round 1) (evidence: scripts/finalize.py; tests/scenarios/15-blood-guide.test.js; spec/check.sh) (source: request)
- Plain engineering prose without hype words in the One guide needs human evaluation (source: request)
- Ensuring the One guide makes no performance, production readiness, or compatibility claims beyond the primary sources and claims no independent run of any command needs human evaluation (source: request)

## Source comparison
- Request acceptance 1 (`npm run build && test -f dist/one/index.html && test $(wc -w < dist/one.md) -ge 300 && test $(wc -w < dist/agent-content/one.md) -ge 300`): addressed in Scenario 1 of `acceptance.feature`.
- Request acceptance 2 (`npm run build && test $(wc -w < dist/one.md) -ge 300 && grep -q '<link rel="canonical" href="https://stack.menu/one/"' dist/one/index.html && grep -q '<loc>https://stack.menu/one/</loc>' dist/sitemap.xml`): addressed in Scenario 1 of `acceptance.feature`.
- Request acceptance 3 (`npm run build && test $(wc -w < dist/one.md) -ge 300 && grep -q '(/one/)' dist/llms.txt`): addressed in Scenario 3 of `acceptance.feature`.
- Request acceptance 4 (`npm run build && test $(wc -w < dist/one.md) -ge 300 && python3 -c "import pathlib; r=pathlib.Path('dist'); q='One is in alpha.'; assert all(q in (r/p).read_text() for p in ('one/index.html','one.md','agent-content/one.md'))"`): addressed in Scenario 2 of `acceptance.feature`.
- Request acceptance 5 (`npm run build && test $(wc -w < dist/one.md) -ge 300 && python3 -c "import pathlib; t=pathlib.Path('dist/one.md').read_text(); assert all(k in t for k in ['https://onestack.dev/docs/status?utm_source=stackmenu','https://github.com/onejs/one?utm_source=stackmenu','Mostly Stable','Developing','Early','Experimental','one create','Xcode','/stacks/expo-react-native/','2026-12-26','Paid sponsor of stack.menu']); assert chr(8212) not in t"`): addressed in Scenario 2 of `acceptance.feature`.
- Content rules 1-7, primary source facts, clean source URLs, curated profile separation, and unchanged paths: addressed in `intent.md` and Scenarios 1-3 of `acceptance.feature` (with plain engineering prose without hype words and no unsupported claims beyond sources marked for human evaluation in `## Decisions`).
- Content rule 8 (focused test under `tests/scenarios/`): addressed in `intent.md` and `## Tests` (not asserted by new test filename in `acceptance.feature`).

## Tests
- One guide HTML, Markdown twins, canonical metadata, sitemap, bounded header rules, and curated profile separation: add a focused scenario test under tests/scenarios/ modeled on tests/scenarios/15-blood-guide.test.js verifying dist/one/index.html, dist/one.md, dist/agent-content/one.md, dist/sitemap.xml, dist/_headers, dist/selection-index.json, and dist/recommendations.json (scenario)
- One guide alpha caveat, per-platform status table, primary facts, tagged source links, curated guide comparisons, review date, independence note, and mechanical prose checks: assert all required content, clean source URLs, tagged dist URLs, and absence of em dashes or exclamation marks outside code in the new One guide test under tests/scenarios/ (scenario)
- /llms.txt Language stack guides listing without disturbing existing entries or other sections: assert in the new One guide test under tests/scenarios/ that /one/ appears under ## Language stack guides only while preserving existing entries (scenario)
- Existing site representations, outbound link tagging, Blood and Elixir guides, and living specification remain unbroken: run npm run check and sh spec/check.sh (existing)

## Feasibility
- none
