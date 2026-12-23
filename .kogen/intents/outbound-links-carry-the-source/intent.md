# Tag outbound links with the stack.menu source

Slug: outbound-links-carry-the-source
Model: not applicable — the change is a stateless rewrite of published addresses
Acceptance:
- .kogen/intents/outbound-links-carry-the-source/acceptance.feature
- features/steps/outbound-links-carry-the-source__steps.js
- features/steps/outbound-links-carry-the-source__observer/observer.mjs
- features/steps/outbound-links-carry-the-source__observer/browser.mjs
- features/steps/outbound-links-carry-the-source__observer/baseline.json

Every outbound product link that stack.menu publishes carries `utm_source=stackmenu`, for sponsors and non-sponsors, so that a tool's maker can verify referral clicks in their own analytics. Today most carry no `utm_source`. Links come from the Python renderers under `scripts/`, the browser scripts `public/design/interactive.js` and `public/design/rewrite.js`, hand-written pages under `src/design/` and hand-written Markdown under `content/`.

**Which links.** Every absolute http or https link that leaves stack.menu, in built HTML, published Markdown and text, and published JSON, except the list below. Documentation, package and source-repository pages count as product links. The Markdown, text and JSON exports are included.

**Not tagged:**
- the publisher's sites: the hosts `stack.menu`, `elixir.menu`, `kogen.dev`, `optimum.ba`, `almirsarajcic.com` and `phx.tools`, and addresses under `github.com/KogenWorks`, `github.com/optimumBA`, `x.com/optimumBA` and `www.linkedin.com/company/optimum-tech-llc`
- legal pages: `www.cloudflare.com/privacypolicy/`, `plausible.io/data-policy`, `scripts.sil.org`, and licence files (a last path segment containing LICENSE)
- standards and regulators: `html.spec.whatwg.org`, `fetch.spec.whatwg.org`, `www.w3.org`, `schema.org`, `json-schema.org`, `www.sitemaps.org` and `www.ftc.gov`
- survey citations: `elixir-hub.com`
- local and example hosts: `localhost`, `127.0.0.1`, `example.com`
- addresses inside code blocks, inline code, commands and setup snippets
- addresses that identify rather than link: canonical and alternate tags, structured data, JSON `$schema`, `$id`, `@id`, `@context` and `sameAs`, script and asset sources

**Where an address is a link.**
- HTML: the target of an anchor.
- Markdown and text: a link target or a bare address in prose.
- JSON: a string that is a whole address. Addresses inside longer text or commands stay as they are.
- The `.json.md` copies that wrap JSON in a fenced block follow the JSON rule, not the code-block exception.

**The address itself.** Add only `utm_source`, with no medium, campaign or content parameter. Keep any existing query string and join with `&`. Keep the fragment, after the query. A link that already has `utm_source` stays byte for byte as it is. Visible link text does not change; where the text is the address itself, the target carries the parameter. `rel` and `target` attributes do not change.

Links the browser scripts create, text their copy actions produce (their downloads included), and links returned by the `/route` endpoint follow the same rule.

**Stays unchanged.**
- The sponsor links keep exactly what they carry today: `utm_source=stackmenu&utm_medium=sponsorship&utm_campaign=bruno_q4_stackmenu&utm_content=` followed by `homepage`, `profile` or `agent`, with `rel="sponsored"` where present.
- Recommendations, picks, rankings, sponsor labels, commands and generator data other than link addresses.
- Tests under `tests/scenarios` that compare published files with stored source data, such as `8-representations.test.js`, are updated to expect the tagged form and keep comparing everything else.
- Earlier acceptance steps in `features/steps` pin hashes of some built files and route answers from before their own change, for example `sponsors-agent-copy-and-index-link__steps.js`. No current check runs them. This change alters those bytes on purpose; do not edit them or old Intents.

