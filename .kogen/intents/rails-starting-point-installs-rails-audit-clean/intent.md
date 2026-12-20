# Update Rails starting point for clean install

Slug: rails-starting-point-installs-rails-audit-clean
Model: not applicable — static generator profile command and review metadata update with no state transitions
Acceptance:
- .kogen/intents/rails-starting-point-installs-rails-audit-clean/acceptance.feature
- features/steps/rails-starting-point-installs-rails-audit-clean__steps.js

Update `menu/generators/rails-hotwire-postgresql.json` (`rails-hotwire-postgresql`) so the first starting point (`"rails new PostgreSQL application"`) installs Rails on a clean machine and raises the vulnerable `image_processing` gem before running further commands:

- begin the starting point's `commands` list with `gem install rails --no-document`;
- right after `rails new {{app}} --database=postgresql`, run `(cd {{app}} && sed -i.bak '/image_processing/s/~> 1.2/~> 2.3/' Gemfile && rm Gemfile.bak && bundle update image_processing)`;
- set `reviewed_on` to `2026-12-20` and update `evidence_status` to state what was executed on 20 Dec 2026 (containing `Executed 2026-12-20`).

Keep the `"Rails API-only application"` starting point unchanged. Update the exact command list for `rails-hotwire-postgresql` in `tests/scenarios/10-generator-commands.test.js` to include the same two commands.

Apply the exact patch `/home/lanes/work.noindex/stack-menu-review/rails-hotwire-postgresql.patch` on this lane's host (whose sha256 starts with `42071b2e02042e31`) with `git apply`, touching only `menu/generators/rails-hotwire-postgresql.json` and `tests/scenarios/10-generator-commands.test.js` and changing nothing else in `menu/`.

Rebuild the site so published outputs (`dist/generators/rails-hotwire-postgresql.json`, `dist/generators.json`, and `dist/stacks/rails-hotwire-postgresql/record.json`) stay in step, and keep `make check` passing.

## Decisions
- Apply /home/lanes/work.noindex/stack-menu-review/rails-hotwire-postgresql.patch (sha256 prefix 42071b2e02042e31) with git apply to update menu/generators/rails-hotwire-postgresql.json and tests/scenarios/10-generator-commands.test.js so the first starting point begins with "gem install rails --no-document", runs "(cd {{app}} && sed -i.bak '/image_processing/s/~> 1.2/~> 2.3/' Gemfile && rm Gemfile.bak && bundle update image_processing)" right after "rails new {{app}} --database=postgresql", sets reviewed_on to 2026-12-20, and updates evidence_status to state what was executed on 20 Dec 2026 including "Executed 2026-12-20", then rebuild published site outputs (decision: D1, round 1) (constraint: Only menu/generators/rails-hotwire-postgresql.json changes in menu/) (constraint: The Rails API-only application starting point stays unchanged) (evidence: menu/generators/rails-hotwire-postgresql.json; tests/scenarios/10-generator-commands.test.js; scripts/generator_content.py; tests/scenarios/8-representations.test.js) (assumption: Mac execution on 20 Dec 2026 with Ruby 4.0.10 and Rails 8.1.4.1 (Lab run stack-review-rails-hotwire-postgresql-20261220) and the exact contents of /home/lanes/work.noindex/stack-menu-review/rails-hotwire-postgresql.patch outside this checkout are taken from the request rather than re-run or read during shaping) (source: request)
- Update earlier Intent observer features/steps/stack-menu-commands-rails__observer/check.cjs via protected-changes.json so its noninteractive check verifies cd {{app}} on commands after the rails new command rather than on commands.slice(1) (decision: D2, round 1) (constraint: Keep every other assertion in stack-menu-commands-rails unchanged and equally strict) (evidence: features/steps/stack-menu-commands-rails__observer/check.cjs; features/steps/stack-menu-commands-rails__steps.js; menu/generators/rails-hotwire-postgresql.json) (source: request)

## Source comparison
- Addressed: in a fresh production build of the site, the first command of the first starting point of `rails-hotwire-postgresql` is `gem install rails --no-document` (covered by acceptance scenario `"The starting point installs Rails first"`).
- Addressed: in the same fresh production build, that starting point has a command containing `bundle update image_processing` placed after the `rails new` command (covered by acceptance scenario `"The starting point raises the vulnerable gem"`).
- Addressed: in the same fresh production build, the `rails-hotwire-postgresql` profile has `reviewed_on` equal to `2026-12-20` and an `evidence_status` containing `Executed 2026-12-20` (covered by acceptance scenario `"The profile says when it was run"`).
- Addressed: Build applies `/home/lanes/work.noindex/stack-menu-review/rails-hotwire-postgresql.patch` (sha256 prefix `42071b2e02042e31`) with `git apply`, updating `menu/generators/rails-hotwire-postgresql.json` and `tests/scenarios/10-generator-commands.test.js`, changing nothing else in `menu/` and keeping the API-only starting point unchanged (stated in prose and D1).
- Addressed: earlier Intent `stack-menu-commands-rails` checked `cd {{app}}` on `commands.slice(1)` in `features/steps/stack-menu-commands-rails__observer/check.cjs`, which rejects `rails new` once `gem install rails --no-document` precedes it; that observer is updated via `protected-changes.json` (D2) while keeping every other assertion unchanged.

## Tests
- Published Rails Hotwire first starting point installs Rails first and raises image_processing after rails new: acceptance scenarios verifying the published first starting point commands in a fresh production build (regression)
- Published Rails Hotwire profile records the 2026-12-20 review date and execution evidence: acceptance scenario verifying reviewed_on and evidence_status in a fresh production build (regression)
- Generator command pin for Rails Hotwire matches the updated command list and keeps API-only without commands: update `Rails Hotwire supplies create, build, test and run commands` in `tests/scenarios/10-generator-commands.test.js` (existing)
- Published generator files agree with menu/generators/rails-hotwire-postgresql.json: tests/scenarios/8-representations.test.js (existing)

## Feasibility
- none
