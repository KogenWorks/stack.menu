# Parse Accept q values with whitespace

Slug: stack-menu-agent-accept-q-whitespace
Model: not applicable — the change is a stateless mapping from an Accept header string to a Markdown-preference boolean.
Acceptance:
- .kogen/intents/stack-menu-agent-accept-q-whitespace/acceptance.feature
- features/steps/stack-menu-agent-accept-q-whitespace__steps.js

`acceptedTypes` in `lib/agent-response.js:6-9` detects quality parameters with `part.trim().startsWith('q=')`, so an HTTP `Accept` header with whitespace around `=` (such as `q = 0`) ignores the quality value and defaults `q` to `1`. Running `node --input-type=module -e 'import {wantsMarkdown} from "./lib/agent-response.js"; console.log(wantsMarkdown("text/markdown; q = 0, text/html"));'` currently prints `true` even though `text/markdown` has quality `0`. This change makes `wantsMarkdown` read `q` parameters when optional whitespace surrounds `=`: `text/markdown; q = 0, text/html` returns `false` and `text/markdown; q = 0.9, text/html; q = 0.5` returns `true`. Negotiation for standard `q=0`, `q=0.5`, wildcards and a missing Accept header is unchanged. The fix is made in the existing parameter parsing of `acceptedTypes` with no new option, fallback or comment. Automated checks are added to the repository's scenario tests in a new file `tests/scenarios/11-accept-negotiation.test.js`, which `npm run check` already runs through its `tests/scenarios/*.test.js` glob.

## Decisions
- Quality parameters are recognised when the parameter name `q` is followed by optional whitespace and `=`, and the value after `=` is read with surrounding whitespace ignored; a parameter that is not `q` followed by `=` is still not a quality parameter, so existing behaviour for other parameters is unchanged. (evidence: lib/agent-response.js) (source: request)
- Existing out-of-range or non-numeric quality handling (treated as 0) stays as it is, with no new validation. (evidence: lib/agent-response.js) (source: request)
- The checks are a new node:test file in the existing scenario suite plus acceptance that calls `wantsMarkdown` directly with header strings, with no network, the way the existing scenario tests import library code. (decision: D3, round 1) (evidence: package.json; tests/scenarios/helpers.js; tests/scenarios/8-representations.test.js) (source: request)
- No existing test covers Accept negotiation, so the unchanged-behaviour cases (`q=0`, `q=0.5`, wildcards, missing header) are included in the same new test file rather than updating an existing one. (decision: D4, round 1) (evidence: tests/scenarios) (source: request)
- Recognise q parameters with optional whitespace around '=' by matching /^\s*q\s*=/ and reading the value after the first '='; other behaviour unchanged. (decision: D1, round 1) (constraint: No comments, fallbacks or options) (evidence: lib/agent-response.js) (assumption: Probes run in this external session (wantsMarkdown on several headers, scratch cucumber run in /tmp) are not Kogen evidence.) (source: request)
- Add tests/scenarios/11-accept-negotiation.test.js to the existing node:test scenario suite covering whitespace q=0 exclusion, non-zero ordering and unchanged standard negotiation. (decision: D2, round 1) (evidence: package.json; tests/scenarios/helpers.js; tests/scenarios/8-representations.test.js) (assumption: No existing test covers Accept negotiation.) (source: request)

## Source comparison
- `text/markdown; q = 0, text/html` returns `false`: addressed in acceptance.feature and the new scenario test. (source: request)
- `text/markdown; q = 0.9, text/html; q = 0.5` returns `true`: addressed; the added ordering case `text/markdown; q = 0.5, text/html; q = 0.9` returns `false` shows non-zero whitespace qualities are actually compared. (source: request)
- Standard `q=0`, `q=0.5`, wildcards (`*/*`, `text/*`) and a missing Accept header unchanged: addressed in acceptance.feature and the new scenario test. (source: request)
- Automated checks in stack.menu for `q = 0` exclusion and non-zero ordering: addressed by `tests/scenarios/11-accept-negotiation.test.js`. (source: request)
- No comments, fallbacks or options: honoured. (source: request)

## Tests
- Whitespace around `=` in a `q` parameter is honoured for exclusion (`q = 0`) and for non-zero ordering: new tests in tests/scenarios/11-accept-negotiation.test.js (regression)
- Standard `q=0`, `q=0.5`, wildcards and missing Accept header negotiate as before: new test in tests/scenarios/11-accept-negotiation.test.js (regression)
- Both rules through `wantsMarkdown`: acceptance.feature scenarios (scenario)

## Feasibility
- none
