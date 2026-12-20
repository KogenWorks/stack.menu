# Install Laravel installer in starting point

Slug: laravel-starting-point-installs-its-installer
Model: not applicable — static generator profile command and review metadata update with no state transitions
Acceptance:
- .kogen/intents/laravel-starting-point-installs-its-installer/acceptance.feature
- features/steps/laravel-starting-point-installs-its-installer__steps.js

Update `menu/generators/laravel-livewire-postgresql.json` (`laravel-livewire-postgresql`) so the first starting point (`"Laravel installer with Livewire starter kit"`) installs the Laravel installer on a clean machine before running `laravel new`:

- begin the starting point's `commands` list with `composer global require laravel/installer`, followed by `laravel new {{app}} --livewire --database=pgsql --pest --no-boost --no-interaction`;
- set `reviewed_on` to `2026-12-20` and update `evidence_status` to state what was executed on 20 Dec 2026 (containing `Executed 2026-12-20`).

Apply the exact patch `/home/lanes/work.noindex/stack-menu-review/laravel-livewire-postgresql.patch` on this lane's host (whose sha256 starts with `58e01303489253cd`) with `git apply`, touching only `menu/generators/laravel-livewire-postgresql.json` and changing nothing else in `menu/`.

Rebuild the site so published outputs (`dist/generators/laravel-livewire-postgresql.json`, `dist/generators.json`, and `dist/stacks/laravel-livewire-postgresql/record.json`) stay in step, and keep `make check` passing.

## Decisions
- Apply /home/lanes/work.noindex/stack-menu-review/laravel-livewire-postgresql.patch (sha256 prefix 58e01303489253cd) with git apply to update menu/generators/laravel-livewire-postgresql.json so the first starting point begins with "composer global require laravel/installer" before the "laravel new" command, sets reviewed_on to 2026-12-20, and updates evidence_status to state what was executed on 20 Dec 2026 including "Executed 2026-12-20", then rebuild published site outputs (decision: D1, round 1) (constraint: Only menu/generators/laravel-livewire-postgresql.json changes in menu/) (evidence: menu/generators/laravel-livewire-postgresql.json; scripts/generator_content.py; tests/scenarios/8-representations.test.js; tests/scenarios/10-generator-commands.test.js; features/steps/stack-menu-commands-laravel__observer/check.cjs) (assumption: Mac execution on 20 Dec 2026 with PHP 8.6.1, Composer 2.11.4, Laravel Installer 5.33.0, Laravel 13.48.0, and Livewire 4.4.13 (Lab run stack-review-laravel-livewire-postgresql-20261220) and the exact contents of /home/lanes/work.noindex/stack-menu-review/laravel-livewire-postgresql.patch outside this checkout are taken from the request rather than re-run or read during shaping) (source: request)

## Source comparison
- Addressed: in a fresh production build of the site, the first command of the first starting point of `laravel-livewire-postgresql` is `composer global require laravel/installer`, and the `laravel new` command follows it (covered by acceptance scenario `"The starting point installs the installer first"`).
- Addressed: in the same fresh production build, the `laravel-livewire-postgresql` profile has `reviewed_on` equal to `2026-12-20` and an `evidence_status` containing `Executed 2026-12-20` (covered by acceptance scenario `"The profile says when it was run"`).
- Addressed: Build applies `/home/lanes/work.noindex/stack-menu-review/laravel-livewire-postgresql.patch` (sha256 prefix `58e01303489253cd`) with `git apply`, touching only `menu/generators/laravel-livewire-postgresql.json` and changing nothing else in `menu/` (stated in prose and D1).
- Addressed: earlier Intent `stack-menu-commands-laravel` validates `menu/generators/laravel-livewire-postgresql.json` commands using regex checks over joined lines in `features/steps/stack-menu-commands-laravel__observer/check.cjs`, which continues to accept the updated commands without modification.

## Tests
- Published Laravel Livewire PostgreSQL first starting point installs the Laravel installer before running laravel new: acceptance scenario verifying the published first starting point commands in a fresh production build (regression)
- Published Laravel Livewire PostgreSQL profile records the 2026-12-20 review date and execution evidence: acceptance scenario verifying reviewed_on and evidence_status in a fresh production build (regression)
- Generator starting-point commands remain valid strings using only the app placeholder: tests/scenarios/10-generator-commands.test.js (existing)
- Published generator files agree with menu/generators/laravel-livewire-postgresql.json: tests/scenarios/8-representations.test.js (existing)

## Feasibility
- none
