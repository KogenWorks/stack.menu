# Add Blood programming language stack guide page

Slug: add-blood-stack-guide
Model: not applicable — static informational guide page and llms.txt entry with no stateful transitions
Acceptance:
- .kogen/intents/add-blood-stack-guide/acceptance.feature
- features/steps/add-blood-stack-guide__steps.js

Add a standalone Blood programming language stack guide page served at `/blood/` inside the existing Astro and Python build pipeline (`scripts/design_site.py`, `src/layouts/Menu.astro`, `scripts/build-agent-content.py`, and `scripts/finalize.py`). Blood is early pre-alpha, so keep `/blood/` as an informational language guide page and do not add it to the 16 curated production profiles in `menu/profiles.json` or `menu/recommendations.json`.

Keep all guide content in initial HTML with ordinary links matching the stack.menu layout shell, typography, header and footer, unique `<title>`, meta description, and canonical URL `https://stack.menu/blood/`. Place the pre-alpha status warning ("do not use in production", no backward compatibility before 1.0, known gaps in the ownership checker, and unaudited cryptography and TLS), the source review date `2026-12-26`, and clean links to the primary sources (`https://blood-lang.org/`, `https://blood-lang.org/llms.txt`, and `https://github.com/anomalyco/blood`) near the top of the page. Rely on the existing build-time outbound link tagger (`scripts/tag-outbound-links.mjs` in `scripts/finalize.py`, enforcing `lib/outbound-links.js`) so every non-excepted outbound link in `dist/blood/index.html`, `dist/blood.md`, and `dist/agent-content/blood.md` carries `utm_source=stackmenu`.

Cover the verified facts reviewed on `2026-12-26` (MIT license, default branch `dev`, about 12k GitHub stars, examples documented on Blood 0.0.19, cache moved to `~/.cache/blood` in v0.0.23):
- Language design: systems language with compile-time ownership checks, no garbage collector, no lifetime parameters, typed effects (`needs { ... }` with `provide` for replacing services in tests), structured concurrency (`race`), and `@derive` compile-time code generation (`std.Json`, `http.Api`, `sql.Row`, CLI).
- Testing and verification: incremental `blood check` and `blood test`, property-based testing with shrinking and `--replay`, and finite model checking via `verify`.
- Compilation targets: native code (macOS 15+ Apple Silicon, Linux x86-64/arm64, experimental Windows x86-64) and WebAssembly (requires `wasm-ld`).
- Standard library and first-party packages:
  - Apps and terminals: `ui` (GPU native windows; macOS Xcode CLT 16.3+, Linux Clang 19+ / Vulkan / `wgpu-native` v29 / Wayland / XCB / xkbcommon / FreeType / `HarfBuzz` (not `HarBuzz`) / Fontconfig; browser apps via `ui.web`), `tui`, `terminal`, `vt`, `motion`.
  - Databases: `sql`, `bsqlite` (SQLite implementation written in Blood), `pg`, `redis`, `kv`.
  - Networking and observability: `http`, `grpc`, `jsonrpc`, `otel`, `metrics`.
  - Data formats, compression, text, media: `toml`, `yaml`, `csv`, `cbor`, `msgpack`, `proto`, `md`, `std.compress` (deflate, gzip, zstd), `lz4`, `xz`, `snappy`, `zip`, `tar`, `regex`, `diff`, `fuzzy`, `syntax`, `image`, `audio`, `color`, `math`.
- Agent and editor workflow: `skills/blood/SKILL.md`, `https://blood-lang.org/llms.txt`, `blood guide`, `blood guide std`, `blood lsp`, editor setup under `editors/` for VS Code, Zed, Neovim, and Sublime Text, and that the repository currently accepts issues for bug reports and ideas rather than outside pull requests.
- Comparison section: honest criteria for evaluating Blood today (experiments, prototypes, learning effects/verification, local CLI/Wasm trials) versus choosing Go (`/stacks/go-service/`, `/stacks/go-cli/`), Rust (`/stacks/rust-service/`, `/stacks/rust-cli/`), or Elixir (`/stacks/elixir-phoenix-liveview/`) for production software today, without inventing benchmarks or claiming independent execution of Blood examples.
- Independence note: defaults are open-source or self-hosted where practical, no sponsor is active on `/blood/`, and any future optional placement is labeled `Paid sponsor of stack.menu`.
- Plain engineering prose: zero em dashes (`—`), zero exclamation marks (`!`) outside code blocks, and zero hype adjectives.

Register `/blood/` in `dist/llms.txt` under `## Language stack guides` (outside `## How recommendations and sponsorship work` and outside `## Public site resources`, so `SPON-2` on `/sponsors/` stays intact). Let `scripts/build-agent-content.py` generate `dist/blood.md` and `dist/agent-content/blood.md`, and let `scripts/finalize.py` add `<loc>https://stack.menu/blood/</loc>` to `dist/sitemap.xml` and canonical `Link` headers to `dist/_headers` (at most 100 rules total).

Unchanged boundaries: do not modify `menu/profiles.json`, `menu/recommendations.json`, `menu/generators/`, `selection-index.json`, `.kogen/project.yaml`, `package.json`, `package-lock.json`, `lib/outbound-links.js`, `spec/`, or earlier Intents under `.kogen/intents/`; do not modify `dist/library/index.html`'s single `Compare stacks` link, `dist/sponsors/` pages, or existing Bruno sponsor placements and campaign URLs; do not add dependencies.

