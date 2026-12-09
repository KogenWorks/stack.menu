# Add one make check entry point

Slug: stack-menu-make-check-entry
Model: not applicable — the change is a build-file target and one documentation sentence, with no state that evolves over time.
Acceptance:
- .kogen/intents/stack-menu-make-check-entry/acceptance.feature
- features/steps/stack-menu-make-check-entry__steps.js

The repository has no single command that runs its checks: `.kogen/project.yaml` lists them as separate entries. Add a `Makefile` at the repository root with a `check` target, declared `.PHONY`, whose recipe runs exactly these four commands, in this order:

1. `for f in functions/*.js lib/*.js public/*.js public/design/*.js scripts/*.mjs; do node --check "$f" || exit 1; done`
2. `python3 -m py_compile scripts/*.py`
3. `npm run build`
4. `STACK_MENU_CHECK_AGENT=1 npm run check`

The recipe stops at the first failing command: make runs no later command and itself exits non-zero (make's own status, not the failing command's code). In the Makefile the shell `$f` is written `$$f` so make passes it through. README.md gains a sentence telling the reader to run `make check` before a change is finished. `.kogen/project.yaml` is kept as it is; no check is added, no command is changed and no test is touched.

## Decisions
- The recipe is exactly the four commands, one recipe line each, in the order given, with no `-` or `@` prefix, no `.IGNORE`, no `make -k`; make's default stop-on-first-error gives the required behavior (constraint: `$f` written `$$f` so `make -n check` prints the first command exactly as in `.kogen/project.yaml`) (evidence: .kogen/project.yaml) (source: request)
- `check` is declared `.PHONY` so a file or directory named `check` never makes the target up to date (evidence: .kogen/project.yaml) (source: request)
- The README sentence goes in the "Local use" section after the preview paragraph and says to run `make check` before a change is finished (evidence: README.md) (assumption: the request fixes the meaning but not the exact wording or position of the README sentence; the acceptance only requires a paragraph that names `make check`, "before" and "finish") (source: request)
- Acceptance for "nothing else changes" compares the SHA-256 of `.kogen/project.yaml` with the base commit's value, so it needs no git access at run time (evidence: .kogen/project.yaml) (source: request)
- Acceptance for the stop behavior runs `make check` in a scratch directory that holds only the repository Makefile, one empty file per listed glob and logging stub programs `node` (exits 1), `python3` and `npm` placed first on PATH, so no real build runs; the exact non-zero exit value is not checked (source: request)
- The check target recipe is exactly the four listed commands in order with default stop-on-first-error and .PHONY; $f is written $$f (decision: D1, round 1) (constraint: no - or @ prefix, no .IGNORE or -k) (constraint: check declared .PHONY) (evidence: .kogen/project.yaml) (assumption: A probe in a scratch dir showed make -n check prints the four commands and make exits 2 when a stub node fails; this external session's probes are not retained by Kogen.) (source: request)
- README sentence added in Local use after the preview paragraph (decision: D2, round 1) (constraint: acceptance requires only a paragraph naming make check, before and finish) (evidence: README.md) (assumption: Exact wording and position of the README sentence are a shaper choice.) (source: request)
- Nothing-else-changes is checked by the SHA-256 of .kogen/project.yaml at the base commit (decision: D3, round 1) (constraint: no git access needed at run time) (evidence: .kogen/project.yaml) (assumption: Hash 4e0b2b46... was computed from the working tree at clean HEAD.) (source: request)

## Source comparison
- Four commands in the stated order printed by `make -n check`: addressed by scenario "`make check` runs the listed checks in order", which also checks `.PHONY` with a file named `check` present.
- Stops at the first failure with make's own non-zero status, none of the later commands run: addressed by scenario "It stops at the first failure".
- README tells the reader to run `make check` before finishing a change: addressed by scenario "The README names it".
- `.kogen/project.yaml` byte-for-byte unchanged: addressed by scenario "Nothing else changes".
- Omitted by request: new checks, changed commands and test changes.

## Tests
- `make -n check` prints the four commands in order and `check` is phony: scenario "`make check` runs the listed checks in order" (scenario)
- A failing first command stops the run with a non-zero make exit and no later command: scenario "It stops at the first failure" (scenario)
- README names `make check` before finishing a change: scenario "The README names it" (scenario)
- `.kogen/project.yaml` is unchanged: scenario "Nothing else changes" (regression)

## Feasibility
- none
