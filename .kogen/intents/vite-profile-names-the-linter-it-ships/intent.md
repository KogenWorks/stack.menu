# Name oxlint in React Vite generator profile

Slug: vite-profile-names-the-linter-it-ships
Model: not applicable — static generator profile text update with no state transitions
Acceptance:
- .kogen/intents/vite-profile-names-the-linter-it-ships/acceptance.feature
- features/steps/vite-profile-names-the-linter-it-ships__steps.js

Update the first `preserve` sentence in `menu/generators/typescript-react-vite-browser.json` (`typescript-react-vite-browser`) so it names oxlint and its `.oxlintrc.json` file instead of ESLint. A project created on 20 Dec 2026 with the profile's own command (`create-vite` 9.4.1, template `react-ts`) has `.oxlintrc.json`, `"lint": "oxlint"` and dev dependency `oxlint`, with no ESLint file or dependency. In a fresh production build of the site, the published `typescript-react-vite-browser` generator profile contains `oxlint configuration` and does not contain `ESLint configuration`.

Apply the exact patch `/home/lanes/work.noindex/keep/stack-menu-facts/C-vite-oxlint.patch` on this lane's host (whose sha256 starts with `a4da8922333e9d9f`) with `git apply`, changing one line in `menu/generators/typescript-react-vite-browser.json` and nothing else in `menu/`, with no command changes. Rebuild the site so published outputs (`dist/generators/typescript-react-vite-browser.json`, `dist/generators.json` and `dist/stacks/typescript-react-vite-browser/record.json`) stay in step, and keep `make check` passing.

## Decisions
- Apply /home/lanes/work.noindex/keep/stack-menu-facts/C-vite-oxlint.patch (sha256 prefix a4da8922333e9d9f) with git apply to update the preserve sentence in menu/generators/typescript-react-vite-browser.json to name oxlint configuration and .oxlintrc.json instead of ESLint configuration, then rebuild published site outputs (decision: D1, round 1) (constraint: Only one line in menu/generators/typescript-react-vite-browser.json changes in menu/) (constraint: No commands or other fields in menu/generators/typescript-react-vite-browser.json change) (evidence: menu/generators/typescript-react-vite-browser.json; package.json; scripts/generator_content.py; tests/scenarios/8-representations.test.js; tests/scenarios/10-generator-commands.test.js) (assumption: The 20 Dec 2026 create-vite 9.4.1 react-ts scaffold observation and the exact contents of /home/lanes/work.noindex/keep/stack-menu-facts/C-vite-oxlint.patch outside this checkout are taken from the request rather than run or read during shaping) (source: request)
- Update the earlier Intent step file features/steps/finish-vite-generation-after-http-success__steps.js via protected-changes.json so its profile digest covers the unchanged fields while asserting preserve has two entries and preserve[0] contains oxlint configuration and does not contain ESLint configuration (decision: D2, round 1) (constraint: Keep every other assertion in finish-vite-generation-after-http-success unchanged and equally strict) (evidence: features/steps/finish-vite-generation-after-http-success__steps.js; menu/generators/typescript-react-vite-browser.json) (assumption: The exact preserve[0] wording inside the external patch file is not read during shaping, so the updated earlier step asserts preserve[0] contains oxlint configuration and omits ESLint configuration while hashing the rest of the profile including preserve[1]) (source: request)

## Source comparison
- Addressed: in a fresh production build of the site, the `typescript-react-vite-browser` generator profile does not contain `ESLint configuration` and contains `oxlint configuration` (covered by acceptance scenario `"The profile names the linter the template ships"`).
- Addressed: Build applies `/home/lanes/work.noindex/keep/stack-menu-facts/C-vite-oxlint.patch` (sha256 prefix `a4da8922333e9d9f`) with `git apply`, changing one line in `menu/generators/typescript-react-vite-browser.json` and nothing else in `menu/`, with no command changes (stated in prose and D1).
- Addressed: earlier Intent `finish-vite-generation-after-http-success` pinned a sha256 digest of `menu/generators/typescript-react-vite-browser.json` covering `preserve`; its step file is updated via `protected-changes.json` (D2) while keeping every other assertion unchanged.

## Tests
- Published TypeScript React Vite generator profile contains `oxlint configuration` and does not contain `ESLint configuration`: acceptance scenario verifying the linter configuration wording in the fresh production build (regression)
- Published generator files agree with `menu/generators/typescript-react-vite-browser.json`: tests/scenarios/8-representations.test.js (existing)
- TypeScript React Vite starting point commands remain unchanged: tests/scenarios/10-generator-commands.test.js (existing)

## Feasibility
- none
