# Editorial independence and sponsorship boundaries

Self-hosted-first defaults, disclosed optional sponsor placements, and clean generator commands.

**SPON-1 — Self-hosted-first and editorial independence policy.** Built `dist/sponsors/index.html`, `dist/sponsors.md`, `dist/agent-content/sponsors.md`, `dist/llms.txt`, and `dist/llms-full.txt` publish the self-hosted-first policy sentences (defaults are open-source or self-hosted where viable, paid placements are optional and labelled `Paid sponsor of stack.menu`, and sponsorship never changes recommendations or rankings), and no task default or override primary names any active sponsor discovered from the built site.

**SPON-2 — Agent-readable sponsorship page and index separation.** `dist/agent-content/sponsors.md` keeps visitor protections in the offer section, omits pricing figures and analytics vendor names (`Plausible`, `Cloudflare`), and uses the verified `content/contact.json` contact email. `dist/llms.txt` links `/sponsors/` only outside its recommendation instructions section.

**SPON-3 — Sponsor campaign attribution and clean generator commands.** Every sponsored placement URL across `dist/` (discovered from `dist/sponsors/*`, `data-sponsor`, `rel="sponsored"`, and `utm_medium=sponsorship`) carries campaign parameters (`utm_source=stackmenu`, `utm_medium=sponsorship`, `utm_campaign=`) matching its placement (`homepage`, `profile`, or `agent`), HTML sponsor anchors carry `rel="sponsored"`, and generator commands in `menu/generators/*.json` carry no `utm_` tracking parameters and only the `{{app}}` placeholder.
