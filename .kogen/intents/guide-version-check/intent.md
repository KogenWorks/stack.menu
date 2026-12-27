# Add guide version manifest and offline checker

Slug: guide-version-check
Model: not applicable — stateless manifest schema, deterministic feed parsers, and one-shot CLI checker
Acceptance:
- .kogen/intents/guide-version-check/acceptance.feature
- features/steps/guide-version-check__steps.js

Add a version manifest at `menu/guide-versions.json`, an executable Python 3 standard-library checker at `scripts/check-guide-versions.py`, and offline tests at `tests/unit/test_guide_versions.py` and `tests/scenarios/21-guide-versions.test.js` so stale stated tool versions (for example a made-up `AcmeKit` 1.2.0 after 1.3.0 ships) can be detected without a model. On base commit `1fa263a`, neither `menu/guide-versions.json` nor `scripts/check-guide-versions.py` exists.

Edit no guide, even if a newer release exists. Change nothing else in `menu/`, `src/`, `lib/`, package files, `spec/` (it covers site behaviour) or Kogen settings. Add no new dependencies. No test or acceptance command uses the network.

## Manifest

Format `menu/guide-versions.json` with `json.dumps(data,indent=2)` plus a trailing newline. Use exact key order:
- Top level: `schema_version` (`"1.0"`), `guides`
- Each guide: `id`, `source_file`, `checked_on`, `tools`
- Each tool: `name`, `version`, `parser`, `feed`

For the first 16 guides, `source_file` is `menu/generators/ID.json` and `checked_on` is `2026-12-20`. For the last four (`blood`, `one`, `laravel-rust`, `laravel-go`), `source_file` is `src/design/ID.html` and `checked_on` is `2026-12-26`. If the Build base states another date or version in a guide source file, record that verbatim value instead.

Guide entries (`ID: name version parser T`; when `T` is omitted, `T` is the lowercased tool name; `G` is `https://dl.google.com/dl/android/maven2`, `C` is `https://repo1.maven.org/maven2`, `S` is `github.com/spf13`):
- `astro-content`: `create-astro` `5.3.3` `npm`; `Astro` `7.5.2` `npm`
- `elixir-phoenix-liveview`: `Elixir` `1.20.4` `github` `elixir-lang/elixir`; `Phoenix` `1.8.19` `hex`; `LiveView` `1.2.18` `hex` `phoenix_live_view`
- `typescript-next-node`: `create-next-app` `16.5.3` `npm`
- `typescript-react-vite-browser`: `create-vite` `9.4.1` `npm`
- `rails-hotwire-postgresql`: `Ruby` `4.0.10` `github` `ruby/ruby`; `Rails` `8.1.4.1` `rubygems`
- `laravel-livewire-postgresql`: `PHP` `8.6.1` `php`; `Laravel` `13.48.0` `packagist` `laravel/framework`; `Livewire` `4.4.13` `packagist` `livewire/livewire`; `Laravel Installer` `5.33.0` `packagist` `laravel/installer`
- `python-django`: `Django` `6.1.4` `pypi`; `djangorestframework` `3.18.3` `pypi`; `uv` `0.14.0` `pypi`
- `go-service`: `Go` `1.27.5` `go`
- `rust-service`: `Rust` `1.100.1` `rust`
- `python-fastapi`: `fastapi` `0.168.3` `pypi`; `fastapi-new` `0.0.10` `pypi`; `uv` `0.14.0` `pypi`
- `go-cli`: `Go` `1.27.5` `go`; `cobra-cli` `v1.3.0` `goproxy` `S/cobra-cli`; `cobra` `v1.10.2` `goproxy` `S/cobra`
- `rust-cli`: `Rust` `1.100.1` `rust`
- `python-scripts-workers`: `uv` `0.14.0` `pypi`; `httpx` `0.29.0` `pypi`
- `swift-swiftui-ios`: `XcodeGen` `2.49.1` `github` `yonaskolb/XcodeGen`
- `kotlin-compose-android`: `AGP` `9.5.3` `maven` `G/com/android/tools/build/gradle`; `Kotlin` `2.5.0` `maven` `C/org/jetbrains/kotlin/kotlin-stdlib`; `Compose BOM` `2026.12.00` `maven` `G/androidx/compose/compose-bom`; `Gradle` `9.9.4` `gradle`
- `expo-react-native`: `create-expo-app` `5.1.10` `npm`; `Expo` `58.1.4` `npm`
- `blood`: `Blood` `v0.0.23` `github` `anomalyco/blood`
- `one`: `One` `3.26.3` `npm`
- `laravel-rust`: `Laravel for Rust` `v0.6.0` `github` `laravel/rust-framework`
- `laravel-go`: `Laravel for Go` `v0.6.0` `github` `laravel/go-framework`

