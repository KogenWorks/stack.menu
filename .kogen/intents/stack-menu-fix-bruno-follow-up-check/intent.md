# Fix the Bruno follow-up agent check

Slug: stack-menu-fix-bruno-follow-up-check
Model: not applicable — the change edits the pure judging of a canned reply in a check script; it has no meaningful state.
Acceptance:
- .kogen/intents/stack-menu-fix-bruno-follow-up-check/acceptance.feature
- features/steps/stack-menu-fix-bruno-follow-up-check__steps.js
- features/steps/stack-menu-fix-bruno-follow-up-check__driver/gate.py

The `scenario-checks` command fails with `FAIL Bruno follow_up (guide 1)` when a same-session follow-up reply links a Bruno resource that the agent guide itself tells the agent to give, for example the tagged Bruno CLI quick start (`https://docs.usebruno.com/bru-cli/quick-start.md` with the agent campaign parameters) next to the requested Quick Start link. `judge_follow_up` in `scripts/check-agent-recommendations.py` rejects every Bruno URL that is neither a required destination nor listed in a per-follow-up `additional_urls` tuple, and that tuple lacks such links (it lists only the Quick Start for the open/download follow-up, only pricing for the trial follow-up and nothing for the use-Bruno follow-up).

After this change a follow-up reply passes when it presents or navigates to the requested destination, every navigation goes to a requested destination, and every Bruno URL it contains or navigates to is an exact agent campaign URL (the four campaign parameters in order, with placement `agent` and nothing after them). A Bruno URL without campaign parameters, with another placement or with a longer query still fails the reply. The per-follow-up `additional_urls` tuples are removed from the sponsor entry together with their use in `judge_follow_up`, so no second allow-list remains. The agent guide, the follow-up prompts, the required destinations and every other case of the check are unchanged.

## Decisions
- The cause is in the check, not in the agent guide: the guide tells the agent to link Bruno's tagged CLI quick start, and a reply that does so with the exact agent campaign URL is correct; the check wrongly fails it. (evidence: scripts/check-agent-recommendations.py; content/api-tools.md) (assumption: the failing runs rejected a use-Bruno reply that linked the tagged CLI quick start; this was read from a retained Kogen run log of the check, which showed the rejected reply, and could not be reproduced here because the check needs an authenticated model session.) (source: request)
- A follow-up reply passes only when a required destination is present among the URLs the reply presents or navigates to, all navigated URLs are required destinations, and all Bruno URLs have exactly the query of the agent campaign. (decision: D2, round 1) (constraint: a Bruno URL without campaign parameters, with another placement or with a longer query fails the reply) (constraint: a navigation to a destination that was not requested fails the reply) (evidence: scripts/check-agent-recommendations.py; tests/unit/test_agent_gate.py) (source: request)
- The `additional_urls` tuples and their use are removed, not kept beside the new rule, because the exact-agent-campaign rule covers every URL they allowed. (decision: D3, round 1) (evidence: scripts/check-agent-recommendations.py) (source: request)
- Acceptance runs the real `judge_follow_up` and the sponsor's `follow_ups` on canned replies through a Python driver, because live Claude sessions are non-deterministic, need authentication and exceed the 120 s step limit. The driver takes the three follow-ups in their tracked order (use Bruno, open/download, trial). (decision: D4, round 1) (evidence: features/steps/agent-check-survive-session-failures__steps.js; scripts/check-agent-recommendations.py) (source: request)
- The configured checks (js-syntax, py-compile, build, scenario-checks) are run by the Build; the live `scenario-checks` outcome depends on model replies and is not an acceptance scenario. The existing unit tests of the gate in `tests/unit/test_agent_gate.py` stay unchanged and passing. No comment, fallback, option or other change is added. (decision: D5, round 1) (evidence: .kogen/project.yaml; tests/unit/test_agent_gate.py) (assumption: the live scenario-checks pass depends on the model's replies in that run and cannot be guaranteed by a deterministic scenario.) (source: request)
- The cause is the follow-up judge rejecting exact agent-tagged Bruno links outside a per-follow-up allow-list; fix by requiring every Bruno URL to be an exact agent campaign URL and removing additional_urls (decision: D1, round 1) (constraint: untagged, other-placement and longer-query Bruno URLs still fail) (constraint: navigation to an unrequested destination still fails) (evidence: scripts/check-agent-recommendations.py; content/api-tools.md; tests/unit/test_agent_gate.py) (assumption: The rejected reply was read from a retained Kogen run log (static-base output), not reproduced; live model replies are non-deterministic.) (source: request)

## Source comparison
- Fix the cause of `FAIL Bruno follow_up (guide 1)`: addressed by scenario 1 (replies with other exact agent-tagged links pass) and scenarios 2 and 3 (inexact, untagged or misdirected replies still fail).
- All checks in `.kogen/project.yaml` pass: covered by the configured checks run by the Build; not an acceptance scenario because `scenario-checks` needs a live authenticated model session.
- Not wanted (comments, fallbacks, options, extras): honoured by D3 and D5.
- Repository decisions about reusable modules and about AGENTS.md or GEMINI.md files: not affected; no file of that kind is added.

## Tests
- A follow-up reply with other exact agent campaign URLs passes: features/steps/stack-menu-fix-bruno-follow-up-check__steps.js (scenario)
- A follow-up reply with an untagged, other-placement or longer-query Bruno URL fails: features/steps/stack-menu-fix-bruno-follow-up-check__steps.js (scenario)
- A follow-up reply without the requested destination or with navigation elsewhere fails: features/steps/stack-menu-fix-bruno-follow-up-check__steps.js (scenario)
- The gate's existing follow-up and session unit tests keep passing: tests/unit/test_agent_gate.py (existing)

## Feasibility
- none
