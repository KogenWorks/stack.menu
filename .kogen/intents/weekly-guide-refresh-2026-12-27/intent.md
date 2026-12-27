# Refresh 13 guides to latest releases

Slug: weekly-guide-refresh-2026-12-27
Model: not applicable — static guide content, manifest entries, and scenario test updates have no interacting state machine
Acceptance:
- .kogen/intents/weekly-guide-refresh-2026-12-27/acceptance.feature
- features/steps/weekly-guide-refresh-2026-12-27__guide_refresh.js

On 2026-12-27 (KogenWorks/stack.menu main `7520de3`), `scripts/check-guide-versions.py` found newer official releases for 13 guides. Recheck the official primary sources that ONLY these 13 listed guides link, then update each listed guide's stated versions, commands or pins where primary documentation changed, review date (`reviewed_on` or source review date), and corresponding entry (`version` and `checked_on`) in `menu/guide-versions.json`:

- `astro-content` (`menu/generators/astro-content.json`, checked 2026-12-20): Astro `7.5.2` -> `7.5.3` (`https://registry.npmjs.org/astro/latest`)
- `elixir-phoenix-liveview` (`menu/generators/elixir-phoenix-liveview.json`, checked 2026-12-20): Elixir `1.20.4` -> `v1.20.5` (`https://github.com/elixir-lang/elixir/tags.atom`)
- `typescript-react-vite-browser` (`menu/generators/typescript-react-vite-browser.json`, checked 2026-12-20): create-vite `9.4.1` -> `9.4.2` (`https://registry.npmjs.org/create-vite/latest`)
- `rails-hotwire-postgresql` (`menu/generators/rails-hotwire-postgresql.json`, checked 2026-12-20): Ruby `4.0.10` -> `v4.1.0` (`https://github.com/ruby/ruby/tags.atom`)
- `laravel-livewire-postgresql` (`menu/generators/laravel-livewire-postgresql.json`, checked 2026-12-20): Laravel `13.48.0` -> `v13.49.0` (`https://repo.packagist.org/p2/laravel/framework.json`)
- `rust-service` (`menu/generators/rust-service.json`, checked 2026-12-20): Rust `1.100.1` -> `1.101.0` (`https://static.rust-lang.org/dist/channel-rust-stable.toml`)
- `python-fastapi` (`menu/generators/python-fastapi.json`, checked 2026-12-20): fastapi `0.168.3` -> `0.168.5` (`https://pypi.org/pypi/fastapi/json`)
- `rust-cli` (`menu/generators/rust-cli.json`, checked 2026-12-20): Rust `1.100.1` -> `1.101.0` (`https://static.rust-lang.org/dist/channel-rust-stable.toml`)
- `expo-react-native` (`menu/generators/expo-react-native.json`, checked 2026-12-20): Expo `58.1.4` -> `58.1.5` (`https://registry.npmjs.org/expo/latest`)
- `blood` (`src/design/blood.html`, checked 2026-12-26): Blood `v0.0.23` -> `v0.0.25` (`https://github.com/anomalyco/blood/tags.atom`)
- `one` (`src/design/one.html`, checked 2026-12-26): One `3.26.3` -> `3.26.4` (`https://registry.npmjs.org/one/latest`)
- `laravel-rust` (`src/design/laravel-rust.html`, checked 2026-12-26): Laravel for Rust `v0.6.0` -> `v0.7.0` (`https://github.com/laravel/rust-framework/tags.atom`)
- `laravel-go` (`src/design/laravel-go.html`, checked 2026-12-26): Laravel for Go `v0.6.0` -> `v0.7.0` (`https://github.com/laravel/go-framework/tags.atom`)

Required verification commands:
1. `python3 -I scripts/check-guide-versions.py --validate`
2. `python3 -I -c 'import json,sys; d=json.load(open("menu/guide-versions.json")); g=dict((x["id"],x) for x in d["guides"]); req=json.loads(sys.argv[1]); assert all(g[i]["checked_on"]>=sys.argv[2] and next(t["version"] for t in g[i]["tools"] if t["name"]==n)!=v for i,n,v in req)' '[["astro-content","Astro","7.5.2"],["elixir-phoenix-liveview","Elixir","1.20.4"],["typescript-react-vite-browser","create-vite","9.4.1"],["rails-hotwire-postgresql","Ruby","4.0.10"],["laravel-livewire-postgresql","Laravel","13.48.0"],["rust-service","Rust","1.100.1"],["python-fastapi","fastapi","0.168.3"],["rust-cli","Rust","1.100.1"],["expo-react-native","Expo","58.1.4"],["blood","Blood","v0.0.23"],["one","One","3.26.3"],["laravel-rust","Laravel for Rust","v0.6.0"],["laravel-go","Laravel for Go","v0.6.0"]]' 2026-12-27`
3. `npm run check && sh spec/check.sh`

