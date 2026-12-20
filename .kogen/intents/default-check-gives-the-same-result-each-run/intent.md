# Drop agent eval from default npm check script

Slug: default-check-gives-the-same-result-each-run
Model: not applicable — the change removes one command from a single static script in package.json, with no evolving state.
Acceptance:
- .kogen/intents/default-check-gives-the-same-result-each-run/acceptance.feature
- features/steps/default-check-gives-the-same-result-each-run__steps.js

The `check` script in `package.json` currently ends with `&& python3 scripts/check-agent-recommendations.py --if-enabled`, causing `STACK_MENU_CHECK_AGENT=1 npm run check` to call a language model and fail non-deterministically on unrelated changes (for example `FAIL Bruno control (domain 2)` and `FAIL Bruno relevant (domain 1)` while `relevant (domain 2)` and `control (domain 1)` passed). Remove `&& python3 scripts/check-agent-recommendations.py --if-enabled` from `scripts.check` in `package.json`, keeping the site build, scenario tests and compiler validation exactly as they are: `npm run build && node --test --test-reporter=spec 'tests/scenarios/*.test.js' && python3 -I tests/scenarios/compiler_validation.py positive .`. Keep `scripts["check:agent"]` unchanged as `npm run build && python3 scripts/check-agent-recommendations.py` so the agent eval stays available on its own command.

Apply the exact patch `/home/lanes/work.noindex/stack-menu-review/check-without-sponsor-eval.patch` (sha256 prefix `c3f9e0bf1ff81961`) with `git apply` and change nothing else; it touches `package.json` only, one line. Leave `scripts/check-agent-recommendations.py`, `scripts/check.sh`, `.kogen/project.yaml`, `docs/` and everything under `content/` untouched. The retired invocation `python3 scripts/check-agent-recommendations.py --if-enabled` is removed from `scripts.check` with no fallback; existing unit tests for `scripts/check-agent-recommendations.py` and the configured `scenario-checks` command stay as they are. A pre-change failure of `STACK_MENU_CHECK_AGENT=1 npm run check` caused by the agent eval is the defect being fixed and not a reason to edit anything else.

## Decisions
- Remove python3 scripts/check-agent-recommendations.py --if-enabled from scripts.check in package.json while keeping build, scenario tests, compiler validation and scripts["check:agent"] unchanged (decision: D1, round 1) (constraint: Apply /home/lanes/work.noindex/stack-menu-review/check-without-sponsor-eval.patch with sha256 prefix c3f9e0bf1ff81961 using git apply and touch only package.json) (constraint: Leave scripts/check-agent-recommendations.py, scripts/check.sh, .kogen/project.yaml, docs/ and content/ untouched) (evidence: package.json; scripts/check-agent-recommendations.py; scripts/check.sh; .kogen/project.yaml) (source: request)
- Acceptance executes scripts.check in a disposable copy of the repository with STACK_MENU_CHECK_AGENT=1 and a PATH stripped of any claude executable, verifying exit status 0 plus the build output, scenario test summary and compiler validation output (decision: D2, round 1) (constraint: Do not invoke npm run directly in exit-code steps; execute package.json script segments directly with node_modules/.bin on PATH) (constraint: No earlier Intent acceptance files need modification because none assert that scripts.check invokes check-agent-recommendations.py) (evidence: package.json; scripts/check-agent-recommendations.py; tests/scenarios/compiler_validation.py; features/steps/stack-menu-generator-commands__steps.js; features/steps/stack-menu-scenario-baseline__steps.js) (assumption: The disposable-copy step harness and controls.json overlays were verified by reading the tracked scripts rather than running the full acceptance suite in this read-only session.) (source: request)

## Source comparison
- Default check exits 0 with `STACK_MENU_CHECK_AGENT=1` and no `claude` on `PATH`: addressed by scenario "The default check does not need a language model".
- `scripts.check` keeps the site build, scenario tests and compiler validation unchanged: addressed by scenario "The default check does not need a language model".
- `scripts["check:agent"]` remains `npm run build && python3 scripts/check-agent-recommendations.py` and `scripts.check` does not contain `check-agent-recommendations`: addressed by scenario "The eval stays available on its own command".
- Exact patch `/home/lanes/work.noindex/stack-menu-review/check-without-sponsor-eval.patch` (sha256 prefix `c3f9e0bf1ff81961`) applied via `git apply`, touching only `package.json`: preserved in Intent prose and Decision D1.
- Out of scope: editing `scripts/check-agent-recommendations.py`, `scripts/check.sh`, `.kogen/project.yaml`, `docs/` or `content/`.

## Tests
- Default check exits 0 with STACK_MENU_CHECK_AGENT=1 and no claude on PATH while still running the site build, scenario tests and compiler validation: scenario "The default check does not need a language model" (scenario)
- Separate check:agent script stays intact and check script does not reference check-agent-recommendations: scenario "The eval stays available on its own command" (scenario)
- Existing agent eval unit tests and make check orchestration stay intact: existing configured checks and unit tests (existing)

## Feasibility
- none
