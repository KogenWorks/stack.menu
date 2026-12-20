# Add commands to Rails API-only starting point

Slug: rails-api-starting-point-has-commands
Model: not applicable — static generator profile command list and scenario test update with no state transitions
Acceptance:
- .kogen/intents/rails-api-starting-point-has-commands/acceptance.feature
- features/steps/rails-api-starting-point-has-commands__steps.js

Give the `"Rails API-only application"` starting point in `menu/generators/rails-hotwire-postgresql.json` this exact `commands` list in order (matching the first starting point with `--api` added to `rails new`):

1. `gem install rails --no-document`
2. `rails new {{app}} --api --database=postgresql`
3. `(cd {{app}} && sed -i.bak '/image_processing/s/~> 1.2/~> 2.3/' Gemfile && rm Gemfile.bak && bundle update image_processing)`
4. `(cd {{app}} && bundle install && bin/rails db:prepare)`
5. `(cd {{app}} && bin/rails test)`
6. `(cd {{app}} && bin/rails server)`

Without this list, `rails new my_api --api --database=postgresql` writes `gem "image_processing", "~> 1.2"` into the Gemfile and locks 1.14.0, causing `bin/bundler-audit` to report critical advisories (GHSA-jm85-wxjw-3vv5 and GHSA-v99p-m5vm-fqqc).

Update the `"Rails Hotwire supplies create, build, test and run commands"` test in `tests/scenarios/10-generator-commands.test.js` so it asserts this exact `commands` list for `"Rails API-only application"` and no longer asserts that `commands` is absent. Leave the first starting point (`"rails new PostgreSQL application"`), prose, `command_details`, `sources` and every other profile unchanged. Keep `npm run check` passing. No Ruby is needed on the build host: on 20 Dec 2026 on a clean machine (Ruby 4.0.10, empty `GEM_HOME`, Rails 8.1.4.1), all six commands exited 0, `image_processing` locked to 2.3.1, `bin/bundler-audit` printed `"No vulnerabilities found"`, `bin/ci` passed, and `bin/rails server` answered `GET /up` with 200.

Earlier Intent `rails-starting-point-installs-rails-audit-clean` only checks the first starting point, `reviewed_on`, and `evidence_status` in its acceptance files, so its protected files stay unchanged. Earlier Intent `stack-menu-commands-rails` checks all command-bearing starting points together in `features/steps/stack-menu-commands-rails__observer/check.cjs`, which rejects `--api` and a second starting point's pre-`cd` commands; that observer is updated via protected-changes so shape checks inspect the normal Hotwire starting point while placeholder and per-starting-point noninteractive checks remain enforced on every command-bearing starting point.

## Decisions
- Add the six-command commands array to the "Rails API-only application" starting point in menu/generators/rails-hotwire-postgresql.json (gem install rails --no-document; rails new {{app}} --api --database=postgresql; (cd {{app}} && sed -i.bak '/image_processing/s/~> 1.2/~> 2.3/' Gemfile && rm Gemfile.bak && bundle update image_processing); (cd {{app}} && bundle install && bin/rails db:prepare); (cd {{app}} && bin/rails test); (cd {{app}} && bin/rails server)) and update the "Rails Hotwire supplies create, build, test and run commands" test in tests/scenarios/10-generator-commands.test.js to assert that exact list instead of asserting commands is absent (decision: D1, round 1) (constraint: Leave the first starting point, prose, command_details, sources and every other profile unchanged) (constraint: Keep {{app}} as the only placeholder in commands) (evidence: menu/generators/rails-hotwire-postgresql.json; tests/scenarios/10-generator-commands.test.js) (assumption: Ruby and Rails are not run on this build host; the 20 Dec 2026 clean-machine run (Ruby 4.0.10, Rails 8.1.4.1, image_processing 2.3.1, bin/bundler-audit clean, bin/ci pass, GET /up 200) is taken from the request) (source: request)
- Update earlier Intent observer features/steps/stack-menu-commands-rails__observer/check.cjs (owned by stack-menu-commands-rails) via protected-changes so create, build, test and run checks inspect the "rails new PostgreSQL application" starting point (falling back to the first command-bearing starting point for single-entry fixtures) while placeholder and per-starting-point noninteractive checks still apply to every command-bearing starting point; rails-starting-point-installs-rails-audit-clean acceptance files stay unchanged because they only inspect the first starting point, reviewed_on, and evidence_status (decision: D2, round 1) (constraint: Keep every assertion of stack-menu-commands-rails on the normal Hotwire starting point and on all command-bearing starting points equally strict) (evidence: features/steps/stack-menu-commands-rails__observer/check.cjs; features/steps/stack-menu-commands-rails__steps.js; .kogen/intents/rails-starting-point-installs-rails-audit-clean/acceptance.feature; features/steps/rails-starting-point-installs-rails-audit-clean__steps.js) (source: request)

## Source comparison
- Addressed: in `menu/generators/rails-hotwire-postgresql.json`, `"Rails API-only application"` has the six exact commands in order and `"rails new PostgreSQL application"` keeps its six commands unchanged (covered by Scenario `"Rails API-only starting point supplies the six commands in order"` and D1).
- Addressed: `tests/scenarios/10-generator-commands.test.js` (`"Rails Hotwire supplies create, build, test and run commands"`) asserts the six-command list for `"Rails API-only application"` and no longer asserts that `commands` is absent (covered by Scenario `"Rails scenario test enforces the API-only commands list"` and D1).
- Addressed: prose, `command_details`, `sources` and every other profile stay unchanged, and `npm run check` passes via the configured `scenario-checks` check in `.kogen/project.yaml` (stated in prose, D1 and `## Tests`).
- Addressed: earlier Intent `rails-starting-point-installs-rails-audit-clean` needs no protected-file edits because its acceptance checks only `starting_points[0]`, `reviewed_on` and `evidence_status`, while earlier Intent `stack-menu-commands-rails` has `features/steps/stack-menu-commands-rails__observer/check.cjs` updated via protected-changes (D2).

## Tests
- Rails API-only starting point in menu/generators/rails-hotwire-postgresql.json provides the six commands in order while the first starting point stays unchanged: acceptance scenario checking both starting points' commands in menu/generators/rails-hotwire-postgresql.json (integration)
- Rails Hotwire scenario test asserts the six API-only commands instead of asserting commands is absent: update "Rails Hotwire supplies create, build, test and run commands" in tests/scenarios/10-generator-commands.test.js and verify it rejects absent or altered API-only commands in acceptance.feature (regression)
- Existing generator placeholder validation, site build and published representations remain green: configured checks in .kogen/project.yaml including npm run check (existing)

## Feasibility
- none
