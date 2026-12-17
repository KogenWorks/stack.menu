# Map nested index pages to directory Markdown

Slug: stack-menu-agent-response-index-v2
Model: not applicable — the change is a stateless mapping from a request path to a Markdown asset path.
Acceptance:
- .kogen/intents/stack-menu-agent-response-index-v2/acceptance.feature
- features/steps/stack-menu-agent-response-index-v2__steps.js

`agentContent` in `lib/agent-response.js:53` computes `markdownPath` with `path.replace(/\.html$/, '') + '.md'`, so a request for a nested directory index path such as `/stacks/go-cli/index.html` advertises and fetches `/agent-content/stacks/go-cli/index.md` instead of `/agent-content/stacks/go-cli.md` (`scripts/build-agent-content.py:64`), resulting in a 503 response. Reproduced on HEAD with Node importing `lib/agent-response.js` on `https://stack.menu/stacks/go-cli/index.html` with `Accept: text/markdown`: `fetched: [ '/agent-content/stacks/go-cli/index.md' ]` and `Link: <https://stack.menu/agent-content/stacks/go-cli/index.md>; rel="alternate"; type="text/markdown"`. Prior item `0194c5aa` (`33ded536`, `f83f1cee`) passed all 45 JS scenario tests and failed only in `scenario-checks` during a Claude seat limit (`FAIL Bruno control (guide 1): Claude Code did not return a successful answer. Check authentication and model access.`); that failure is unrelated to this path mapping.

This change maps a nested `.../index.html` path to its directory Markdown asset: `/stacks/go-cli/index.html` advertises and fetches `/agent-content/stacks/go-cli.md`, and `/about/index.html` advertises and fetches `/agent-content/about.md`. Root paths `/`, `///` and `/index.html` keep advertising and fetching `/agent-content/index.md`. Non-index `.html` paths such as `/about.html` and directory paths such as `/about/` keep advertising and fetching `/agent-content/about.md`. The existing scenario test `tests/scenarios/12-agent-content-negotiation.test.js` is extended to cover nested `.../index.html`, root `/index.html` and non-index `.html` paths. No comments, fallbacks or options are added and nothing else changes.

## Decisions
- Remove a trailing whole index.html segment from the normalised request path in agentContent so one markdownPath feeds both the Link alternate and the asset fetch. (decision: D1, round 1) (constraint: No comments, fallbacks or options) (evidence: lib/agent-response.js; scripts/build-agent-content.py) (assumption: A local scratch node run (outside Kogen) showed the correct overlay passes the extended node:test file and each wrong overlay fails it; this is not Kogen evidence.) (source: request)
- The segment removal applies only to a whole `index.html` segment (start of path or after `/`), so a name such as `/myindex.html` keeps mapping to `/agent-content/myindex.md`, and a path that becomes empty (`/index.html`) takes the existing root branch `/agent-content/index.md`. (evidence: lib/agent-response.js) (source: request)
- Existing behavior for `/`, `//`, `///`, `/about.html` and `/about/` is unchanged and stays covered. (evidence: tests/scenarios/12-agent-content-negotiation.test.js) (source: request)
- The checks extend the existing node:test file `tests/scenarios/12-agent-content-negotiation.test.js`, which already exercises `agentContent` with a stubbed `next` and `ASSETS.fetch`: `/index.html` is added to its root-path loop and a new test covers nested `index.html` paths; non-index `.html` and directory paths are already covered by its existing test and stay. Acceptance calls `agentContent` directly with the same kind of stub, with no network. (evidence: tests/scenarios/12-agent-content-negotiation.test.js; package.json) (source: request)

## Source comparison
- Nested `/stacks/go-cli/index.html` and `/about/index.html` advertise and fetch `/agent-content/stacks/go-cli.md` and `/agent-content/about.md`: addressed in acceptance.feature and the scenario test. (source: request)
- Root paths `/`, `///` and `/index.html` keep `/agent-content/index.md`: addressed in acceptance.feature and the scenario test. (source: request)
- Non-index `/about.html` and directory `/about/` keep `/agent-content/about.md`: addressed in acceptance.feature and the existing scenario test. (source: request)
- Scenario test coverage for nested index, root `/index.html` and non-index `.html` paths: addressed by `tests/scenarios/12-agent-content-negotiation.test.js`. (source: request)
- Prior item `0194c5aa` (`33ded536`, `f83f1cee`) and its `scenario-checks` seat-limit failure: background only, not a behavior of this change and not reproduced by acceptance. (source: request)
- No comments, fallbacks, options or extra behavior: honoured. (source: request)

## Tests
- A nested `.../index.html` path advertises and fetches the directory Markdown asset: new test in tests/scenarios/12-agent-content-negotiation.test.js (regression)
- Root `/index.html` keeps `/agent-content/index.md` like `/`, `//` and `///`: extend the root-path test in tests/scenarios/12-agent-content-negotiation.test.js (regression)
- Non-index `.html` and directory paths keep their Markdown mapping: existing non-root test in tests/scenarios/12-agent-content-negotiation.test.js (existing)
- All three path groups through `agentContent` with both HTML and Markdown Accept headers: acceptance.feature scenarios (scenario)

## Feasibility
- none
