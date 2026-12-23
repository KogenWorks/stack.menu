# Publish the self-hosted-first default policy

Slug: defaults-are-self-hostable
Model: not applicable — the change is static published copy with no state
Acceptance:
- .kogen/intents/defaults-are-self-hostable/acceptance.feature
- features/steps/defaults-are-self-hostable__steps.js

stack.menu states its self-hosted-first policy where people and agents read sponsorship rules: the sponsors page (`src/design/sponsors.html`), its Markdown copy, and the How recommendations and sponsorship work section of `content/agent-entry.md`, which reaches `llms.txt` and the full text bundle. The policy sentences are:

> Defaults are open-source or self-hosted tools wherever a team can reasonably run them. A paid placement for a managed service is optional, labelled Paid sponsor of stack.menu, and never replaces the default. Where self-hosting is not viable, such as payments, email relay and domain registration, any pick the guide makes is unpaid. Sponsorship never changes recommendations or rankings.

The same rule, with the label `Paid sponsor of stack.menu`, is recorded for maintainers in `menu/README.md`. No pick, alternative or ranking changes and nothing is removed or replaced.

These existing sentences stay word for word:
- `src/design/sponsors.html`: A sponsorship does not change stack recommendations or their rankings.
- `content/agent-entry.md`: Paid sponsorship has no effect on stack selection.

Picks that are still undecided stay as they are:
- Next.js durable background work: `Inngest durable workflows when required`, in `menu/inputs/research/typescript.json`.
- Sign-in for Go, FastAPI and Rust services assumes an outside identity provider without naming one.
- Object storage for Go, Rust, Next.js, Django, Python workers and FastAPI names an S3 client library without naming a storage server.
- Unpaid managed alternatives: Laravel Cloud and Forge, the WorkOS starter variant, SQS, Xcode Cloud, EAS cloud builds, managed ASGI or container hosting, managed device testing and Cloudflare Workers for an API.

## Decisions
- The sponsors page, its Markdown copy, llms.txt and the full text bundle publish these sentences verbatim: Defaults are open-source or self-hosted tools wherever a team can reasonably run them. A paid placement for a managed service is optional, labelled Paid sponsor of stack.menu, and never replaces the default. Where self-hosting is not viable, such as payments, email relay and domain registration, any pick the guide makes is unpaid. Sponsorship never changes recommendations or rankings. (decision: D1, round 1) (evidence: src/design/sponsors.html; content/agent-entry.md; scripts/build-agent-content.py; scripts/minimal_site.py) (source: request)
- On the sponsors page the sentences go under How recommendations stay independent, not in the visitor protections paragraph; in content/agent-entry.md they go in the How recommendations and sponsorship work section, which reaches llms.txt and the full text bundle. (decision: D2, round 1) (evidence: src/design/sponsors.html; content/agent-entry.md; scripts/minimal_site.py) (source: request)
- The four sentences are the only wording added to the sponsors page and to that section, so the existing independence sentences stay unchanged, the page states no price, names no new sponsor and does not say that a managed-service placement exists, and the published text does not claim that managed services appear only as labelled paid placements. (decision: D3, round 1) (evidence: src/design/sponsors.html; content/agent-entry.md) (source: request)
- menu/README.md records the same rule for maintainers with the label Paid sponsor of stack.menu: a managed service never becomes a default through payment. (decision: D4, round 1) (evidence: menu/README.md) (source: request)
- All picks, alternatives, rankings, generator commands and research snapshots under menu/ stay, including Inngest durable workflows when required in menu/inputs/research/typescript.json and the other open picks; the published recommendation and stack JSON files are byte-identical to those of the unchanged tree, no sponsor's name appears as a default tool or primary profile, and no payment or registrar pick is added. (decision: D5, round 1) (evidence: menu/inputs/research/typescript.json; menu/README.md) (source: request)
- Bruno's placement, label, wording and campaign links, the homepage Sponsored section and the reminder to consider an existing service before building or rewriting stay unchanged. (decision: D6, round 1) (evidence: src/design/sponsors.html; content/agent-entry.md) (source: request)
- The earlier acceptance step sponsors-agent-copy-and-index-link__steps.js in features/steps and its Intent are not edited: this change alters the section whose digest it pins on purpose, and no current check runs it. (decision: D7, round 1) (evidence: .kogen/project.yaml) (source: request)

## Source comparison
- Addressed: the four policy sentences on the sponsors page, its Markdown copy, `llms.txt` and the full text bundle (acceptance scenarios 1 and 2).
- Addressed: the maintainer rule in `menu/README.md` with `Paid sponsor of stack.menu` (scenario 3).
- Addressed: unchanged recommendation and stack JSON, files under `menu/`, Bruno's placement and the homepage, and no sponsor as a default (scenario 3); unchanged independence sentences and reminder (scenarios 1 and 2).
- Omitted on purpose: any change to the open picks, any payment or registrar pick, and any edit of the earlier step `sponsors-agent-copy-and-index-link__steps.js` in `features/steps`.
- Conflicting or superseded: none.

## Tests
- The sponsors page and its Markdown copies state the policy under How recommendations stay independent and otherwise read as before: defaults-are-self-hostable scenario 1 (scenario)
- llms.txt and the full text bundle state the policy in the sponsorship section, which otherwise reads as before: defaults-are-self-hostable scenario 2 (scenario)
- menu/README.md records the rule with the label while picks and placements stay unchanged: defaults-are-self-hostable scenario 3 (scenario)

## Feasibility
- none
