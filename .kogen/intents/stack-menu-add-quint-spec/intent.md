# Add Quint state model to stack-menu

Slug: stack-menu-add-quint-spec
Model: .kogen/intents/stack-menu-add-quint-spec/model.qnt invariants=confirmedScopeIsComplete,assessmentHasNoTarget,redesignUsesTargetMode seed=1 samples=500 steps=20
Acceptance:
- .kogen/intents/stack-menu-add-quint-spec/acceptance.feature
- features/steps/stack-menu-add-quint-spec__steps.js

In optimumBA/stack-menu, add a minimal state model under `spec/quint/` covering the core stateful transitions, and wire it into `spec/check.sh` so every build verifies the living spec. The request also names `spec/check.sh` and `spec/features/` as missing; both already exist and are kept.

Deliver:
- `spec/quint/rewrite_planner.qnt`: a byte copy of `.kogen/intents/stack-menu-add-quint-spec/model.qnt`.
- `spec/check.sh`: after `node spec/ensure-build.mjs` and before the existing `node --test` line, run `quint run` on that file with `--backend=typescript --invariant='confirmedScopeIsComplete and assessmentHasNoTarget and redesignUsesTargetMode' --seed=1 --max-samples=500 --max-steps=20`. Quint's default backend downloads an evaluator, so keep the TypeScript one.
- `spec/README.md`: list `spec/quint/` in the layout, replace the statement that there is no Quint model with what the model covers (the rewrite planner in `public/design/rewrite.js`; request routing stays stateless), and say how the check obtains Quint.

The planner's behaviour, the site, `.kogen/project.yaml` and the existing spec scenarios do not change.

## Decisions
- The core stateful transitions to model are those of the rewrite planner: picking the source and target, naming an unlisted source, choosing, submitting and editing the replacement scope, picking the change mode and preparing an assessment. Request routing is stateless and is not modelled (decision: D1, round 1) (evidence: public/design/rewrite.js; lib/router.js; functions/route.js; spec/README.md) (assumption: Confirm that the rewrite planner is the core stateful flow and that copy-button, menu and filter toggles are presentation only.) (source: request)
- Deliver this Intent's model.qnt byte for byte as spec/quint/rewrite_planner.qnt, with invariants confirmedScopeIsComplete, assessmentHasNoTarget and redesignUsesTargetMode (decision: D2, round 1) (constraint: no comments in the model or in spec/check.sh) (evidence: public/design/rewrite.js) (source: request)
- Wire it into spec/check.sh so every build verifies the living spec: the script simulates the model with all three invariants on the TypeScript backend, seed 1, 500 samples and 20 steps, between the build step and the existing node tests, and a Quint failure fails the script (decision: D3, round 1) (constraint: keep .kogen/project.yaml unchanged because its spec check already runs sh spec/check.sh) (evidence: spec/check.sh; .kogen/project.yaml; spec/ensure-build.mjs) (source: request)
- spec/check.sh and spec/features/, which the request calls missing, already exist and are kept; no existing spec scenario, prose chapter or runner file changes apart from spec/check.sh and spec/README.md (decision: D5, round 1) (evidence: spec/check.sh; spec/features/01-routing.feature; spec/features/02-representations.feature; spec/features/03-sponsorship.feature; spec/spec.test.mjs) (source: request)
- Take Quint from its official package at an exact pinned version, so sh spec/check.sh needs no globally installed Quint; a pinned devDependency with its lockfile entries and a pinned fetch by the check itself are both acceptable (decision: D6, round 1) (evidence: package.json; spec/README.md; spec/check.sh) (revises: D4 because The request does not say how Quint is obtained, so the earlier single method ruled out another correct one; package.json read this round declares no Quint dependency yet.) (source: request)

## Source comparison
- Addressed: `spec/quint/` with a minimal state model of the rewrite planner's transitions.
- Addressed: wiring into `spec/check.sh`, which the configured `spec` check already runs.
- Superseded: the request's statement that `spec/check.sh` and `spec/features/` are missing from optimumBA/stack-menu; both exist in this checkout and are kept.
- Superseded: the sentence in `spec/README.md` that there is no Quint model.

## Proof size
The exit status of `sh spec/check.sh` alone cannot show which Quint command ran, so the step file preloads a few lines into child Node processes that record Quint's arguments.

## Tests
- The spec check simulates the model from spec/quint/ with all three invariants: acceptance scenario "The spec check runs the model with every invariant" (scenario)
- A violated invariant fails the spec check: acceptance scenario "A violated invariant fails the spec check" (scenario)
- The existing living specification scenarios still run in sh spec/check.sh: spec/spec.test.mjs (existing)

## Feasibility
- none
