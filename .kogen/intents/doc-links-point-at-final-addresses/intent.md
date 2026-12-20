# Update redirecting doc links to final addresses

Slug: doc-links-point-at-final-addresses
Model: not applicable — static generator profile source URL updates with no state transitions
Acceptance:
- .kogen/intents/doc-links-point-at-final-addresses/acceptance.feature
- features/steps/doc-links-point-at-final-addresses__steps.js

Update the 30 redirecting documentation links across three generator profiles so each `url` points directly at the final HTTP 200 address (checked on 20 Dec 2026 across all 16 generator profiles; the other 13 profiles have no redirecting link):

- `menu/generators/laravel-livewire-postgresql.json` (`laravel-livewire-postgresql`): update the 10 links under `https://laravel.com/framework/docs/13.x/` to `https://laravel.com/php/docs/13.x/`.
- `menu/generators/elixir-phoenix-liveview.json` (`elixir-phoenix-liveview`): update all 19 links under `https://hexdocs.pm/<package>/` to `https://<package>.hexdocs.pm/`.
- `menu/generators/expo-react-native.json` (`expo-react-native`): update `https://docs.expo.dev/submit/introduction/` to `https://docs.expo.dev/deploy/submit-to-app-stores/`.

Apply the exact patch `/home/lanes/work.noindex/keep/stack-menu-facts/E2-doc-urls-final.patch` on this lane's host (whose sha256 starts with `ff945d97b43dd959`) with `git apply`, touching `menu/generators/laravel-livewire-postgresql.json`, `menu/generators/elixir-phoenix-liveview.json` and `menu/generators/expo-react-native.json` and changing nothing else in `menu/`. In those three files, only `url` values change; no command and no sentence changes. Rebuild the site so published outputs (`dist/generators/<profile>.json`, `dist/generators.json` and `dist/stacks/<profile>/record.json`) stay in step, and keep `make check` passing with no other tracked file changed.

## Decisions
- Apply /home/lanes/work.noindex/keep/stack-menu-facts/E2-doc-urls-final.patch (sha256 prefix ff945d97b43dd959) with git apply to update the 30 redirecting documentation source URLs across menu/generators/laravel-livewire-postgresql.json, menu/generators/elixir-phoenix-liveview.json and menu/generators/expo-react-native.json to their final HTTP 200 addresses, then rebuild published site outputs (decision: D1, round 1) (constraint: Only menu/generators/laravel-livewire-postgresql.json, menu/generators/elixir-phoenix-liveview.json and menu/generators/expo-react-native.json change in menu/) (constraint: Only url values change in those three files; no command and no sentence changes) (evidence: menu/generators/laravel-livewire-postgresql.json; menu/generators/elixir-phoenix-liveview.json; menu/generators/expo-react-native.json; scripts/build-menu.py; scripts/generator_content.py; tests/scenarios/8-representations.test.js; tests/scenarios/10-generator-commands.test.js) (assumption: The live HTTP 200 redirect targets checked on 20 Dec 2026 and the exact contents of /home/lanes/work.noindex/keep/stack-menu-facts/E2-doc-urls-final.patch outside this checkout are taken from the request rather than fetched or read during shaping) (source: request)

## Source comparison
- Addressed: in a fresh production build of the site, the `laravel-livewire-postgresql` generator profile does not contain `laravel.com/framework/docs` and contains `https://laravel.com/php/docs/13.x/installation` (covered by acceptance scenario `"The Laravel profile links to the current documentation path"`).
- Addressed: in the same build, the `elixir-phoenix-liveview` generator profile does not contain `https://hexdocs.pm/` and contains `https://phoenix.hexdocs.pm/installation.html` (covered by acceptance scenario `"The Phoenix profile links to the current documentation host"`).
- Addressed: in the same build, the `expo-react-native` generator profile does not contain `docs.expo.dev/submit/introduction` and contains `https://docs.expo.dev/deploy/submit-to-app-stores/` (covered by acceptance scenario `"The Expo profile links to the current submit page"`).
- Addressed: Build applies `/home/lanes/work.noindex/keep/stack-menu-facts/E2-doc-urls-final.patch` (sha256 prefix `ff945d97b43dd959`) with `git apply`, touching only `menu/generators/laravel-livewire-postgresql.json`, `menu/generators/elixir-phoenix-liveview.json` and `menu/generators/expo-react-native.json` in `menu/` and changing only `url` values with no command and no sentence changes (stated in prose and D1).

## Tests
- Published Laravel generator profile uses the current PHP documentation path rather than the redirecting framework path: acceptance scenario verifying the published Laravel profile URLs in the fresh production build (regression)
- Published Phoenix generator profile uses package subdomains on hexdocs.pm rather than redirecting path URLs: acceptance scenario verifying the published Phoenix profile URLs in the fresh production build (regression)
- Published Expo generator profile uses the current app-store submission documentation URL rather than the redirecting submit path: acceptance scenario verifying the published Expo profile URLs in the fresh production build (regression)
- Published generator files agree with their source JSON files under menu/generators/: tests/scenarios/8-representations.test.js (existing)
- Starting point commands across generator profiles remain valid and unchanged: tests/scenarios/10-generator-commands.test.js (existing)

## Feasibility
- none
