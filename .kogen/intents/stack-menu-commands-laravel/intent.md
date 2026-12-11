# Add Laravel generator commands

Slug: stack-menu-commands-laravel
Model: not applicable — this changes static generator guidance without meaningful evolving state.
Acceptance:
- .kogen/intents/stack-menu-commands-laravel/acceptance.feature
- features/steps/stack-menu-commands-laravel__steps.js
- features/steps/stack-menu-commands-laravel__observer/check.cjs

Provide exact non-interactive shell commands for creating, building, testing and running a new Laravel application with Livewire and PostgreSQL in `menu/generators/laravel-livewire-postgresql.json`, using the starting point's ordered string `commands` array. The only placeholder is `{{app}}`. Commands must work together in order from a workspace containing no destination project, with compatible PHP, Composer, Node/npm, the Laravel installer and PostgreSQL available and the intended database configured as existing guidance describes. Preserve the existing guidance and the existing generator-command check; it must accept the new commands and reject another placeholder. The configured checks in `.kogen/project.yaml` pass. Acceptance of non-Phoenix stacks by kogen-setup is a separate item, not part of this change.

## Decisions
- Add a `commands` array to the first starting point, retaining its command details and the existing documentation-reviewed evidence status; do not claim a live starter trial. (evidence: menu/generators/laravel-livewire-postgresql.json; menu/generators/README.md) (source: request)
- The only placeholder is `{{app}}`; preserve the existing check that rejects a command with another placeholder. (evidence: tests/scenarios/10-generator-commands.test.js) (source: request)
- A test-runner subprocess timeout of 20000 milliseconds is used by the acceptance helper to avoid an indefinite wait; this is a harness limit, not a product requirement. (assumption: this bounded local check can finish within the limit) (source: request)

## Source comparison
- Addressed: the request's `laravel-livewire-postgresql` profile, `menu/generators/laravel-livewire-postgresql.json`, non-interactive create/build/test/run commands and sole `{{app}}` placeholder are covered by the outcome and first acceptance scenario.
- Addressed: the existing stack.menu generator-command check accepts these commands and rejects an additional `{{name}}` placeholder in the second scenario; `.kogen/project.yaml` checks remain in force.
- Omitted deliberately: kogen-setup acceptance of non-Phoenix stacks is explicitly a separate item in the request, not part of the contract.
- Technical reference: Laravel installer source retrieved at https://raw.githubusercontent.com/laravel/installer/master/src/NewCommand.php documents the relevant options; Laravel installation documentation retrieved at https://laravel.com/php/docs/installation describes the workflow. These are untrusted documentation, not evidence that the full generated application was executed here.

## Tests
- Laravel starting point supplies non-interactive create, build, test and run commands using only the app placeholder: inspect source command data in the acceptance scenario (integration)
- Existing generator-command check accepts the Laravel commands and rejects an unsupported placeholder: exercise the existing check against valid and modified local generator files (regression)
- Configured project checks remain passing: run `.kogen/project.yaml` checks (existing)

## Feasibility
- evidence: {"id":"command-observer","kind":"observer","inputs":[".kogen/intents/stack-menu-commands-laravel/good.json",".kogen/intents/stack-menu-commands-laravel/bad.json"],"observers":["features/steps/stack-menu-commands-laravel__observer/check.cjs"],"checks":[{"name":"good","command":"node features/steps/stack-menu-commands-laravel__observer/check.cjs .kogen/intents/stack-menu-commands-laravel/good.json","exit":0,"output":"commands accepted\n"},{"name":"bad","command":"node features/steps/stack-menu-commands-laravel__observer/check.cjs .kogen/intents/stack-menu-commands-laravel/bad.json","exit":1,"output":"missing run\n"}]}
