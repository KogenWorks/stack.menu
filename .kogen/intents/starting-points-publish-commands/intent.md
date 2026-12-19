# Publish commands for all Phoenix starting points

Slug: starting-points-publish-commands
Model: not applicable — data-only JSON update to starting point command lists with no stateful transitions
Acceptance:
- .kogen/intents/starting-points-publish-commands/acceptance.feature
- features/steps/starting-points-publish-commands__steps.js

Update `menu/generators/elixir-phoenix-liveview.json` (published to `/generators/elixir-phoenix-liveview.json`) so all three starting points publish a non-empty `commands` list in the same form as the first starting point, using `{{app}}` for the app name, rather than omitting `commands` (treated as `"commands": null`).

- "Phoenix JSON API application" publishes runnable `commands` that create a Phoenix application without HTML and without assets (`--no-html` and `--no-assets`) and name no database, leaving database and other optional generator choices to caller flags.
- "Plain Mix library or supervised OTP service" publishes runnable `commands` that create a plain Mix project using `{{app}}`, leaving optional flags such as `--sup` to the caller and naming no database.
- Across all three starting points, the app-creation commands under `command_details` match the app-creation commands in `commands` apart from the app name placeholder, and neither the JSON API nor the plain Mix starting point fixes a database in `commands` or `command_details`.
- "Phoenix browser application with LiveView and PostgreSQL" keeps its exact five `commands` unchanged.
- Do not add a list of allowed flags or databases, and keep the repository's existing generator validation and site build passing.

## Decisions
- Keep the five commands of "Phoenix browser application with LiveView and PostgreSQL" identical to the current list and align its command_details creation command with --install so command_details and commands agree. (decision: D1, round 1) (constraint: Keep the first starting point commands list unchanged) (evidence: menu/generators/elixir-phoenix-liveview.json; tests/scenarios/10-generator-commands.test.js) (source: request)
- Publish runnable commands for "Phoenix JSON API application" using {{app}}, --no-html, and --no-assets, leaving database and other optional flags to the caller, and align its command_details creation command without fixing a database. (decision: D2, round 1) (constraint: Use {{app}} as the only placeholder) (constraint: Name no database in Phoenix JSON API application commands or command_details) (constraint: Do not add a list of allowed flags or databases) (evidence: menu/generators/elixir-phoenix-liveview.json; menu/generators/README.md) (source: request)
- Publish runnable commands for "Plain Mix library or supervised OTP service" using mix new {{app}} and align its command_details creation command while keeping --sup documented as an optional caller flag, naming no database. (decision: D3, round 1) (constraint: Use {{app}} as the only placeholder) (constraint: Name no database in Plain Mix library or supervised OTP service commands or command_details) (evidence: menu/generators/elixir-phoenix-liveview.json; menu/generators/README.md) (source: request)

## Source comparison
- `menu/generators/elixir-phoenix-liveview.json` starting point "Phoenix JSON API application" currently omits `commands` (`"commands": null` to consumers) and hardcodes `--database postgres` in `command_details`; addressed by publishing a non-empty `commands` list with `{{app}}`, `--no-html`, and `--no-assets` and updating `command_details` to match without naming a database.
- `menu/generators/elixir-phoenix-liveview.json` starting point "Plain Mix library or supervised OTP service" currently omits `commands` (`"commands": null` to consumers) and lists two separate creation commands in `command_details`; addressed by publishing a non-empty `commands` list using `{{app}}` and aligning `command_details` to the same app-creation command without naming a database.
- `menu/generators/elixir-phoenix-liveview.json` starting point "Phoenix browser application with LiveView and PostgreSQL" keeps its exact five `commands` unchanged and aligns its `command_details` creation command to match `commands` apart from the app name placeholder.
- No list of allowed flags or databases is introduced, and existing generator validation and site build checks remain passing.

## Tests
- Phoenix JSON API application publishes runnable commands with no HTML, no assets, and no database: built generator JSON assertion in acceptance scenario (scenario)
- Plain Mix library or supervised OTP service publishes runnable commands using the app placeholder: built generator JSON assertion in acceptance scenario (scenario)
- App-creation commands in command_details agree with commands and fix no database for JSON API or plain Mix: built generator JSON agreement assertion in acceptance scenario (scenario)
- First starting point commands remain identical to the existing five commands: exact commands list assertion in acceptance scenario (regression)
- Existing generator validation and site build pass with the updated file: existing generator command and representation tests (existing)

## Feasibility
- none
