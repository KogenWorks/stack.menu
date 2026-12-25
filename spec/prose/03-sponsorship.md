# Sponsorship Specification

## SPON-1: Self-hosted-first independence policy and sponsor-free defaults

Published sponsorship and agent entry pages (`dist/sponsors/index.html`, `dist/sponsors.md`, `dist/agent-content/sponsors.md`, `dist/llms.txt`, and `dist/llms-full.txt`) state the self-hosted-first editorial independence policy. No task default or override primary in `menu/recommendations.json` or `dist/recommendations.json` names any active sponsor discovered from the built site.

## SPON-2: Agent sponsorship page protections, contact, exclusions, and index separation

The agent-readable sponsorship copies (`dist/sponsors.md` and `dist/agent-content/sponsors.md`) retain the visitor protections paragraph, link only to the verified product contact email from `content/contact.json` as the sole inquiry destination, omit pricing figures, traffic claims, and analytics vendor or dashboard names, and `dist/llms.txt` links `/sponsors/` only in its public site resources section separate from recommendation instructions.

## SPON-3: Sponsored placement attribution and clean generator commands

Every sponsored placement link discovered across the built homepage, sponsor profile pages, and agent API notes carries `utm_source=stackmenu`, `utm_medium=sponsorship`, a nonempty `utm_campaign`, and a `utm_content` matching its placement (`homepage`, `profile`, or `agent`), with `rel="sponsored"` on HTML anchors. All generator commands under `dist/generators.json` and `menu/generators/*.json` remain free of `utm_` parameters and use only the `{{app}}` placeholder.
