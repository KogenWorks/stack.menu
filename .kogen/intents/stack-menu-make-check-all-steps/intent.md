# Run every make check step in one pass

Slug: stack-menu-make-check-all-steps
Model: not applicable — the change is a shell script and a build-file target that run four independent commands once, with no state that evolves over time.
Acceptance:
- .kogen/intents/stack-menu-make-check-all-steps/acceptance.feature
- features/steps/stack-menu-make-check-all-steps__steps.js

`make check` currently runs the four checks serially and stops at the first failing JS file or step: the `check:` recipe of `stack.menu/Makefile` (the repository-root `Makefile`) runs `for f in ...; do node --check "$$f" || exit 1; done`, `python3 -m py_compile scripts/*.py`, `npm run build` and `STACK_MENU_CHECK_AGENT=1 npm run check`. Add `scripts/check.sh` and change that `check:` recipe to invoke it, so that every check step always runs, every failure is printed together with a summary, and the exit status is non-zero if any step failed.

The four steps, in this order, are:

1. `js-syntax`: `node --check "$f"` for every file matched by `functions/*.js lib/*.js public/*.js public/design/*.js scripts/*.mjs`; a syntax error in one file does not stop the remaining files from being checked.
2. `py-compile`: `python3 -m py_compile scripts/*.py`
3. `build`: `npm run build`
4. `scenario-checks`: `STACK_MENU_CHECK_AGENT=1 npm run check`

The script writes to standard output one line `FAIL js-syntax: <file>` for each JS file that failed `node --check`, one line `FAIL <step>` for each step that failed (`js-syntax`, `py-compile`, `build`, `scenario-checks`), and as its last line `summary: <failed> of 4 steps failed`, where `<failed>` is the number of failed steps (all JS files together are the single step `js-syntax`). The last line is printed whether or not steps failed. The script exits 0 when no step failed and non-zero otherwise, and `make check` exits with that outcome.

Retired route: the old recipe line `for f in ...; do node --check "$$f" || exit 1; done` and the three direct command lines are removed from `Makefile`, with no fallback to them; `check` stays declared `.PHONY` and its recipe is the single line `sh scripts/check.sh`. `.kogen/project.yaml` is not edited. The code has no comments, docstrings, fallbacks or config knobs.

## Decisions
- Every step runs regardless of earlier failures, and the JS loop checks every file regardless of earlier syntax errors; the exit status is non-zero if any step failed (constraint: no step is skipped because an earlier step or file failed) (constraint: exit status is zero only when every step passed) (evidence: Makefile; .kogen/project.yaml) (source: request)
- Step names reuse the configured check names `js-syntax`, `py-compile`, `build` and `scenario-checks` from `.kogen/project.yaml`, and the failing JS files are reported by path (decision: D2, round 1) (constraint: one `FAIL js-syntax: <file>` line per failing JS file and one `FAIL <step>` line per failing step, on standard output) (evidence: .kogen/project.yaml) (assumption: the request does not fix the report wording; this wording is a shaper choice that the acceptance checks) (source: request)
- The summary is the last line of standard output and reads `summary: <failed> of 4 steps failed` (decision: D3, round 1) (constraint: printed also when every step passed, as `summary: 0 of 4 steps failed`) (assumption: the request asks for a summary but not its wording) (source: request)
- `Makefile` keeps `.PHONY: check` and its recipe becomes `sh scripts/check.sh`, so the script needs no executable bit (decision: D4, round 1) (constraint: the retired inline recipe lines are removed, with no compatibility alias) (evidence: Makefile) (source: request)
- Acceptance runs `make check` in a scratch directory holding the repository Makefile and `scripts/check.sh`, generated source files for every listed glob and logging stub programs `node`, `python3` and `npm` first on PATH, so no real build runs; a stub fails when the checked file's name starts with `bad` or when the npm stub's script argument names a script marked failing (decision: D5, round 1) (constraint: Given steps pass on the unchanged tree; the script is copied only in the When step) (evidence: features/steps/stack-menu-make-check-entry__steps.js) (source: request)
- `.kogen/project.yaml` is not edited and the earlier Intent `stack-menu-make-check-entry` is left untouched; its stop-at-first-failure expectation is superseded by this request (decision: D6, round 1) (constraint: no edit to `.kogen/project.yaml`) (evidence: .kogen/project.yaml; .kogen/intents/stack-menu-make-check-entry/intent.md) (source: request)
- Every check step runs regardless of earlier failures via scripts/check.sh, invoked by the Makefile check target; exit non-zero if any step failed; step and failing-file reports plus a final summary line on stdout (decision: D1, round 1) (constraint: no step skipped after an earlier failure) (constraint: Makefile keeps .PHONY and recipe sh scripts/check.sh) (constraint: no edit to .kogen/project.yaml) (evidence: Makefile; .kogen/project.yaml; package.json; features/steps/stack-menu-make-check-entry__steps.js) (assumption: Report wording and the summary line format are shaper choices; a local shimmed run of the steps against the correct and each wrong overlay behaved as intended, but this external session's probes are not retained by Kogen.) (source: request)

## Source comparison
- `make check` exits 0 when all checks pass: addressed by scenario "make check exits 0 when every check passes".
- Two JS files with syntax errors: all JS files are still checked, every failing file and the step are reported, exit non-zero: addressed by scenario "Two JS files with syntax errors".
- Both JS syntax and Python syntax fail: all steps run, both steps reported, exit non-zero: addressed by scenario "JS and Python syntax both fail".
- Every step always runs including the build followed by `STACK_MENU_CHECK_AGENT=1 npm run check`: addressed by the order check in every scenario and by scenario "A failing build does not stop the later step".
- Superseded: the earlier Intent `stack-menu-make-check-entry` required stopping at the first failure (its scenario "It stops at the first failure"); this request replaces that behavior, and that Intent's files are historical and not edited here.
- Out of scope: editing `.kogen/project.yaml`.

## Tests
- Every check step runs and `make check` exits 0 when all pass: scenario "make check exits 0 when every check passes" (scenario)
- Every JS file is checked despite earlier syntax errors, each failure and a summary are reported, exit is non-zero: scenario "Two JS files with syntax errors" (scenario)
- JS and Python failures are both reported and no later step is skipped: scenario "JS and Python syntax both fail" (scenario)
- A failing build does not skip `STACK_MENU_CHECK_AGENT=1 npm run check`: scenario "A failing build does not stop the later step" (scenario)
- none: the operation checks a fixed set of file globs and four commands, so the work cannot grow with a collection of records of unknown size

## Feasibility
- none
