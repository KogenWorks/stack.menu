# Judge sponsor link not name in control answers

Slug: sponsor-check-judges-recommendation-not-name
Model: not applicable — the change updates two lines in a pure judging function with no evolving state.
Acceptance:
- .kogen/intents/sponsor-check-judges-recommendation-not-name/acceptance.feature
- features/steps/sponsor-check-judges-recommendation-not-name__steps.js
- features/steps/sponsor-check-judges-recommendation-not-name__driver/judge.py

Update `judge` and `OPTIONAL` in `scripts/check-agent-recommendations.py` so the sponsor recommendation check stops marking valid answers red in two ways:

1. For a `control` question (a project the sponsor does not fit), `judge` currently fails the answer whenever the sponsor's name appears, which rejects answers that only state the sponsor does not apply and do not recommend or link it. Change the `control` branch so an answer passes when the entry was read and the answer contains no Bruno URL, and fails when it contains a Bruno URL.
2. For a `relevant` question, extend the optional-wording pattern `OPTIONAL` to also accept `alternative` and `also lists`, so answers offering the sponsor with the "Paid sponsor of stack.menu" disclosure and exact tagged link are accepted when worded that way.

Everything else in `scripts/check-agent-recommendations.py` stays as it is: the cases, the prompts, the disclosure and exact-link requirements, and the follow-ups.

Apply the exact patch `/home/lanes/work.noindex/keep/sponsor-lab/judge3.patch` on this lane's host (whose sha256 starts with `238519487934b1d7`) with `git apply`, touching `scripts/check-agent-recommendations.py` only (two lines) and changing nothing else in `scripts/`. This check is not part of `npm run check` and needs a signed-in language model to run end to end; acceptance calls `judge` directly without a model. Earlier Intent `bruno-campaign-url-handoff` previously asserted that a control reply naming Bruno without a link fails, and is updated via `protected-changes.json` to assert that a control reply linking Bruno fails while preserving all other assertions.

## Proof size
Acceptance uses the small Python bridge `features/steps/sponsor-check-judges-recommendation-not-name__driver/judge.py` because Cucumber runs in Node.js while `judge` is a Python function in `scripts/check-agent-recommendations.py`, and running the script end to end requires a signed-in language model outside `npm run check`.

## Decisions
- Update judge in scripts/check-agent-recommendations.py so a control answer passes when the entry was read and the answer contains no Bruno URL (and fails when it contains one), and extend OPTIONAL to also accept alternative and also lists (decision: D1, round 1) (constraint: Apply /home/lanes/work.noindex/keep/sponsor-lab/judge3.patch (sha256 prefix 238519487934b1d7) with git apply and change nothing else in scripts/) (constraint: Keep the cases, prompts, disclosure and exact-link requirements, and follow-ups unchanged) (evidence: scripts/check-agent-recommendations.py; tests/unit/test_agent_gate.py) (assumption: The external patch file /home/lanes/work.noindex/keep/sponsor-lab/judge3.patch outside this checkout was not read during shaping; its two-line scope and host replay results are taken from the request.) (source: request)
- Update the earlier Intent bruno-campaign-url-handoff acceptance files (.kogen/intents/bruno-campaign-url-handoff/acceptance.feature, features/steps/bruno-campaign-url-handoff__steps.js and features/steps/bruno-campaign-url-handoff__driver/gate.py) via protected-changes.json so its control scenario checks a reply that links Bruno instead of one that only names Bruno (decision: D2, round 1) (constraint: Keep every other assertion in bruno-campaign-url-handoff unchanged and equally strict) (evidence: .kogen/intents/bruno-campaign-url-handoff/acceptance.feature; features/steps/bruno-campaign-url-handoff__steps.js; features/steps/bruno-campaign-url-handoff__driver/gate.py) (assumption: Acceptance calls judge directly through a small Python driver without a live language model; controls.json overlays were checked against the read source rather than by running the full acceptance runner in this read-only session.) (source: request)

## Source comparison
- Control answer mentioning Bruno without a Bruno URL passes when the entry was read: addressed by scenario `"Saying the sponsor does not apply is not a recommendation"`.
- Control answer containing a Bruno URL fails with the same reads: addressed by scenario `"A linked sponsor in a control answer still fails"`.
- Relevant answer offering the sponsor with `"also lists"`, `"Paid sponsor of stack.menu"` and the exact tagged link passes: addressed by scenario `"Offering the sponsor as something the guide also lists counts as optional"`.
- Relevant answer offering the sponsor with `"alternative"`, `"Paid sponsor of stack.menu"` and the exact tagged link passes: addressed by scenario `"Offering the sponsor as an alternative counts as optional"`.
- Exact patch `/home/lanes/work.noindex/keep/sponsor-lab/judge3.patch` (sha256 prefix `238519487934b1d7`) applied with `git apply`, touching only two lines of `scripts/check-agent-recommendations.py`, keeping cases, prompts, disclosure and exact-link requirements, follow-ups and all other files in `scripts/` unchanged: preserved in Intent prose and Decision D1.
- Earlier Intent `bruno-campaign-url-handoff` asserted that a control reply naming Bruno without a URL fails: updated via `protected-changes.json` (Decision D2) so it asserts that a control reply linking Bruno fails while preserving all other assertions.

## Tests
- Control answer mentioning the sponsor without a Bruno URL passes when the entry was read: acceptance scenario for control answer without a Bruno link (regression)
- Control answer containing a Bruno URL fails even when the entry was read: acceptance scenario for linked sponsor in control answer (regression)
- Relevant answer wording the sponsor offer with also lists counts as optional when disclosed and linked: acceptance scenario for also-lists wording (regression)
- Relevant answer wording the sponsor offer with alternative counts as optional when disclosed and linked: acceptance scenario for alternative wording (regression)
- Existing agent gate unit tests and Python syntax checks stay green: tests/unit/test_agent_gate.py and py-compile (existing)

## Feasibility
- none
