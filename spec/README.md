# Living Specification

This directory holds the zero-dependency living behavioral specification for Stack Menu, executed on every build by `sh spec/check.sh` via the built-in Node test runner.

## Layout

- `spec/prose/` — Behavioral requirements by domain:
  - `spec/prose/01-routing.md` (`ROUT-1` through `ROUT-7`)
  - `spec/prose/02-representations.md` (`REPR-1` through `REPR-5`)
  - `spec/prose/03-sponsorship.md` (`SPON-1` through `SPON-3`)
- `spec/features/` — Executable Gherkin scenarios tagged with requirement IDs:
  - `spec/features/01-routing.feature`
  - `spec/features/02-representations.feature`
  - `spec/features/03-sponsorship.feature`
- `spec/check.sh` — Entry point that ensures `dist/` is fresh and runs the specification suite.
- `spec/ensure-build.mjs` — Rebuilds `dist/` when `dist/index.html` or `.generated/build-digest.json` is missing or when any build input is newer than `.generated/build-digest.json`.
- `spec/lib/gherkin.mjs` — Zero-dependency Gherkin and prose requirement ID parser.
- `spec/steps.mjs` — Offline step bindings exercising real built outputs, libraries, and request handlers.
- `spec/spec.test.mjs` — Traceability checks (unique prose IDs, complete tag coverage, unique step matches, zero unused steps) and all 15 Gherkin scenarios.

## Formal model

There is no Quint model for this repository: Stack Menu is a static site with stateless request routing and content negotiation and no server-side state machine or multi-step protocol.