## Decisions
- Serve /blood/ as a standalone informational guide page wired through scripts/design_site.py and src/layouts/Menu.astro without adding Blood to menu/profiles.json or menu/recommendations.json (decision: D1, round 1) (constraint: Do not modify menu/profiles.json, menu/recommendations.json, menu/generators/, or selection-index.json) (evidence: scripts/design_site.py; src/layouts/Menu.astro; src/pages/[...page].astro; scripts/build-menu.py) (source: request)
- Rely on scripts/build-agent-content.py and scripts/finalize.py with scripts/tag-outbound-links.mjs and lib/outbound-links.js to generate dist/blood.md, dist/agent-content/blood.md, the dist/sitemap.xml entry, canonical Link headers in dist/_headers within 100 rules, and utm_source=stackmenu attribution on non-excepted outbound links (decision: D2, round 1) (constraint: Keep stored source URLs clean and do not modify lib/outbound-links.js) (evidence: scripts/build-agent-content.py; scripts/finalize.py; scripts/tag-outbound-links.mjs; lib/outbound-links.js; astro.config.mjs) (source: request)
- Register /blood/ in dist/llms.txt under a separate ## Language stack guides section outside ## How recommendations and sponsorship work and outside ## Public site resources so SPON-2 on /sponsors/ remains intact (decision: D3, round 1) (constraint: Do not modify spec/ or move /sponsors/ out of Public site resources) (evidence: scripts/minimal_site.py; scripts/build-agent-content.py; spec/features/03-sponsorship.feature; spec/steps.mjs) (source: request)
- Author /blood/ in plain engineering prose with zero em dashes, zero exclamation marks outside code blocks, zero hype adjectives, HarfBuzz rather than HarBuzz in the Linux UI prerequisites, the pre-alpha production warning and 2026-12-26 review date near the top, and the self-hosted-first independence note naming Paid sponsor of stack.menu (decision: D4, round 1) (constraint: Add no dependencies and do not modify package.json, package-lock.json, .kogen/project.yaml, dist/library/index.html Compare stacks link, or dist/sponsors/) (evidence: src/design/sponsors.html; tailwind.config.mjs; package.json) (source: request)
- Confirming plain engineering prose with zero hype adjectives (for example avoiding marketing phrasing such as "stupidly fast") needs human evaluation (source: request)
- Confirming honest comparison criteria for evaluating Blood today versus Go, Rust, or Elixir without inventing benchmarks or claiming independent execution of Blood examples needs human evaluation (source: request)

## Source comparison
- Baseline measured on `main` at commit `6414059`: `npm run build` produced 32 canonical pages and 64 header rules in `dist/_headers` with no `/blood/` outputs; addressed by publishing `dist/blood/index.html`, `dist/blood.md`, `dist/agent-content/blood.md`, `<loc>https://stack.menu/blood/</loc>` in `dist/sitemap.xml`, canonical `Link` headers in `dist/_headers`, and `(/blood/)` in `dist/llms.txt` (see `acceptance.feature`).
- Request acceptance 1 (`npm run build && test -f dist/blood/index.html && test -f dist/blood.md && test -f dist/agent-content/blood.md`): addressed by Scenario 1 in `acceptance.feature`.
- Request acceptance 2 (`grep -q '<link rel="canonical" href="https://stack.menu/blood/"' dist/blood/index.html && grep -q '<loc>https://stack.menu/blood/</loc>' dist/sitemap.xml`): addressed by Scenario 1 in `acceptance.feature`.
- Request acceptance 3 (`grep -q '(/blood/)' dist/llms.txt`): addressed by Scenario 4 in `acceptance.feature`.
- Request acceptance 4 (`grep -qi 'do not use.*production' dist/blood/index.html && grep -qi 'ownership' dist/blood/index.html && grep -qi 'unaudited' dist/blood/index.html && grep -q 'utm_source=stackmenu' dist/blood/index.html`): addressed by Scenario 2 in `acceptance.feature`.
- Request acceptance 5 (`python3 -c "import pathlib,re; md=pathlib.Path('dist/blood.md').read_text(); no_code=re.sub(r'\x60\x60\x60.*?\x60\x60\x60','',md,flags=re.S); assert '—' not in no_code and '!' not in no_code; assert all(k in md for k in ['sql','bsqlite','pg','redis','kv','http','grpc','otel','skills/blood/','llms.txt','verify','wasm-ld','/stacks/go-service/','/stacks/rust-service/','/stacks/elixir-phoenix-liveview/'])"`): addressed by Scenario 3 in `acceptance.feature`.
- Request acceptance 6 (`sh spec/check.sh` and `npm run check` exit 0, and `dist/_headers` stays at or below 100 rules): addressed by Scenario 1 header cap check and configured repository checks in `## Tests`.
- Request spelling note (`HarfBuzz` not `HarBuzz`) and unchanged boundaries (`menu/profiles.json`, `menu/recommendations.json`, `menu/generators/`, `selection-index.json`, `.kogen/project.yaml`, `package.json`, `package-lock.json`, `lib/outbound-links.js`, `spec/`, `.kogen/intents/`, `dist/library/index.html` `Compare stacks`, `dist/sponsors/`): addressed in Decisions D1-D4 and `acceptance.feature`.

## Tests
- Build publishes /blood/ HTML, Markdown twins, sitemap entry, canonical headers within 100 rules, and /llms.txt Language stack guides entry: add a scenario test in `tests/scenarios/` covering the built `/blood/` outputs and `dist/llms.txt` section placement (scenario)
- Blood guide states pre-alpha warning, review date, primary sources with utm_source=stackmenu tagging, independence note, HarfBuzz spelling, verified technical tokens, and excludes em dashes and exclamation marks outside code blocks: assert HTML and Markdown content rules in the new scenario test (scenario)
- Existing curated profiles, recommendations, outbound link tagging, representations, and sponsorship separation remain intact: run `npm run check` and `sh spec/check.sh` unchanged (existing)

## Feasibility
- none
