# Format Go CLI starting point output

Slug: go-cli-starting-point-formats-its-output
Model: not applicable — static generator profile update with no state transitions
Acceptance:
- .kogen/intents/go-cli-starting-point-formats-its-output/acceptance.feature
- features/steps/go-cli-starting-point-formats-its-output__steps.js

Update `menu/generators/go-cli.json` (`go-cli`) so that a project created from its starting point `"Go module plus Cobra generator"` passes `gofmt -l .` and the profile records its execution review metadata:

- the first command of starting point `"Go module plus Cobra generator"` runs `gofmt -w .` after `cobra-cli@v1.3.0 init` and before `go mod tidy`;
- `reviewed_on` is `2026-12-20`;
- `evidence_status` states what was executed on 20 Dec 2026 and starts with `executed 2026-12-20`.

Apply the exact patch `/home/lanes/work.noindex/stack-menu-review/go-cli.patch` (whose sha256 starts with `60be75af68576d22`) with `git apply`, touching `menu/generators/go-cli.json` only and changing nothing else in `menu/`. Nothing else in the profile changes: the other three commands, `command_details`, follow-up generators and sources stay as they are. Rebuild the site so published outputs (`dist/generators/go-cli.json`, `dist/generators.json` and `dist/stacks/go-cli/record.json`) stay in step, and keep `make check` passing.

## Decisions
- Apply /home/lanes/work.noindex/stack-menu-review/go-cli.patch (sha256 prefix 60be75af68576d22) with git apply to update menu/generators/go-cli.json so starting_points[0].commands[0] runs gofmt -w . after cobra-cli@v1.3.0 init and before go mod tidy, reviewed_on is 2026-12-20, and evidence_status starts with executed 2026-12-20, then rebuild published site outputs (decision: D1, round 1) (constraint: Only menu/generators/go-cli.json changes in menu/) (constraint: The other three commands, command_details, follow-up generators and sources in menu/generators/go-cli.json stay unchanged) (evidence: menu/generators/go-cli.json; scripts/build-menu.py; scripts/generator_content.py; tests/scenarios/8-representations.test.js; tests/scenarios/10-generator-commands.test.js) (assumption: Mac Go 1.27.5 execution and the exact contents of /home/lanes/work.noindex/stack-menu-review/go-cli.patch outside this checkout are taken from the request rather than re-run or read during shaping) (source: request)

## Source comparison
- Addressed: first command of `go-cli` starting point `"Go module plus Cobra generator"` contains `init && gofmt -w . && go mod tidy` in a fresh production build (covered by acceptance scenario `"The created project is formatted"`).
- Addressed: `go-cli` profile has `reviewed_on` equal to `2026-12-20` and `evidence_status` starting with `executed 2026-12-20` in the same fresh production build (covered by acceptance scenario `"The profile says it was run"`).
- Addressed: Build applies `/home/lanes/work.noindex/stack-menu-review/go-cli.patch` (sha256 prefix `60be75af68576d22`) with `git apply`, touching only `menu/generators/go-cli.json` in `menu/` and leaving the other three commands, `command_details`, follow-up generators and sources unchanged (stated in prose and D1; existing `tests/scenarios/8-representations.test.js`, `tests/scenarios/10-generator-commands.test.js`, `stack-menu-commands-go-cli-v2` and `go-service-declare-generator-readiness` remain green).

## Tests
- Published Go CLI starting point create command formats generated files before tidying dependencies: acceptance scenario verifying the first command in the fresh production build (regression)
- Published Go CLI profile records the 2026-12-20 review date and execution evidence status: acceptance scenario verifying reviewed_on and evidence_status in the fresh production build (regression)
- Published generator files agree with menu/generators/go-cli.json: tests/scenarios/8-representations.test.js (existing)
- Starting point commands keep valid string array shape and only the app placeholder: tests/scenarios/10-generator-commands.test.js (existing)

## Feasibility
- none
