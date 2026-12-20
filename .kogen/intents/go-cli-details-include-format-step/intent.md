# Add gofmt step to Go CLI command details

Slug: go-cli-details-include-format-step
Model: not applicable — static generator profile update with no state transitions
Acceptance:
- .kogen/intents/go-cli-details-include-format-step/acceptance.feature
- features/steps/go-cli-details-include-format-step__steps.js

Update `command_details` of the first starting point (`"Go module plus Cobra generator"`) in `menu/generators/go-cli.json` (`go-cli`) to add one more entry directly after the `cobra-cli init` entry, in the same form as its neighbours:

```json
{
  "run": "gofmt -w .",
  "cwd": "/path/to/workspace/project",
  "purpose": "Format the generated Go source."
}
```

Nothing else in `menu/` changes: no command, no other entry, and no other file. Rebuild the site (`npm run build`) so published outputs (`dist/generators/go-cli.json`, `dist/generators.json`, and `dist/stacks/go-cli/record.json`) stay in step, and keep `make check` passing.

## Decisions
- Add the gofmt -w . entry directly after the cobra-cli init entry in starting_points[0].command_details of menu/generators/go-cli.json with cwd "/path/to/workspace/project" and purpose "Format the generated Go source.", then rebuild published site outputs (decision: D1, round 1) (constraint: Nothing else in menu/ changes: no command, no other entry, no other file) (constraint: The new entry is placed directly after the cobra-cli init entry in starting_points[0].command_details) (evidence: menu/generators/go-cli.json; package.json; scripts/generator_content.py; tests/scenarios/8-representations.test.js; tests/scenarios/10-generator-commands.test.js) (source: request)

## Source comparison
- Addressed: `command_details` of the first starting point in `menu/generators/go-cli.json` has one more entry directly after `cobra-cli init` with `run` `"gofmt -w ."`, `cwd` `"/path/to/workspace/project"`, and `purpose` `"Format the generated Go source."`, verified in a fresh production build of the site (covered by acceptance scenario `"The details include the format step"`).
- Addressed: nothing else in `menu/` changes (no command, no other entry, no other file), stated in prose and D1; existing `tests/scenarios/8-representations.test.js`, `tests/scenarios/10-generator-commands.test.js`, `go-cli-starting-point-formats-its-output`, `stack-menu-commands-go-cli-v2`, and `go-service-declare-generator-readiness` remain green.

## Tests
- Published Go CLI first starting point command_details includes the gofmt -w . entry directly after cobra-cli init with its required cwd and purpose: acceptance scenario verifying the fresh production build (regression)
- Published generator files agree with menu/generators/go-cli.json: tests/scenarios/8-representations.test.js (existing)
- Starting point commands keep valid string array shape and only the app placeholder: tests/scenarios/10-generator-commands.test.js (existing)

## Feasibility
- none
