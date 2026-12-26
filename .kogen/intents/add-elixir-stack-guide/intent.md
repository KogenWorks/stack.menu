# Add Elixir stack guide page

Slug: add-elixir-stack-guide
Model: not applicable — static page generation and build-time snapshot rendering have no runtime state transitions
Acceptance:
- .kogen/intents/add-elixir-stack-guide/acceptance.feature
- features/steps/add-elixir-stack-guide__guide.js

Add a standalone Elixir stack guide page served at `/elixir/` inside the existing Astro and Python build pipeline (`scripts/design_site.py`, `src/layouts/Menu.astro`, `scripts/build-agent-content.py`, and `scripts/finalize.py`), together with its Markdown twin `dist/elixir.md`, `dist/agent-content/elixir.md`, sitemap entry `<loc>https://stack.menu/elixir/</loc>` in `dist/sitemap.xml`, and `(/elixir/)` entry in `dist/llms.txt`. This change adds the guide page only; it does not replace `https://elixir.menu` or add redirects.

The `/elixir/` page must:
- Reuse the existing `menu/inputs/elixir/` snapshots (`stack.json`, `optional.json`, `runtime.json`, `app-types.json`) directly at build time without copying their data into a second JSON source, preserving each dataset's original `reviewed` date and Apache 2.0 attribution links to `public/menu-assets/elixir-LICENSE.txt` and `public/menu-assets/elixir-NOTICE.txt` (served under `public/menu-assets/`). Do not modify `menu/inputs/provenance.json` or the snapshot files under `menu/inputs/elixir/`.
- Publish relative links found in the snapshots as absolute `https://elixir.menu` addresses, matching `scripts/build-menu.py`.
- Match the existing stack.menu design shell, typography, header/footer, and semantic layout (`Menu.astro`, `public/design/guide.css`, and `src/design/` conventions), keeping all guide content in initial HTML with ordinary links, no client-side hydration required to read the guide, a unique `<title>`, a meta description, and canonical URL `https://stack.menu/elixir/`.
- Render the overview verbatim from the existing `elixir-phoenix-liveview` profile's `summary`, `choose_when`, and `avoid_when` entries with no new advice, link clearly to `/stacks/elixir-phoenix-liveview/`, and render all sections from the snapshots:
  - Application paths (`app-types.json`): `command-line`, `library-project`, `service-project`, `web-project`, `data-project`, `device-project`, `media-project`.
  - Foundation Phoenix web stack (`stack.json`): Application, Accounts and permissions, Jobs and integrations, Queries and APIs, Testing and deployment.
  - OTP, concurrency and performance (`runtime.json`), including Computation and process state.
  - Optional libraries by requirement (`optional.json`).
  - Quick verification commands for a new Phoenix project (`mix format`, `mix format --check-formatted`, `mix compile --warnings-as-errors`, `mix test`, `mix phx.server`) labeled as starting commands, not production-ready or benchmarked claims.
- State the self-hosted-first recommendation policy accurately: defaults are open-source or self-hosted tools wherever a team can reasonably run them; where self-hosting is not viable (such as payments, email relay and domain registration), any pick is unpaid; no sponsor is active on `/elixir/`, and any future optional sponsor placement is clearly labeled `Paid sponsor of stack.menu` and never replaces a default or changes recommendations.
- Keep stored source URLs clean and rely on `scripts/tag-outbound-links.mjs` in `scripts/finalize.py` (enforcing unchanged `lib/outbound-links.js`) so non-excepted outbound links in `dist/elixir/index.html`, `dist/elixir.md`, and `dist/agent-content/elixir.md` carry `utm_source=stackmenu`, without adding custom UTM parameters.
- Register `/elixir/` in `dist/llms.txt` under `## Language stack guides` (creating that section only if it does not exist), outside `## How recommendations and sponsorship work` and outside `## Public site resources`, so `SPON-2` on `/sponsors/` stays intact.
- Use plain, grounded engineering prose in all newly authored copy: zero em dashes, zero exclamation marks, and zero hype adjectives.
- Let `scripts/finalize.py` add two more rules than before in `dist/_headers` (within the 100-rule limit), while `sh spec/check.sh` and `npm run check` keep passing.

Boundaries (must stay unchanged):
- Keep all 16 curated profiles in `menu/profiles.json`, `menu/recommendations.json`, `menu/generators/`, `selection-index.json`, and `/stacks/elixir-phoenix-liveview/` unchanged.
- Do not change `.kogen/project.yaml`, `package.json`, `package-lock.json`, `spec/`, `.kogen/intents/`, `dist/library/index.html`'s single `Compare stacks` link, `dist/sponsors/`, or existing Bruno sponsor placements and campaign URLs. Do not add dependencies.