## Decisions
- Refresh only the 13 listed guides and their menu/guide-versions.json entries by rechecking only the official primary sources those guides link, leaving all 7 unlisted guides, package.json, package-lock.json, spec/, and Kogen settings files unchanged and adding no dependencies. (decision: D1, round 1) (constraint: Update only the 13 listed guides and their menu/guide-versions.json entries) (constraint: Leave all unlisted guides, package.json, package-lock.json, spec/, and Kogen settings files unchanged) (constraint: Add no dependencies) (evidence: menu/guide-versions.json; scripts/check-guide-versions.py; package.json) (source: request)
- Keep every existing statement of what was executed or checked on a date true: change it only for commands this Build ran, and for any release it cannot run, keep that statement and add the new version with its source and date marked as not executed. (decision: D2, round 1) (constraint: Change executed-on statements only for commands this Build ran) (constraint: Keep prior execution statements for unrun releases and record the new version with its source and date marked as not executed) (evidence: scripts/check-guide-versions.py; src/design/blood.html; src/design/one.html; src/design/laravel-rust.html; src/design/laravel-go.html) (source: request)
- Preserve maker status warnings on pre-alpha, alpha, and beta guides and update scenario tests under tests/scenarios/ that pin a replaced version or review date for the listed guides. (decision: D3, round 1) (constraint: Preserve maker status warnings on blood, one, laravel-rust, and laravel-go) (constraint: Update scenario tests under tests/scenarios/ that pin replaced versions or review dates for the 13 listed guides) (evidence: src/design/blood.html; src/design/one.html; src/design/laravel-rust.html; src/design/laravel-go.html; tests/scenarios/15-blood-guide.test.js; tests/scenarios/18-one-guide.test.js; tests/scenarios/19-laravel-rust-guide.test.js; tests/scenarios/20-laravel-go-guide.test.js) (source: request)

## Source comparison
- Addressed all 13 listed guides, their source files, feeds, and old-to-new releases from the request Problem section in `intent.md` and `acceptance.feature`.
- Addressed the Need requirements (rechecking only primary sources linked by listed guides, preserving truthful executed-on statements, updating pinned scenario tests under `tests/scenarios/`, preserving pre-alpha/alpha/beta maker status warnings, leaving unlisted guides, `package.json`, `package-lock.json`, `spec/`, and Kogen settings unchanged, and adding no dependencies) in `## Decisions` and `acceptance.feature`.
- Addressed all 3 numbered Acceptance commands verbatim in `intent.md`: item 2 runs directly in `acceptance.feature`, item 1 (`python3 -I scripts/check-guide-versions.py --validate`) is already executed by `tests/scenarios/21-guide-versions.test.js` under configured check `scenario-checks`, and item 3 (`npm run check && sh spec/check.sh`) is executed by configured checks `scenario-checks` and `spec`.

## Tests
- Manifest and source-file version consistency across all 13 refreshed guides: tests/scenarios/21-guide-versions.test.js and acceptance scenarios (existing)
- Blood pre-alpha guide review date and maker status warning: update pinned review date in tests/scenarios/15-blood-guide.test.js (scenario)
- One alpha guide version, review date, and maker status warning: update pinned version and review date in tests/scenarios/18-one-guide.test.js (scenario)
- Laravel for Rust beta guide version, review date, and maker status warning: update pinned version and review date in tests/scenarios/19-laravel-rust-guide.test.js (scenario)
- Laravel for Go beta guide version, review date, and maker status warning: update pinned version and review date in tests/scenarios/20-laravel-go-guide.test.js (scenario)
- Generator command templates and full site build/spec integrity: tests/scenarios/10-generator-commands.test.js, npm run check, and sh spec/check.sh (existing)

## Feasibility
- none