Feed URLs and candidate version extraction per parser:
- `npm` `https://registry.npmjs.org/T/latest`: `version`
- `pypi` `https://pypi.org/pypi/T/json`: `info.version`
- `hex` `https://hex.pm/api/packages/T`: `latest_stable_version`
- `packagist` `https://repo.packagist.org/p2/T.json`: each `version` under `packages`
- `goproxy` `https://proxy.golang.org/T/@latest`: `Version`
- `github` `https://github.com/T/tags.atom`: last path segment of each entry `id`
- `rubygems` `https://rubygems.org/api/v1/versions/T/latest.json`: `version`
- `go` `https://go.dev/dl/?mode=json`: `version` where `stable`
- `php` `https://www.php.net/releases/?json`: `version` of the highest numeric key
- `rust` `https://static.rust-lang.org/dist/channel-rust-stable.toml`: first word of `version` in section `pkg.rust`
- `gradle` `https://services.gradle.org/versions/current`: `version`
- `maven` `T/maven-metadata.xml`: each `<version>`

## Checker

`scripts/check-guide-versions.py` is executable and uses Python 3 standard library only:
- Flags: `--manifest PATH`, `--root PATH` (defaults: the manifest at `<root>/menu/guide-versions.json` and the repository root), `--validate`, `--fixtures PATH` (JSON object mapping feed URL to response body; no network; missing URL is an error), `--json`.
- `--validate` (offline, exit 0 or 1): checks exact schema and key order; unique guide `id` values and unique tool `name` values per guide; guide `id` set equals the keys of `menu/profiles.json` plus `blood`, `one`, `laravel-rust`, and `laravel-go`; each `source_file` contains its `checked_on` and every tool `version` verbatim; known `parser`; `https://` prefix on every `feed`.
- Check mode (HTTP with timeout and `User-Agent`, or `--fixtures PATH`) does not run `--validate`. Stable means dot-separated digits after an optional leading `v` or `go`. A tool is outdated only if the highest stable candidate is numerically greater than the stated version.
- `--json` prints one JSON object with keys: `checked_at` (UTC timestamp ending in `Z`), `outdated` (list of objects with `guide_id`, `source_file`, `checked_on`, `changes` where each change has `name`, `current`, `latest`, `feed`), `errors` (list of objects with `guide_id`, `tool`, `feed`, `error`). A failed fetch or parse is recorded in `errors` and remaining tools are still checked.
- Exit status: `1` if any error occurred (outdated items still listed), else `2` if any tool is outdated, else `0`.

## Offline tests

- `tests/unit/test_guide_versions.py`: offline unittest suite with made-up fixtures covering every parser, every exit code (`0`, `1`, `2`), prerelease/older/equal comparisons, error continuation, and a failing `--validate` on a temporary manifest copy.
- `tests/scenarios/21-guide-versions.test.js`: runs `tests/unit/test_guide_versions.py` and `python3 -I scripts/check-guide-versions.py --validate`, modeled on `9-agent-gate.test.js`.

