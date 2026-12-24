# Add fast check to Elixir starting points

Slug: elixir-starting-points-ship-fast-check
Model: not applicable — static generator profile data with no state transitions
Acceptance:
- .kogen/intents/elixir-starting-points-ship-fast-check/acceptance.feature
- features/steps/elixir-starting-points-ship-fast-check__steps.js

Each of the three starting points of `elixir-phoenix-liveview` (`menu/generators/elixir-phoenix-liveview.json`) gets one more `commands` entry, its last, so that a new project has a check command and a check on how its tests are written. The command runs from the parent folder in a `(cd {{app}} && ...)` subshell and:

1. writes `Makefile`, `scripts/check.sh` and `.credo.exs` with exactly the texts that the acceptance feature holds (each ends with one newline; the Makefile recipe line starts with a tab);
2. adds the two dependency entries that the feature holds as the first entries of `deps` in `mix.exs`, where the line after `defp deps do` opens the list;
3. adds `, async: true` to each `use` line in `test/**/*_test.exs` that names a module ending in `ConnCase` or `DataCase`, or `ExUnit.Case`, and has no option (generated tests leave it out);
4. appends a `## Check` section to `README.md`: run `make check`; tests run in the test VM; packaging or a release build is a step of its own beside the tests, never inside a test;
5. runs `mix deps.get && mix format mix.exs`.

The guide's command details describe the added step. Append to `evidence_status` the sentence that the feature holds. Other profiles do not change. The unit tests stay green. Run `npm run build` so that the published guide and records stay in step.

The recorded command lists of the three starting points in the earlier Intent `phoenix-commands-run-from-the-parent-folder` become false: update exactly those values. Each recorded list gains one last entry for the added command, written as `(cd {{app}} && ...)`. Other earlier Intents are history.

## Decisions
- The command is non-interactive, needs no file of this repository at run time and uses only POSIX tools, `perl` and `mix`. (source: request)
- It names no database and contains neither app-creation command. (source: request)
- The app-name placeholder `{{app}}` stays the only placeholder. (evidence: tests/scenarios/10-generator-commands.test.js) (source: request)
- It sets no scheduler counts, heap sizes or `max_cases`: those depend on the machine. The `ELIXIR_ERL_OPTIONS` line of the Makefile text is written as given. (source: request)
- Only the listed checks run, because generated code does not pass Credo's default strict set. `max_tests: 40` is there because generated authentication tests hold 39 tests in one module. (source: request)
- How the command carries the texts is open. (source: request)
- The command calls `mix` only as `mix deps.get` and then `mix format mix.exs`, after the files and dependency entries are in place. (source: request)
- The `## Check` section says each of the three statements of item 4 in the request's words; letter case and line breaks are free. (assumption: confirm that this wording may be fixed) (source: request)
- Each starting point's `command_details` gains one last entry, in the form of its neighbours, that describes the added step and names `make check`. (evidence: scripts/generator_content.py; menu/generators/elixir-phoenix-liveview.json) (source: request)
- `reviewed_on` stays as it is; only the `commands`, `command_details` and `evidence_status` values of this profile change. (assumption: confirm that appending the evidence sentence does not move the review date) (source: request)
- Update exactly those values: each recorded command list in the earlier Intent's feature gains `(cd {{app}} && ...)` as its last entry, and its step file reads that entry as any command of this form. The browser list is recorded as the last commands of the first starting point, so its step now takes those last commands as a doc string. (evidence: .kogen/intents/phoenix-commands-run-from-the-parent-folder/acceptance.feature; features/steps/phoenix-commands-run-from-the-parent-folder__steps.js) (source: request)

## Source comparison
- Addressed: one more command, the last, for each of the three starting points, run in a `(cd {{app}} && ...)` subshell (scenarios 1 and 3 of the feature).
- Addressed: exact texts of `Makefile`, `scripts/check.sh`, `.credo.exs` and the two dependency entries, held by the feature's doc strings.
- Addressed: `defp deps do`, `, async: true`, `use`, `test/**/*_test.exs`, `ConnCase`, `DataCase`, `ExUnit.Case`, `## Check`, `README.md`, `make check`, `mix deps.get && mix format mix.exs` (scenario 1).
- Addressed: a stand-in `mix` on `PATH` that fails for `test` makes `sh scripts/check.sh`, run as the Makefile runs it, print `FAIL` for that step and exit non-zero (scenario 2).
- Addressed: command details and `evidence_status` (scenario 4).
- Addressed: `node --test tests/scenarios/14-elixir-check.test.js` passes; Build adds that file and `npm run check` runs it (first and second Tests lines).
- Addressed: the recorded command lists of `phoenix-commands-run-from-the-parent-folder` are updated with the added command.
- Omitted: none.

## Proof size
No existing step or test runs a generator command, so the step file runs it on a skeleton with a stand-in `mix` on a `PATH` that holds only POSIX tools, `perl` and `make`, and then runs `make check` on the result.

## Tests
- The added command writes the three files, the dependency lines, the `async: true` lines and the README section: add `tests/scenarios/14-elixir-check.test.js`, run with `node --test tests/scenarios/14-elixir-check.test.js`, which for each starting point runs the command taken from the generator file on a skeleton it writes (`mix.exs`, one test file, `README.md`) with a stand-in `mix` on `PATH`, without network or Elixir, and compares those results (scenario)
- A failing step fails the check: the same file runs `sh scripts/check.sh` as the Makefile runs it with a stand-in that fails for `test`, and expects `FAIL` for that step and a non-zero exit (scenario)
- Each starting point keeps its earlier commands and gains one, with its command detail and the evidence sentence: the acceptance scenarios of this Intent (regression)
- The recorded command lists include the added command: update the phoenix-commands-run-from-the-parent-folder feature and steps (regression)
- Commands use only the app placeholder and published records agree with the source: tests/scenarios/10-generator-commands.test.js and tests/scenarios/8-representations.test.js (existing)
- none: a record-count scenario does not apply; the test-file edit is a local rewrite that calls no data store or external service

## Feasibility
- none
