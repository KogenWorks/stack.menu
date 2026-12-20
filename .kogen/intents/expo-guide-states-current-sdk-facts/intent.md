# Update Expo guide to current SDK 58 facts

Slug: expo-guide-states-current-sdk-facts
Model: not applicable — static Expo profile and guide metadata update with no state transitions
Acceptance:
- .kogen/intents/expo-guide-states-current-sdk-facts/acceptance.feature
- features/steps/expo-guide-states-current-sdk-facts__steps.js

Update `menu/generators/expo-react-native.json`, `menu/curated/expo-react-native.json` and `menu/migrations/expo-react-native.json` so the Expo profile, guide and migration notes reflect the 20 Dec 2026 run instead of the older October run (`Expo 58.0.17`, `React Native 0.88.0`, `create-expo-app 5.1.5`, claiming unqualified `create-expo-app@latest` creates SDK 57, and reporting failing lint and TypeScript checks):

- unqualified `create-expo-app@latest` now creates SDK 58 (SDK 58 remains the stable SDK while SDK 59 is in beta);
- the observed versions record `Expo ~58.1.4`, `React Native 0.88.2` and `create-expo-app 5.1.10`;
- the generated `npm run lint` and `npx tsc --noEmit` results record that both passed on 20 December 2026, including the `developer_workflow` entry in `menu/migrations/expo-react-native.json`;
- review dates and evidence text reflect the 20 December 2026 execution (`reviewed_on` equal to `2026-12-20` and `evidence_status` starting with `Executed 20 December 2026` on the generator profile).

Apply the exact patch `/home/lanes/work.noindex/stack-menu-review/expo-react-native-2.patch` on this lane's host (whose sha256 starts with `acdad7bed0b677bb`) with `git apply`. It touches only those three files, and nothing else in `menu/` changes. No command of the starting point changes (the `default@sdk-58` template and starting-point commands stay as they are).

After applying the patch, run `npm run build` so published outputs (`dist/generators/expo-react-native.json`, `dist/generators.json`, `dist/stacks/expo-react-native/record.json`) stay in step and tracked `lib/selection-index.json` is rewritten with the updated guide review date; commit `lib/selection-index.json` as `npm run build` writes it, and keep `make check` passing.

## Decisions
- Apply /home/lanes/work.noindex/stack-menu-review/expo-react-native-2.patch (sha256 prefix acdad7bed0b677bb) with git apply to update menu/generators/expo-react-native.json, menu/curated/expo-react-native.json and menu/migrations/expo-react-native.json to the 20 December 2026 Expo SDK 58 run facts, then run npm run build and commit the rewritten lib/selection-index.json (decision: D1, round 1) (constraint: Only menu/generators/expo-react-native.json, menu/curated/expo-react-native.json and menu/migrations/expo-react-native.json change in menu/) (constraint: No command of the starting point changes) (constraint: Commit lib/selection-index.json as rewritten by npm run build) (evidence: menu/generators/expo-react-native.json; menu/curated/expo-react-native.json; menu/migrations/expo-react-native.json; package.json; scripts/generator_content.py; tests/scenarios/8-representations.test.js; tests/scenarios/10-generator-commands.test.js) (assumption: The 20 December 2026 Expo run observations and the exact bytes of /home/lanes/work.noindex/stack-menu-review/expo-react-native-2.patch outside this checkout are taken from the request rather than re-run or read during shaping) (source: request)

## Source comparison
- Addressed: in a fresh production build of the site, the `expo-react-native` generator profile does not contain `creates SDK 57` and contains `also creates SDK 58` (covered by acceptance scenario `"The profile no longer claims the unqualified command creates the previous SDK"`).
- Addressed: in the same fresh production build, the `expo-react-native` generator profile has `reviewed_on` equal to `2026-12-20` and an `evidence_status` starting with `Executed 20 December 2026` (covered by acceptance scenario `"The profile says it was run"`).
- Addressed: `menu/migrations/expo-react-native.json` does not contain `failed at Expo CLI` and contains `both passed on that starter` (covered by acceptance scenario `"The migration notes no longer say the generated checks fail"`).
- Addressed: Build applies `/home/lanes/work.noindex/stack-menu-review/expo-react-native-2.patch` (sha256 prefix `acdad7bed0b677bb`) with `git apply`, touching only `menu/generators/expo-react-native.json`, `menu/curated/expo-react-native.json` and `menu/migrations/expo-react-native.json` in `menu/`, keeping starting-point commands and `default@sdk-58` unchanged, running `npm run build` and committing the rewritten `lib/selection-index.json` (stated in prose and D1).

## Tests
- Published Expo generator profile drops the obsolete previous-SDK claim and states the current unqualified SDK behavior: acceptance scenario verifying the published generator profile in a fresh production build (regression)
- Published Expo generator profile records the current review date and execution evidence status: acceptance scenario verifying reviewed_on and evidence_status in a fresh production build (regression)
- Expo migration notes drop the obsolete failing-check statement and record that the generated checks passed: acceptance scenario verifying menu/migrations/expo-react-native.json (regression)
- Published generator files agree with menu/generators/expo-react-native.json: tests/scenarios/8-representations.test.js (existing)
- Expo starting point commands remain unchanged: tests/scenarios/10-generator-commands.test.js (existing)

## Feasibility
- none
