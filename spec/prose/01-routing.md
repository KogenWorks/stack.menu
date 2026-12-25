# Routing Specification

## ROUT-1: Task defaults, overrides, aliases, and conflicts

Choosing a stack for a named task resolves to that task's curated primary profile. Ecosystem and mobile platform preferences narrow the task to its reviewed override primary when defined. Legacy use-case aliases resolve to their neutral task ID with their implied preference recorded in `recommendation.constraints`, and supplying a conflicting preference alongside an alias is rejected with an error.

## ROUT-2: Hard constraints and web-only UI filtering

Hard constraints (`static_only` and `offline_edits`) filter incompatible profiles out of `candidates` while preserving the task's `recommendation.primary` with `feasible: false` and an explicit conflict nudge rather than silently substituting another profile. The `ui` field filters candidates only when `component` is explicitly `web`; requests for other components or without `component` are unaffected by `ui`.

## ROUT-3: Recommendation roles in catalogue order

When `goal` is `choose` with a resolved task, every feasible candidate in `candidates` receives a `recommendation_role` of `primary`, `alternative`, or `null` while preserving catalogue order from `selection-index.json` without re-ranking candidates.

## ROUT-4: Chosen-stack preservation under conflicting hints

When `goal` is `build` with an explicit `existing_stack` from the curated catalogue, the router preserves that profile as the sole candidate, omits `recommendation`, and opens `nudges` with the preservation directive even when conflicting `use_case`, `ecosystem`, or `component` hints are also supplied.

## ROUT-5: Migration role checks, rewrite sources, and unlisted sources

When `goal` is `migrate`:
- Matching `existing_stack` and `target_stack` asks about installed-version changes rather than proposing a profile replacement.
- Role mismatches between source and target report missing roles and clarifying questions while keeping both source and target guides and records in `resources`.
- Curated rewrite sources (such as WordPress) are accepted as `existing_stack` with `existing_source` metadata and rejected as `target_stack`.
- Unlisted sources set `existing_source.unknown_source: true`, emit research questions, return no candidates, and never substitute a curated stack guide by language.

## ROUT-6: Uncurated desktop guidance

Choosing for `component: "desktop"` or `use_case: "desktop-app"` returns an uncurated research lead (`curated: false`, `feasible: null`), its consequential clarifying question, coverage-gap guidance, conditional alternatives, and zero substituted curated candidates.

## ROUT-7: Route HTTP endpoint status codes, HEAD parity, and outbound link tagging

The `/route` handler returns `400` for unknown, invalid, or repeated fields and invalid JSON, `405` with `Allow: GET, HEAD, POST` for unsupported methods, `413` for bodies exceeding 16 KiB, and `415` for non-JSON POST requests. Valid `GET` queries match `routeContext` after stripping outbound `utm_source=stackmenu` tags while tagging outbound `url` values, and `HEAD` mirrors `GET` status and headers with an empty body.
