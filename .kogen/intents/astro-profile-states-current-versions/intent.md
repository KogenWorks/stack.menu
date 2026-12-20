# Update Astro profile to current tested versions

Slug: astro-profile-states-current-versions
Model: not applicable — static generator profile version and review metadata update with no state transitions
Acceptance:
- .kogen/intents/astro-profile-states-current-versions/acceptance.feature
- features/steps/astro-profile-states-current-versions__steps.js

Update `menu/generators/astro-content.json` (`astro-content`) so the statements about the tested run reflect the 20 Dec 2026 run instead of the older `create-astro 5.3.1`, `Astro 7.4.2`, `Node 24.21.0`, `npm 11.19.0`, and `npm ci` details:

- the tested run statements record `create-astro 5.3.3`, `Astro 7.5.2`, the template's `engines` node `>=22.23.4` requirement, `Node 26.15.1`, `npm 11.21.3`, and `npm install`;
- `reviewed_on` becomes `2026-12-20`;
- `evidence_status` states what was executed on 20 Dec 2026 and contains `executed 2026-12-20`.

Apply the exact patch `/home/lanes/work.noindex/stack-menu-review/astro-content.patch` (whose sha256 starts with `43305ea99550841c`) with `git apply`, touching `menu/generators/astro-content.json` only and changing nothing else in `menu/`. No command of the starting point changes, and `menu/migrations/astro-content.json` and `docs/current-state.md` stay as they are. Rebuild the site so published outputs (`dist/generators/astro-content.json`, `dist/generators.json` and `dist/stacks/astro-content/record.json`) stay in step, and keep `make check` passing.

## Decisions
- Apply /home/lanes/work.noindex/stack-menu-review/astro-content.patch (sha256 prefix 43305ea99550841c) with git apply to update menu/generators/astro-content.json so the tested run records create-astro 5.3.3, Astro 7.5.2, engines node >=22.23.4, Node 26.15.1, npm 11.21.3, npm install, reviewed_on 2026-12-20 and evidence_status containing executed 2026-12-20, then rebuild published site outputs (decision: D1, round 1) (constraint: Only menu/generators/astro-content.json changes in menu/) (constraint: No command of the starting point changes, and menu/migrations/astro-content.json and docs/current-state.md stay unchanged) (evidence: menu/generators/astro-content.json; scripts/build-menu.py; scripts/generator_content.py; tests/scenarios/8-representations.test.js; tests/scenarios/10-generator-commands.test.js) (assumption: Mac execution with Node 26.15.1 and npm 11.21.3 and the exact contents of /home/lanes/work.noindex/stack-menu-review/astro-content.patch outside this checkout are taken from the request rather than re-run or read during shaping) (source: request)

## Source comparison
- Addressed: in a fresh production build of the site, the `astro-content` profile contains `create-astro 5.3.3` and `Astro 7.5.2`, and contains neither `create-astro 5.3.1` nor `Astro 7.4.2` (covered by acceptance scenario `"The profile names the versions of the current run"`).
- Addressed: in the same fresh production build, the `astro-content` profile has `reviewed_on` equal to `2026-12-20` and an `evidence_status` containing `executed 2026-12-20` (covered by acceptance scenario `"The profile says when it was run"`).
- Addressed: Build applies `/home/lanes/work.noindex/stack-menu-review/astro-content.patch` (sha256 prefix `43305ea99550841c`) with `git apply`, touching only `menu/generators/astro-content.json` in `menu/`, updating the tested run details (`create-astro 5.3.3`, `Astro 7.5.2`, `engines` node `>=22.23.4`, `Node 26.15.1`, `npm 11.21.3`, `npm install`), leaving all starting-point commands, `menu/migrations/astro-content.json` and `docs/current-state.md` unchanged (stated in prose and D1).

## Tests
- Published Astro content profile names the current tested CLI and Astro versions and removes the old ones: acceptance scenario verifying the versions in the fresh production build (regression)
- Published Astro content profile records the 2026-12-20 review date and execution evidence status: acceptance scenario verifying reviewed_on and evidence_status in the fresh production build (regression)
- Published generator files agree with menu/generators/astro-content.json: tests/scenarios/8-representations.test.js (existing)
- Astro content starting point commands remain unchanged: tests/scenarios/10-generator-commands.test.js (existing)

## Feasibility
- none
