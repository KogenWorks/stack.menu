# Update Next.js starting point to current versions

Slug: next-starting-point-current-versions
Model: not applicable — static generator profile and scenario command pin update with no state transitions
Acceptance:
- .kogen/intents/next-starting-point-current-versions/acceptance.feature
- features/steps/next-starting-point-current-versions__steps.js

Update `menu/generators/typescript-next-node.json` (`typescript-next-node`) so an app scaffolded from starting point `"create-next-app"` (which generates `typescript ^5`, `@types/node ^20` and Tailwind CSS 4.3.3) upgrades TypeScript, `@types/node`, Tailwind CSS and `@tailwindcss/turbopack` directly after scaffolding and before its first build, and update the profile's review metadata and command pin:

- starting point `"create-next-app"` gains one command directly after the scaffold command and before `(cd {{app}} && npm run build)`: `(cd {{app}} && npm install --save-dev typescript@6.0 @types/node@latest tailwindcss@latest @tailwindcss/turbopack@latest)` (TypeScript is pinned to `6.0` rather than latest because `eslint-config-next` 16.5.3 accepts TypeScript below 6.1.0 only);
- `reviewed_on` becomes `2026-12-20`;
- `evidence_status` states what was executed on 20 Dec 2026 and contains `executed 2026-12-20`;
- the command list for this profile in `tests/scenarios/10-generator-commands.test.js` gains the same command.

Apply the exact patch `/home/lanes/work.noindex/stack-menu-review/typescript-next-node.patch` (whose sha256 starts with `14ab63926c3230db`) with `git apply`, touching `menu/generators/typescript-next-node.json` and `tests/scenarios/10-generator-commands.test.js` only and changing nothing else in `menu/` or `tests/`. Nothing else in the profile changes: the scaffold, build, lint and dev commands, the follow-up generators, the notes and the sources stay as they are. Rebuild the site so published outputs (`dist/generators/typescript-next-node.json`, `dist/generators.json` and `dist/stacks/typescript-next-node/record.json`) stay in step, and keep `make check` passing.

## Decisions
- Apply /home/lanes/work.noindex/stack-menu-review/typescript-next-node.patch (sha256 prefix 14ab63926c3230db) with git apply to update menu/generators/typescript-next-node.json and tests/scenarios/10-generator-commands.test.js so starting_points[0].commands inserts (cd {{app}} && npm install --save-dev typescript@6.0 @types/node@latest tailwindcss@latest @tailwindcss/turbopack@latest) directly after the scaffold command and before the build command, reviewed_on is 2026-12-20, and evidence_status contains executed 2026-12-20, then rebuild published site outputs (decision: D1, round 1) (constraint: Only menu/generators/typescript-next-node.json and tests/scenarios/10-generator-commands.test.js change in menu/ and tests/) (constraint: The scaffold, build, lint and dev commands, follow-up generators, notes and sources in menu/generators/typescript-next-node.json stay unchanged) (evidence: menu/generators/typescript-next-node.json; tests/scenarios/10-generator-commands.test.js; scripts/build-menu.py; scripts/generator_content.py; tests/scenarios/8-representations.test.js) (assumption: Mac execution with Node 26.15.1 and Node 24.21.0 and the exact contents of /home/lanes/work.noindex/stack-menu-review/typescript-next-node.patch outside this checkout are taken from the request rather than re-run or read during shaping) (source: request)

## Source comparison
- Addressed: second command of `typescript-next-node` starting point `"create-next-app"` is `(cd {{app}} && npm install --save-dev typescript@6.0 @types/node@latest tailwindcss@latest @tailwindcss/turbopack@latest)` followed by `(cd {{app}} && npm run build)` in a fresh production build (covered by acceptance scenario `"The app is upgraded right after it is scaffolded"`).
- Addressed: `typescript-next-node` profile has `reviewed_on` equal to `2026-12-20` and `evidence_status` containing `executed 2026-12-20` in the same fresh production build (covered by acceptance scenario `"The profile says it was run"`).
- Addressed: Build applies `/home/lanes/work.noindex/stack-menu-review/typescript-next-node.patch` (sha256 prefix `14ab63926c3230db`) with `git apply`, touching only `menu/generators/typescript-next-node.json` and `tests/scenarios/10-generator-commands.test.js` in `menu/` and `tests/`, leaving the scaffold, build, lint and dev commands, follow-up generators, notes and sources unchanged (stated in prose and D1).
- Verified unaffected: earlier Intent `stack-menu-commands-typescript-next-node-v2` validates create, build, lint, dev, `{{app}}`-only placeholder and non-interactive `cd {{app}}` commands, all of which continue to hold with the inserted upgrade command.

## Tests
- Published TypeScript Next.js Node starting point upgrades dependencies directly after scaffolding and before building: acceptance scenario verifying the second command and following build command in the fresh production build (regression)
- Published TypeScript Next.js Node profile records the 2026-12-20 review date and execution evidence status: acceptance scenario verifying reviewed_on and evidence_status in the fresh production build (regression)
- Generator command pin for TypeScript Next.js Node includes the upgrade command: update `TypeScript Next.js Node supplies create, build, test and run commands` in `tests/scenarios/10-generator-commands.test.js` (existing)
- Published generator files agree with menu/generators/typescript-next-node.json: tests/scenarios/8-representations.test.js (existing)

## Feasibility
- none
