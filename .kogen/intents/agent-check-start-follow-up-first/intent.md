# Start the follow-up agent case first

Slug: agent-check-start-follow-up-first
Model: not applicable — the change is the fixed order of a list built by a stateless function
Acceptance:
- .kogen/intents/agent-check-start-follow-up-first/acceptance.feature
- features/steps/agent-check-start-follow-up-first__steps.js
- features/steps/agent-check-start-follow-up-first__driver/driver.py

The agent smoke check in `scripts/check-agent-recommendations.py` builds its cases in `build_cases` and runs them through a five-worker thread pool in `main`. Today the single multi-session follow-up case is last, so it starts only when an earlier case frees a worker and the total wall time is about one short case plus the full follow-up chain.

After this change `build_cases` returns the follow-up case first, with the same eight cases and the same relative order of the other seven, so the longest case starts at once. Nothing else changes: `main`, the pool size, `test_case` and the case contents stay as they are. No setting is added and nothing is removed.

## Decisions
- `build_cases` puts the follow-up case (kind `follow_up`, referral `guide`, trial 1) first and keeps the seven single-session cases after it in their current order: relevant domain 1 and 2, control domain 1 and 2, relevant guide, existing_client guide, control guide. (evidence: scripts/check-agent-recommendations.py) (source: request)
- The follow-up case is appended at the start of each sponsor's block inside the existing loop over `SPONSOR_CASES`; with the single current sponsor this makes it the first element of the list, and no new ordering mechanism, sorting or setting is added. (evidence: scripts/check-agent-recommendations.py) (assumption: only one sponsor case exists today, so per-sponsor placement and a list-wide placement give the same list; confirm if more sponsors are added) (source: request)
- Acceptance loads the real script in a Python driver and prints only the (kind, referral, trial) of each case returned by `build_cases`, because running the check needs a Claude CLI and a preview that acceptance cannot rely on. The existing step/driver convention of earlier agent-check Intents is followed. (evidence: features/steps/agent-check-survive-session-failures__steps.js; features/steps/agent-check-survive-session-failures__driver/driver.py) (source: request)
- build_cases returns the follow_up guide case first and the seven single-session cases after it in unchanged relative order. (decision: D1, round 1) (constraint: main, pool size and test_case unchanged) (constraint: no setting added) (evidence: scripts/check-agent-recommendations.py) (assumption: Per-sponsor placement equals list-wide placement only while SPONSOR_CASES has one sponsor; the controls were checked as patches applying in a scratch copy, not by running acceptance.) (source: request)

## Source comparison
- First case is the follow-up: addressed by Scenario 1. (source: request)
- Case tally unchanged, eight cases with two relevant-domain, two control-domain, one relevant-guide, one existing_client-guide, one control-guide and one follow_up-guide: addressed by Scenario 2. (source: request)
- The other seven keep their order: addressed by Scenario 3. (source: request)
- Nothing is omitted, conflicting or superseded; no path is retired.

## Tests
- The first returned case has kind follow_up: scenario 1 through the Python driver (scenario)
- The case list still holds the same eight cases by kind and referral: scenario 2 (scenario)
- The other seven cases keep their relative order: scenario 3 (scenario)
- The existing unit tests of the check keep passing: tests/unit/test_agent_gate.py (existing)

## Feasibility
- none
