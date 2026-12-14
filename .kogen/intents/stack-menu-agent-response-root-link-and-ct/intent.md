# Match agentContent types and root paths

Slug: stack-menu-agent-response-root-link-and-ct
Model: not applicable — the change is a stateless mapping from a request URL and response headers to a negotiated response.
Acceptance:
- .kogen/intents/stack-menu-agent-response-root-link-and-ct/acceptance.feature
- features/steps/stack-menu-agent-response-root-link-and-ct__steps.js

`agentContent` in `lib/agent-response.js:45,52,70,73` decides whether a response is an HTML page with `.includes('text/html')` and whether the fetched asset is Markdown with `.includes('text/markdown')`, both case-sensitive, so `Content-Type: Text/HTML; charset=utf-8` is returned as `Text/HTML; charset=utf-8` instead of negotiating Markdown. It also computes the `Link` alternate path from the raw pathname and the fetched asset path from a separately normalized pathname. Running `node --input-type=module` against `lib/agent-response.js` with `Request('https://stack.menu///', {headers:{Accept:'text/markdown'}})` returned `Link: <https://stack.menu/agent-content.md>; ...` while fetching `/agent-content/index.md`.

This change makes `agentContent` match `text/html` and `text/markdown` in `Content-Type` headers case-insensitively, and derive one normalized Markdown path from the request pathname that both the `Link` alternate header and the asset fetch use: multi-slash root paths such as `/`, `//` and `///` all resolve to `/agent-content/index.md`; other paths keep their current mapping. Automated tests are added in a new scenario test file `tests/scenarios/12-agent-content-negotiation.test.js` covering mixed-case `Content-Type` headers (`Text/HTML`, `Text/Markdown`) and multi-slash root paths (`///`) for both the `Link` header and the fetched Markdown content. No comments, fallbacks or options are added.

## Decisions
- Content-Type media types `text/html` (page) and `text/markdown` (asset) are matched case-insensitively by lower-casing the header value before the existing `includes` check; nothing else about the checks changes. (decision: D1, round 1) (constraint: No comments, fallbacks or options) (evidence: lib/agent-response.js) (source: request)
- The Markdown path is computed once from the request pathname (trailing slashes removed, empty result meaning root, root mapping to `/agent-content/index.md`, otherwise `/agent-content<path without .html>.md`) and reused for both the `Link` alternate and the asset fetch, so the two cannot differ. (decision: D2, round 1) (constraint: No comments, fallbacks or options) (evidence: lib/agent-response.js) (source: request)
- The checks are a new node:test file in the existing scenario suite that calls `agentContent` with a stub `next` and a stub `ASSETS.fetch`, the way existing scenario tests import library code without a network, plus acceptance that does the same. (decision: D3, round 1) (evidence: package.json; tests/scenarios/helpers.js; tests/scenarios/11-accept-negotiation.test.js; functions/_middleware.js) (source: request)

## Source comparison
- Case-insensitive `text/html` and `text/markdown` matching in `Content-Type`: addressed in acceptance.feature scenarios for mixed-case page and asset types and in the new test file. (source: request)
- Multi-slash root path `///` normalized identically for the `Link` alternate and the fetched path using `/agent-content/index.md`: addressed in acceptance.feature and the new test file. (source: request)
- Tests for `Text/HTML`, `Text/Markdown` and `///` covering `Link` and fetched Markdown content: addressed by `tests/scenarios/12-agent-content-negotiation.test.js`. (source: request)
- Every check in `.kogen/project.yaml` passes: the Build runs them; the new test file runs under the existing `tests/scenarios/*.test.js` glob of `npm run check`. (source: request)
- No comments, no fallbacks, no options, nothing beyond the outcomes: honoured. (source: request)

## Tests
- Mixed-case page and asset `Content-Type` values negotiate Markdown: new tests in tests/scenarios/12-agent-content-negotiation.test.js (regression)
- Multi-slash root paths give identical `Link` alternate and fetched asset path: new test in tests/scenarios/12-agent-content-negotiation.test.js (regression)
- Both rules through `agentContent`: acceptance.feature scenarios (scenario)

## Feasibility
- none
