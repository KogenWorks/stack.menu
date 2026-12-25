# Stack Menu specification

Behavioral specification for Stack Menu (`https://stack.menu`), covering what the static site, structured context router, agent content negotiation, outbound-link attribution, and sponsorship independence contract promise to visitors and coding agents today.

## Structure

```text
spec/
  README.md
  prose/
    01-routing.md          ROUT-1..ROUT-7
    02-representations.md  REPR-1..REPR-5
    03-sponsorship.md      SPON-1..SPON-3
  features/
    01-routing.feature
    02-representations.feature
    03-sponsorship.feature
  lib/
    gherkin.mjs
  ensure-build.mjs
  steps.mjs
  spec.test.mjs
  check.sh
```

## Running the specification

```sh
sh spec/check.sh
```

`spec/check.sh` rebuilds `dist/` when `dist/index.html` or `.generated/build-digest.json` is missing, or when any build input (including `package.json`) is newer than `.generated/build-digest.json` (`SPEC_REBUILD=1` forces a rebuild), and runs `node --test spec/spec.test.mjs` using Node's built-in test runner with no added packages. It verifies:

1. Prose requirement IDs (`**ID — Title.**`) are unique and every ID referenced in prose or this README is defined.
2. Every Gherkin scenario parses cleanly, has at least one `Then` step, carries valid `@ID` requirement tags, and covers every prose requirement.
3. Every step matches exactly one step definition in `spec/steps.mjs` and no step definition is unused.
4. Every Gherkin scenario passes against the real built `dist/` files, `lib/` routing/negotiation/tagging modules, and `functions/` Cloudflare Pages handlers.

## Why there is no Quint model

Stack Menu is a static Astro site paired with stateless deterministic Cloudflare Pages Functions (`functions/_middleware.js` and `functions/route.js`). Every request is a pure evaluation of the request fields against static catalogue data with no server-side persistence, sessions, locks, cookies, or multi-step protocol transitions whose invariants require a Quint model.

## Scope limits

These offline checks do not test live Cloudflare Pages delivery, browser DOM/viewport layout, live model sessions (`npm run check:agent`), or executing third-party starter templates outside the repository.
