# Fail one agent check case on session timeout or

Slug: agent-check-survive-session-failures
Model: not applicable — the change is a stateless error-handling rule in a script with no meaningful state
Acceptance:
- .kogen/intents/agent-check-survive-session-failures/acceptance.feature
- features/steps/agent-check-survive-session-failures__steps.js
- features/steps/agent-check-survive-session-failures__driver/driver.py

In scripts/check-agent-recommendations.py, the session runner `run_session` starts a Claude Code session with a fixed 120-second limit and parses every standard output line beginning with an opening brace as JSON. Today a timeout raises `subprocess.TimeoutExpired` and a truncated JSON line raises `json.JSONDecodeError`; both escape `test_case` and the thread pool in `main`, so the run ends with a traceback and the remaining cases never report.

After this change, a session that times out or whose output contains a line starting with an opening brace that is not valid JSON is an unsuccessful session: `run_session` returns normally with its first value false, an empty result, an empty answer and no reads. `test_case` then prints its existing FAIL line naming the case and returns false, and every other case still runs and reports. `main` returns exit status 1 when any case fails. The 120-second limit stays fixed. Nothing is added beyond this: no setting, no retry, no new message wording. The tests live in tests/unit/test_agent_gate.py.

## Decisions
- A timed-out session or an unparseable JSON line is handled inside `run_session`, which returns `(False, {}, "", [])`, so the existing `not ok` branch of `test_case` prints the FAIL line naming the case and returns false; no new branch or message is added. (evidence: scripts/check-agent-recommendations.py; tests/unit/test_agent_gate.py) (source: request)
- Any line starting with an opening brace that fails to parse makes the whole session unsuccessful, even if another line is a valid result, because garbled output cannot be trusted as a pass. (evidence: scripts/check-agent-recommendations.py) (assumption: the request names only the case of a truncated line with no valid result line; treating any unparseable brace line as failure is the stricter reading) (source: request)
- Other cases still run and report because the exception no longer reaches the thread pool in `main`; the pool and the final `int(not all(results))` status stay unchanged. (evidence: scripts/check-agent-recommendations.py) (source: request)
- Acceptance drives the real functions through a Python driver that fakes only `subprocess.run`, because the check needs a Claude CLI and a preview that acceptance cannot rely on; the driver runs `main` with `--base-url` so no preview starts. The tests in tests/unit/test_agent_gate.py use the existing unittest and `unittest.mock` conventions. (evidence: tests/unit/test_agent_gate.py; features/steps/bruno-campaign-url-handoff__driver/gate.py; package.json) (source: request)
- A timed-out session or an unparseable JSON line is handled inside run_session, which returns (False, {}, "", []), so test_case's existing not-ok branch prints the FAIL line and returns false. (decision: D1, round 1) (constraint: No new message wording, setting or retry) (constraint: 120-second limit stays fixed) (evidence: scripts/check-agent-recommendations.py; tests/unit/test_agent_gate.py) (assumption: Probed only in a scratch copy outside the checkout with a faked subprocess.run; the real Claude CLI was not run.) (source: request)
- Any brace-leading line that fails to parse makes the whole session unsuccessful, even if a valid result line is also present. (decision: D2, round 1) (evidence: scripts/check-agent-recommendations.py) (assumption: The request names only a truncated line with no valid result line; the stricter reading is an assumption.) (source: request)
- Other cases keep running because the exception no longer escapes to the thread pool; main's pool and exit status expression stay unchanged. (decision: D3, round 1) (constraint: main returns 1 when any case fails) (evidence: scripts/check-agent-recommendations.py) (source: request)
- Acceptance drives the real functions through a Python driver that fakes only subprocess.run and runs main with --base-url; unit tests use the existing unittest and mock conventions. (decision: D4, round 1) (evidence: tests/unit/test_agent_gate.py; features/steps/bruno-campaign-url-handoff__driver/gate.py; package.json) (assumption: The scratch run used Python 3.14.4 in /tmp copies; Kogen's readiness is the authoritative run.) (source: request)
- Acceptance drives the real functions through a Python driver that fakes only subprocess.run and runs main with --base-url; unit tests use the existing unittest and mock conventions. The unit-test coverage is checked by running them against the project and against a copy whose run_session is the previous one. (decision: D5, round 1) (evidence: tests/unit/test_agent_gate.py; features/steps/bruno-campaign-url-handoff__driver/gate.py; package.json) (assumption: The scratch run used Python 3.14.4 in /tmp copies; Kogen's readiness is the authoritative run.) (source: request)

## Source comparison
- Timed-out session fails only its own case: addressed by Scenario 1 (`test_case` for `Bruno relevant (domain 1)` returns false and prints a FAIL line containing the name). (source: request)
- Truncated JSON line is a failed session: addressed by Scenario 2 (`run_session` returns a false first value and an empty answer instead of raising). (source: request)
- One failing case does not stop the others: addressed by Scenario 3 (`main` with two cases prints FAIL for the first, PASS for the second, returns 1). (source: request)
- Tests in tests/unit/test_agent_gate.py: addressed by Scenario 4, which requires those tests to pass on the project and to fail when the script keeps the previous `run_session` that lets timeout and decode errors escape. (source: request)
- Nothing is omitted, conflicting or superseded; the retired behavior is the escaping exception only, with no compatibility path.

## Tests
- A timed-out session makes `test_case` print FAIL with the case name and return false: new unit test in tests/unit/test_agent_gate.py (unit)
- A truncated JSON line makes `run_session` return an unsuccessful session with an empty answer: new unit test in tests/unit/test_agent_gate.py (unit)
- One failing case does not stop the others and `main` returns 1: new unit test in tests/unit/test_agent_gate.py that runs `main` with two cases (integration)
- The unchanged follow-up and judging behavior keeps passing: the two existing tests in tests/unit/test_agent_gate.py (existing)

## Feasibility
- none