## Decisions
- Render /elixir/ at build time through scripts/design_site.py and src/layouts/Menu.astro using page language-guide, reusing the normalized menu/inputs/elixir/ snapshot data loaded by scripts/build-menu.py and the verbatim elixir-phoenix-liveview overview without duplicating JSON sources (decision: D1, round 1) (constraint: Do not modify menu/inputs/provenance.json or menu/inputs/elixir/*.json) (constraint: Keep all guide content in initial HTML with no client-side hydration required) (evidence: scripts/design_site.py; scripts/build-menu.py; src/layouts/Menu.astro; src/design/blood.html; menu/profiles.json; menu/inputs/research/elixir.json; menu/inputs/elixir/app-types.json; menu/inputs/elixir/stack.json; menu/inputs/elixir/runtime.json; menu/inputs/elixir/optional.json) (source: request)
- Rely on scripts/build-agent-content.py and scripts/finalize.py with scripts/tag-outbound-links.mjs to generate dist/elixir.md, dist/agent-content/elixir.md, the dist/sitemap.xml entry, two canonical Link rules in dist/_headers, and utm_source=stackmenu outbound link tagging (decision: D2, round 1) (constraint: Do not modify lib/outbound-links.js or add custom UTM parameters) (constraint: Keep dist/_headers within the 100-rule limit) (evidence: scripts/build-agent-content.py; scripts/finalize.py; scripts/tag-outbound-links.mjs; lib/outbound-links.js) (source: request)
- Register /elixir/ in dist/llms.txt inside scripts/build-agent-content.py under ## Language stack guides, creating that section only if absent so SPON-2 on /sponsors/ stays intact (decision: D3, round 1) (constraint: Keep /elixir/ outside ## How recommendations and sponsorship work and ## Public site resources) (constraint: Do not modify spec/) (evidence: scripts/build-agent-content.py; spec/steps.mjs) (source: request)
- Preserve all 16 curated profiles, dist/library/index.html's single Compare stacks link, dist/sponsors/, and Bruno sponsor placements unchanged, and add a focused scenario test under tests/scenarios/ for /elixir/ (decision: D4, round 1) (constraint: Do not add dependencies or modify package.json, package-lock.json, .kogen/project.yaml, spec/, or .kogen/intents/) (evidence: package.json; menu/profiles.json; spec/steps.mjs; tests/scenarios/15-blood-guide.test.js) (source: request)
- Plain, grounded engineering prose with zero hype adjectives in newly authored /elixir/ copy needs human evaluation during review, while automated acceptance checks verify zero em dashes and zero exclamation marks (source: request)

## Source comparison
- Baseline measured on `main` at commit `6414059`: `dist/elixir/index.html`, `dist/elixir.md`, and `dist/agent-content/elixir.md` are absent, `dist/sitemap.xml` lacks `<loc>https://stack.menu/elixir/</loc>`, and `dist/llms.txt` lacks `(/elixir/)` for `/llms.txt`; addressed by Scenario 1 and Scenario 4.
- Request acceptance 1 (`npm run build && test -f dist/elixir/index.html && test -f dist/elixir.md && test -f dist/agent-content/elixir.md`): addressed by Scenario 1 in `acceptance.feature`.
- Request acceptance 2 (`grep -q '<link rel="canonical" href="https://stack.menu/elixir/"' dist/elixir/index.html && grep -q '<loc>https://stack.menu/elixir/</loc>' dist/sitemap.xml`): addressed by Scenario 1 in `acceptance.feature`.
- Request acceptance 3 (`grep -q '(/elixir/)' dist/llms.txt`): addressed by Scenario 4 in `acceptance.feature`.
- Request acceptance 4 (`grep -q '/stacks/elixir-phoenix-liveview/' dist/elixir/index.html && grep -q 'Paid sponsor of stack.menu' dist/elixir/index.html && grep -q 'utm_source=stackmenu' dist/elixir/index.html`): addressed by Scenario 2 and Scenario 3 in `acceptance.feature`.
- Request acceptance 5 (`python3 -c "import pathlib; t=pathlib.Path('dist/elixir/index.html').read_text(); assert all(k in t for k in ['command-line','library-project','service-project','web-project','data-project','device-project','media-project','Accounts and permissions','Jobs and integrations','Computation and process state','elixir-LICENSE.txt','elixir-NOTICE.txt'])"`): addressed by Scenario 2 in `acceptance.feature`.
- Snapshot reuse, `reviewed` dates, `https://elixir.menu` relative link normalization, `elixir-phoenix-liveview` verbatim overview, five Mix starting commands, self-hosted-first policy, `utm_source=stackmenu` tagging, zero em dashes and exclamation marks, `dist/_headers` +2 rules within 100, and unchanged scope boundaries: addressed by Scenarios 1 through 4 and `## Decisions`. Plain, grounded engineering prose and zero hype adjectives require human evaluation as recorded in `## Decisions`.

## Tests
- Built `/elixir/` HTML, Markdown twins, canonical URL, sitemap entry, `+2` canonical `Link` rules in `dist/_headers` within 100 rules, and unchanged 16 curated profiles: add `tests/scenarios/16-elixir-guide.test.js` (scenario)
- Verbatim `elixir-phoenix-liveview` overview, `/stacks/elixir-phoenix-liveview/` link, `menu/inputs/elixir/` snapshot sections, `reviewed` dates, Apache 2.0 attribution links, `https://elixir.menu` absolute links, and five Mix starting commands: add assertions in `tests/scenarios/16-elixir-guide.test.js` (scenario)
- Self-hosted-first recommendation policy, `Paid sponsor of stack.menu` rule, `utm_source=stackmenu` outbound link tagging across HTML and Markdown twins, zero em dashes and zero exclamation marks in newly authored copy, and `dist/llms.txt` placement under `## Language stack guides` only: add assertions in `tests/scenarios/16-elixir-guide.test.js` (scenario)
- Existing routing, representation, outbound link, `SPON-2`, `dist/_headers`, `dist/library/index.html`, and `dist/sponsors/` invariants remain intact: run `sh spec/check.sh` and `npm run check` (existing)

## Feasibility
- none
