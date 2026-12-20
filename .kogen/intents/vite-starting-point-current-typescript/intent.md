# Update Vite starting point to current TypeScript

Slug: vite-starting-point-current-typescript
Model: not applicable — static generator profile and scenario command pin update with no state transitions
Acceptance:
- .kogen/intents/vite-starting-point-current-typescript/acceptance.feature
- features/steps/vite-starting-point-current-typescript__steps.js

Update `menu/generators/typescript-react-vite-browser.json` (`typescript-react-vite-browser`) so an app scaffolded from starting point `"create-vite React TypeScript template"` installs the current TypeScript before its first build, and update the profile's review metadata and command pin:

- the second command of starting point `"create-vite React TypeScript template"` becomes `(cd {{app}} && npm install && npm install --save-dev typescript@latest && npm run build)`;
- `reviewed_on` becomes `2026-12-20`;
- `evidence_status` states what was executed on 20 Dec 2026 and contains `executed 2026-12-20`;
- the command list for this profile in `tests/scenarios/10-generator-commands.test.js` gets the same second command.

Apply the exact patch `/home/lanes/work.noindex/stack-menu-review/typescript-react-vite-browser.patch` (whose sha256 starts with `48cbf0eb02dac038`) with `git apply`, touching `menu/generators/typescript-react-vite-browser.json` and `tests/scenarios/10-generator-commands.test.js` only and changing nothing else in `menu/` or `tests/`. Nothing else in the profile changes: the scaffold, lint and smoke commands, `preserve`, the verification text and the sources stay as they are. Rebuild the site so published outputs (`dist/generators/typescript-react-vite-browser.json`, `dist/generators.json` and `dist/stacks/typescript-react-vite-browser/record.json`) stay in step, and keep `make check` passing.

## Decisions
- Apply /home/lanes/work.noindex/stack-menu-review/typescript-react-vite-browser.patch (sha256 prefix 48cbf0eb02dac038) with git apply to update menu/generators/typescript-react-vite-browser.json and tests/scenarios/10-generator-commands.test.js so starting_points[0].commands[1] is (cd {{app}} && npm install && npm install --save-dev typescript@latest && npm run build), reviewed_on is 2026-12-20, and evidence_status contains executed 2026-12-20, then rebuild published site outputs (decision: D1, round 1) (constraint: Only menu/generators/typescript-react-vite-browser.json and tests/scenarios/10-generator-commands.test.js change in menu/ and tests/) (constraint: The scaffold, lint and smoke commands, preserve, verification text and sources in menu/generators/typescript-react-vite-browser.json stay unchanged) (evidence: menu/generators/typescript-react-vite-browser.json; tests/scenarios/10-generator-commands.test.js; scripts/build-menu.py; scripts/generator_content.py; tests/scenarios/8-representations.test.js) (assumption: Mac execution with Node 26.15.1 and Node 24.21.0 and the exact contents of /home/lanes/work.noindex/stack-menu-review/typescript-react-vite-browser.patch outside this checkout are taken from the request rather than re-run or read during shaping) (source: request)
- Update the earlier Intent step file features/steps/finish-vite-generation-after-http-success__steps.js via protected-changes.json so its first-three-commands pin expects the updated second command and its profile digest covers the unchanged fields while asserting reviewed_on is 2026-12-20 and evidence_status contains executed 2026-12-20 (decision: D2, round 1) (constraint: Keep every other assertion in finish-vite-generation-after-http-success unchanged and equally strict) (evidence: features/steps/finish-vite-generation-after-http-success__steps.js; menu/generators/typescript-react-vite-browser.json) (assumption: The exact evidence_status text inside the external patch file is not read during shaping, so the updated earlier step asserts that evidence_status contains executed 2026-12-20 and hashes the rest of the profile excluding reviewed_on, evidence_status and the fourth command) (source: request)

## Source comparison
- Addressed: second command of `typescript-react-vite-browser` starting point `"create-vite React TypeScript template"` is `(cd {{app}} && npm install && npm install --save-dev typescript@latest && npm run build)` in a fresh production build (covered by acceptance scenario `"The app takes the current TypeScript before its first build"`).
- Addressed: `typescript-react-vite-browser` profile has `reviewed_on` equal to `2026-12-20` and `evidence_status` containing `executed 2026-12-20` in the same fresh production build (covered by acceptance scenario `"The profile says it was run"`).
- Addressed: Build applies `/home/lanes/work.noindex/stack-menu-review/typescript-react-vite-browser.patch` (sha256 prefix `48cbf0eb02dac038`) with `git apply`, touching only `menu/generators/typescript-react-vite-browser.json` and `tests/scenarios/10-generator-commands.test.js` in `menu/` and `tests/`, leaving the scaffold, lint and smoke commands, `preserve`, verification text and sources unchanged (stated in prose and D1).
- Addressed: earlier Intent `finish-vite-generation-after-http-success` pinned the old second command and a digest covering `reviewed_on` and `evidence_status`; its step file is updated via `protected-changes.json` (D2) while keeping all other assertions unchanged.

## Tests
- Published TypeScript React Vite starting point build command installs current TypeScript before building: acceptance scenario verifying the second command in the fresh production build (regression)
- Published TypeScript React Vite profile records the 2026-12-20 review date and execution evidence status: acceptance scenario verifying reviewed_on and evidence_status in the fresh production build (regression)
- Generator command pin for TypeScript React Vite matches the updated second command: update `TypeScript React Vite supplies create, build, test and run commands` in `tests/scenarios/10-generator-commands.test.js` (existing)
- Published generator files agree with menu/generators/typescript-react-vite-browser.json: tests/scenarios/8-representations.test.js (existing)

## Feasibility
- none
