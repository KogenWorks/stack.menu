# Name both AGENTS.md switches in Next.js profile

Slug: next-profile-names-both-agents-file-switches
Model: not applicable — static generator profile text update with no state transitions
Acceptance:
- .kogen/intents/next-profile-names-both-agents-file-switches/acceptance.feature
- features/steps/next-profile-names-both-agents-file-switches__steps.js

Update the starting-point note and the first `integration_steps` sentence in `menu/generators/typescript-next-node.json` (`typescript-next-node`) so both sentences name both Next.js options that prevent `AGENTS.md` from being written (`agentRules: false` and `experimental.agentUpgrade: false`, with `agentRules:false and experimental.agentUpgrade:false` in `integration_steps`), and the note records what was observed on Next 16.5.3. On 20 Dec 2026, in a project created with the profile's own command (`create-next-app` 16.5.3, passing `--no-agents-md`), `next dev` with only `agentRules: false` printed `"Generated upgrade instructions in AGENTS.md. Set \`experimental.agentUpgrade: false\` in next.config to disable."` and wrote `AGENTS.md`; with both `agentRules: false` and `experimental: { agentUpgrade: false }` it wrote no `AGENTS.md`. In a fresh production build of the site, the published `typescript-next-node` generator profile contains `experimental.agentUpgrade: false` and contains `agentRules:false and experimental.agentUpgrade:false`.

Apply the exact patch `/home/lanes/work.noindex/keep/stack-menu-facts/F-next-agents-md.patch` on this lane's host (whose sha256 starts with `d1d1c59f4191cbfe`) with `git apply`, changing two lines in `menu/generators/typescript-next-node.json` and nothing else in `menu/`, with no command changes. Rebuild the site so published outputs (`dist/generators/typescript-next-node.json`, `dist/generators.json` and `dist/stacks/typescript-next-node/record.json`) stay in step, and keep `make check` passing.

## Decisions
- Apply /home/lanes/work.noindex/keep/stack-menu-facts/F-next-agents-md.patch (sha256 prefix d1d1c59f4191cbfe) with git apply to update the starting-point note and integration_steps sentence in menu/generators/typescript-next-node.json so both name agentRules and experimental.agentUpgrade and the note states what was observed on Next 16.5.3, then rebuild published site outputs (decision: D1, round 1) (constraint: Only two lines in menu/generators/typescript-next-node.json change in menu/) (constraint: No commands or other fields in menu/generators/typescript-next-node.json change) (evidence: menu/generators/typescript-next-node.json; package.json; scripts/build-menu.py; scripts/generator_content.py; tests/scenarios/8-representations.test.js; tests/scenarios/10-generator-commands.test.js) (assumption: The 20 Dec 2026 create-next-app 16.5.3 / next dev observation and the exact contents of /home/lanes/work.noindex/keep/stack-menu-facts/F-next-agents-md.patch outside this checkout are taken from the request rather than run or read during shaping) (source: request)

## Source comparison
- Addressed: in a fresh production build of the site, the `typescript-next-node` generator profile contains `experimental.agentUpgrade: false` and contains `agentRules:false and experimental.agentUpgrade:false` (covered by acceptance scenario `"The profile names the second option"`).
- Addressed: Build applies `/home/lanes/work.noindex/keep/stack-menu-facts/F-next-agents-md.patch` (sha256 prefix `d1d1c59f4191cbfe`) with `git apply`, updating two lines in `menu/generators/typescript-next-node.json` (both sentences naming both options and the starting-point note stating what was observed on Next 16.5.3) and changing nothing else in `menu/`, with no command changes (stated in prose and D1).
- Verified unaffected: earlier Intents `next-starting-point-current-versions` and `stack-menu-commands-typescript-next-node-v2` check `starting_points[0].commands`, `reviewed_on` and `evidence_status` in `menu/generators/typescript-next-node.json`, none of which change.

## Tests
- Published TypeScript Next.js Node generator profile contains `experimental.agentUpgrade: false` and `agentRules:false and experimental.agentUpgrade:false`: acceptance scenario verifying both AGENTS.md opt-out switches in the fresh production build (regression)
- Published generator files agree with `menu/generators/typescript-next-node.json`: tests/scenarios/8-representations.test.js (existing)
- TypeScript Next.js Node starting point commands remain unchanged: tests/scenarios/10-generator-commands.test.js (existing)

## Feasibility
- none