## Decisions
- Manifest guide IDs cover the 16 keys of menu/profiles.json plus blood, one, laravel-rust, and laravel-go, using menu/generators/ID.json with checked_on 2026-12-20 for the first 16 and src/design/ID.html with checked_on 2026-12-26 for the last four (decision: D1, round 1) (constraint: Do not edit any guide source file even if a newer upstream release exists) (evidence: menu/profiles.json) (source: request)
- Scenario test tests/scenarios/21-guide-versions.test.js follows tests/scenarios/9-agent-gate.test.js using node:test and execFileSync to run tests/unit/test_guide_versions.py and --validate, so npm run check executes it automatically (decision: D3, round 1) (constraint: Change nothing else in menu/, src/, lib/, package files, spec/ or Kogen settings) (evidence: tests/scenarios/9-agent-gate.test.js; package.json) (source: request)
- Checker uses Python 3 standard library only with no new dependencies, using --fixtures for offline execution and HTTP with timeout and User-Agent for live checks (decision: D4, round 1) (constraint: No test or acceptance command uses the network) (evidence: package.json) (revises: D2 because Match the request wording for Python 3 stdlib HTTP with timeout and User-Agent without prescribing urllib.request) (source: request)

## Source comparison
- Request acceptance 1 (`python3 -I scripts/check-guide-versions.py --validate` exits 0): covered by `acceptance.feature` scenario "Validate the committed guide version manifest" and `tests/scenarios/21-guide-versions.test.js`.
- Request acceptance 2 (`python3 -I -c "import json as j,pathlib,subprocess as s,sys,tempfile; d=pathlib.Path(tempfile.mkdtemp()); m,f=d/'m',d/'f'; a,b='https://registry.npmjs.org/acme/latest','https://pypi.org/pypi/bad/json'; g=lambda i,p,u:dict(id=i,source_file='x',checked_on='2026-01-15',tools=[dict(name=i,version='1.2.0',parser=p,feed=u)]); A,B=g('acme','npm',a),g('bad','pypi',b); run=lambda G,v,x={}:(m.write_text(j.dumps(dict(schema_version='1.0',guides=G))),f.write_text(j.dumps({a:j.dumps(dict(version=v)),**x})),s.run([sys.executable,'-I','scripts/check-guide-versions.py','--manifest',m,'--fixtures',f,'--json'],capture_output=True))[2]; J=lambda r:j.loads(r.stdout); assert all(r.returncode==0 and not J(r)['outdated'] for r in (run([A],v) for v in ('1.2.0','1.1.0','1.3.0-rc.1'))); r=run([A],'1.3.0'); assert r.returncode==2 and J(r)['outdated'][0]['changes'][0]['latest']=='1.3.0'; r=run([A,B],'1.3.0',{b:'bad'}); assert r.returncode==1 and len(J(r)['outdated'])==1 and len(J(r)['errors'])==1"` exits 0): covered by `acceptance.feature` scenario "Check versions offline with fixtures for up-to-date, outdated, prerelease, and error cases".
- Request acceptance 3 (`test -f tests/scenarios/21-guide-versions.test.js && npm run check && sh spec/check.sh` exits 0): `acceptance.feature` runs `tests/scenarios/21-guide-versions.test.js` directly to keep each acceptance step focused and fast, while configured project checks (`scenario-checks` and `spec`) verify `npm run check` and `sh spec/check.sh`.
- All 20 guides, 12 parsers, flags, JSON fields, exit codes, and scope boundaries from the request are preserved with no omissions or conflicts.

## Tests
- All 12 feed parsers extract candidate versions and detect newer stable releases while ignoring prereleases: tests/unit/test_guide_versions.py (unit)
- Checker exit codes (0 up-to-date, 1 any error with outdated still listed, 2 outdated) and --json schema: tests/unit/test_guide_versions.py (unit)
- Manifest validation rejects invalid temporary copies (missing version text, unknown parser, non-https feed, duplicate id): tests/unit/test_guide_versions.py (unit)
- Offline unit suite and --validate pass through the scenario runner: tests/scenarios/21-guide-versions.test.js (scenario)
- Full build, scenario suite, and site spec remain green: npm run check and sh spec/check.sh (existing)

## Feasibility
- none
