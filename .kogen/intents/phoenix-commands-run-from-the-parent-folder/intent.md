# Run Phoenix commands from parent folder

Slug: phoenix-commands-run-from-the-parent-folder
Model: not applicable — static generator profile command update with no state transitions
Acceptance:
- .kogen/intents/phoenix-commands-run-from-the-parent-folder/acceptance.feature
- features/steps/phoenix-commands-run-from-the-parent-folder__steps.js

Update the `commands` lists of the three starting points in `menu/generators/elixir-phoenix-liveview.json` (`elixir-phoenix-liveview`) so no starting point has `cd {{app}}` as a command of its own and every command after project creation runs from the parent folder in a `(cd {{app}} && …)` subshell:

- `"Phoenix browser application with LiveView and PostgreSQL"`: `mix archive.install hex phx_new --force`, `mix phx.new {{app}} --database postgres --install`, `(cd {{app}} && yes y | mix phx.gen.auth Accounts User users)`, `(cd {{app}} && mix deps.get)`;
- `"Phoenix JSON API application"`: `mix archive.install hex phx_new --force`, `mix phx.new {{app}} --no-html --no-assets --install`, `(cd {{app}} && mix deps.get)`;
- `"Plain Mix library or supervised OTP service"`: `mix new {{app}}`.

Only the `commands` lists of `menu/generators/elixir-phoenix-liveview.json` change. Nothing else in `menu/` changes.

Not part of this change: the copies of the old browser-app command list pinned by earlier Intents `stack-menu-generator-commands` and `starting-points-publish-commands`; they record what was true when those Intents landed and remain unchanged.

Rebuild the site (`npm run build`) so published outputs (`dist/generators/elixir-phoenix-liveview.json`, `dist/generators.json`, and `dist/stacks/elixir-phoenix-liveview/record.json`) stay in step, and keep `make check` passing.

## Decisions
- Update the commands lists of the three starting points in menu/generators/elixir-phoenix-liveview.json so no starting point has cd {{app}} as a command of its own and post-creation commands run from the parent folder in (cd {{app}} && ...) subshells, then rebuild the site (decision: D1, round 1) (constraint: Only the commands lists of menu/generators/elixir-phoenix-liveview.json change; nothing else in menu/ changes) (constraint: Browser app commands become ["mix archive.install hex phx_new --force", "mix phx.new {{app}} --database postgres --install", "(cd {{app}} && yes y | mix phx.gen.auth Accounts User users)", "(cd {{app}} && mix deps.get)"]) (constraint: JSON API commands become ["mix archive.install hex phx_new --force", "mix phx.new {{app}} --no-html --no-assets --install", "(cd {{app}} && mix deps.get)"]) (constraint: Plain Mix project commands become ["mix new {{app}}"]) (constraint: Earlier Intents stack-menu-generator-commands and starting-points-publish-commands remain unchanged) (evidence: menu/generators/elixir-phoenix-liveview.json; package.json; scripts/generator_content.py; tests/scenarios/8-representations.test.js; tests/scenarios/10-generator-commands.test.js) (assumption: Execution of the three updated command lists on 20 Dec 2026 with Elixir 1.20.4 and phx_new 1.8.19 is taken from the request rather than re-run during shaping) (source: request)

## Source comparison
- Addressed: in a fresh production build of the site, no starting point of `elixir-phoenix-liveview` has a command equal to `cd {{app}}` (covered by acceptance scenario `"No starting point changes folder with a command of its own"`).
- Addressed: in the same fresh production build, the first starting point's commands end with `(cd {{app}} && yes y | mix phx.gen.auth Accounts User users)` and `(cd {{app}} && mix deps.get)`, the JSON API starting point's commands are `mix archive.install hex phx_new --force`, `mix phx.new {{app}} --no-html --no-assets --install`, `(cd {{app}} && mix deps.get)`, and the plain Mix starting point's commands are `mix new {{app}}` (covered by acceptance scenario `"The commands after project creation run from the parent folder"`).
- Addressed: only the `commands` lists of `menu/generators/elixir-phoenix-liveview.json` change and nothing else in `menu/` changes (stated in prose and D1).
- Excluded by request: copies of the old browser-app command list pinned by earlier Intents `stack-menu-generator-commands` and `starting-points-publish-commands` are explicitly not part of this change (stated in prose and D1).

## Tests
- Published Elixir Phoenix generator starting points omit standalone cd {{app}} and run post-creation commands from the parent folder: acceptance scenarios verifying the published starting points in a fresh production build (regression)
- Generator starting-point commands remain valid string arrays using only the app placeholder: tests/scenarios/10-generator-commands.test.js (existing)
- Published generator files agree with menu/generators/elixir-phoenix-liveview.json: tests/scenarios/8-representations.test.js (existing)

## Feasibility
- none