## Decisions
- Every outbound product link that stack.menu publishes carries `utm_source=stackmenu`, for sponsors and non-sponsors. (source: request)
- A check decides each address from this rule alone. A new exception means a new entry in the list. (source: request)
- Every anchor in every built HTML page whose target is not excepted carries `utm_source=stackmenu` exactly once, and a link that already has `utm_source` stays byte for byte as it is. (source: request)
- The rule is about what is published: one shared rule applied to all of them, for example over the build output and in the scripts and the route handler, is enough, and stored source data may keep clean addresses. (decision: D7, round 1) (constraint: Add only `utm_source`; keep any existing query string, join with `&`, and keep the fragment after the query) (evidence: scripts/finalize.py; functions/route.js) (revises: D1 because D1 required tagging after the build and clean stored data, while the request gives post-build tagging only as an example and only allows clean stored data) (source: request)
- Apart from the added parameter every published byte stays as it is: no re-serialised JSON or HTML, no URL-library normalisation such as an added slash, and unchanged built stylesheet names. (decision: D2, round 1) (evidence: tailwind.config.mjs; src/layouts/Menu.astro) (source: request)
- Excepted hosts match the whole host name; an address under a listed path matches that path and below it at a segment boundary; the two listed legal pages match their host and path; a licence file is an address whose last path segment contains `LICENSE` in capitals. (decision: D3, round 1) (evidence: public/menu-assets/elixir-LICENSE.txt) (assumption: confirm that http://www.apache.org/licenses/ in the published Apache licence text is tagged, because its last segment is lowercase) (source: request)
- Published licence and notice copies follow the same rule as other text files, so an address in them that is not excepted carries the parameter, while the files under public/ stay unchanged. (decision: D4, round 1) (evidence: public/design/jetbrains-mono-LICENSE.txt; public/attribution/logos-NOTICE.txt) (assumption: confirm that third-party licence and notice copies may carry the parameter) (source: request)
- Where a browser script shows an address as the link text, as the research note sources in public/design/rewrite.js do, the text stays the clean address and the target carries the parameter. (decision: D5, round 1) (evidence: public/design/rewrite.js) (source: request)
- The Build updates tests/scenarios/8-representations.test.js and tests/scenarios/6-handler.test.js to expect the tagged form and keeps comparing everything else. (decision: D6, round 1) (evidence: tests/scenarios/8-representations.test.js; tests/scenarios/6-handler.test.js) (assumption: a trial tagged build failed exactly these two of the node scenario tests; the Claude agent gate was not run) (source: request)

## Source comparison
- Which links, exceptions, link positions and the address rule: addressed; restated in the prose above and exercised by all four scenarios.
- Built HTML, published Markdown, text and JSON on a fresh production build: addressed by the first scenario over every such file.
- Browser-script links, copy texts and `/route`: addressed by the third and fourth scenarios.
- Fixture with query and fragment: addressed by the second scenario.
- Removing the added parameter gives the unchanged build: addressed by the first scenario against `baseline.json`, the digests of the unchanged build recorded while shaping, because acceptance may not read Git history.
- Sponsor links, `rel="sponsored"` and other data unchanged: covered by the same byte comparison.
- Updated tests under `tests/scenarios`: addressed by D6. Earlier steps and Intents: not edited, as the request says.
- Omitted or superseded behaviour: none.

## Proof size
No existing step or test reads link positions across every published file or drives the browser scripts, so the Intent owns a small observer and a headless Chrome driver. `baseline.json` holds one digest for each published HTML, Markdown, text and JSON file and each sampled route answer of the unchanged tree.

## Tests
- Anchors and published addresses that are not excepted carry the parameter once: the first acceptance scenario (scenario)
- Nothing but the added parameter changes, sponsor links included: the byte comparison of the first acceptance scenario (scenario)
- Query, fragment, existing parameter, exceptions, identifiers, code and longer text: the second acceptance scenario (scenario)
- Route answers follow the rule: the third acceptance scenario (scenario)
- The route handler's answers keep their other contents: update tests/scenarios/6-handler.test.js (integration)
- Published files still agree with stored source data: update tests/scenarios/8-representations.test.js (integration)
- Browser links, copies and downloads follow the rule and link text stays: the fourth acceptance scenario (scenario)
- none: a record-count scenario does not apply; the rule is a local text rewrite of build output and route answers that calls no data store or external service

## Feasibility
- A trial tagging in a scratch copy passed all four scenarios, and its build matched the baseline byte for byte once the parameter was taken out. The unchanged tree fails all four at a Then step. (probe 1: exit 0, 40 s)
- Two builds of the unchanged tree, in two directories, produced identical output. (probe 2: exit 0, 25 s)
- Headless Chrome on this host starts only with `--no-sandbox`; the driver passes it and blocks every host except 127.0.0.1. (probe 3: exit 0, 2 s)
- evidence: {"id":"observer","kind":"observer","inputs":[".kogen/intents/outbound-links-carry-the-source/observer-control.mjs"],"observers":["features/steps/outbound-links-carry-the-source__observer/observer.mjs"],"checks":[{"name":"good","command":"node .kogen/intents/outbound-links-carry-the-source/observer-control.mjs good","exit":0,"output":"observer accepts\n"},{"name":"bad","command":"node .kogen/intents/outbound-links-carry-the-source/observer-control.mjs bad","exit":1,"output":"observer rejects page.html guide.md data.json\n"}]}
