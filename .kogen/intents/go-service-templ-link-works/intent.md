# Fix dead templ CLI link in Go service profile

Slug: go-service-templ-link-works
Model: not applicable — static generator profile source URL update with no state transitions
Acceptance:
- .kogen/intents/go-service-templ-link-works/acceptance.feature
- features/steps/go-service-templ-link-works__steps.js

Update the "templ CLI" source URL in `menu/generators/go-service.json` (`go-service`) from the dead 404 link `https://templ.guide/commands-and-tools/cli` to the live page `https://templ.guide/developer-tools/cli/` (200 on 20 Dec 2026; it documents `templ generate`). The profile's other links return 200 and remain unchanged.

Apply the exact patch `/home/lanes/work.noindex/keep/stack-menu-facts/B-go-service-templ-url.patch` on this lane's host (whose sha256 starts with `64bf40f5f1da99da`) with `git apply`, changing one line in `menu/generators/go-service.json` and nothing else in `menu/`. Rebuild the site so published outputs (`dist/generators/go-service.json`, `dist/generators.json` and `dist/stacks/go-service/record.json`) stay in step, and keep `make check` passing.

## Decisions
- Apply /home/lanes/work.noindex/keep/stack-menu-facts/B-go-service-templ-url.patch (sha256 prefix 64bf40f5f1da99da) with git apply to update the "templ CLI" source URL in menu/generators/go-service.json from https://templ.guide/commands-and-tools/cli to https://templ.guide/developer-tools/cli/, then rebuild published site outputs (decision: D1, round 1) (constraint: Only one line in menu/generators/go-service.json changes in menu/) (constraint: The profile's other links and fields remain unchanged) (evidence: menu/generators/go-service.json; scripts/build-menu.py; scripts/generator_content.py; tests/scenarios/8-representations.test.js; tests/scenarios/10-generator-commands.test.js) (assumption: The live HTTP 200 status of https://templ.guide/developer-tools/cli/ on 20 Dec 2026 and the exact contents of /home/lanes/work.noindex/keep/stack-menu-facts/B-go-service-templ-url.patch outside this checkout are taken from the request rather than fetched or read during shaping) (source: request)
- Update the earlier Intent step file features/steps/go-service-declare-generator-readiness__steps.js via protected-changes.json so its profileWithoutDeclaration digest matches menu/generators/go-service.json with the updated templ CLI source URL (decision: D2, round 1) (constraint: Keep every other assertion in go-service-declare-generator-readiness unchanged and equally strict) (evidence: features/steps/go-service-declare-generator-readiness__steps.js; menu/generators/go-service.json) (assumption: The updated sha256 digest 4eeca8c4f872c286f92f9a0f2892c6e22c04b6616fdb87cdd8f69f9cd58ffd95 assumes the external patch changes only the templ CLI source URL line in menu/generators/go-service.json) (source: request)

## Source comparison
- Addressed: in a fresh production build of the site, the `go-service` generator profile does not contain `https://templ.guide/commands-and-tools/cli` and contains `https://templ.guide/developer-tools/cli/` (covered by acceptance scenario `"The profile links to the live page"`).
- Addressed: Build applies `/home/lanes/work.noindex/keep/stack-menu-facts/B-go-service-templ-url.patch` (sha256 prefix `64bf40f5f1da99da`) with `git apply`, changing one line in `menu/generators/go-service.json` and nothing else in `menu/` (stated in prose and D1).
- Addressed: earlier Intent `go-service-declare-generator-readiness` pinned a sha256 digest of `menu/generators/go-service.json` covering `sources`; its step file is updated via `protected-changes.json` (D2) while keeping every other assertion unchanged.

## Tests
- Published Go service generator profile contains `https://templ.guide/developer-tools/cli/` and does not contain `https://templ.guide/commands-and-tools/cli`: acceptance scenario verifying the templ CLI source URL in the fresh production build (regression)
- Published generator files agree with `menu/generators/go-service.json`: tests/scenarios/8-representations.test.js (existing)
- Go service starting point commands remain unchanged: tests/scenarios/10-generator-commands.test.js (existing)

## Feasibility
- none
