# Correct bsqlite description in Blood guide

Slug: fix-blood-bsqlite-description
Model: not applicable — the change corrects static page copy and has no state
Acceptance:
- .kogen/intents/fix-blood-bsqlite-description/acceptance.feature
- features/steps/fix-blood-bsqlite-description__steps.js

The Blood guide overstates `bsqlite` as a SQLite implementation. In `src/design/blood.html`, describe `bsqlite` as a partial SQLite 3 reader, transaction engine and WAL writer written in Blood, not as SQLite or a full implementation. Only the note in parentheses after `<code>bsqlite</code>` changes.

Change nothing else on `/blood/` or other pages. Do not modify `.kogen/project.yaml`, `package.json`, `package-lock.json`, `lib/outbound-links.js`, `spec/`, or earlier Intents under `.kogen/intents/`.

## Decisions
- The Blood guide describes `bsqlite` as a partial SQLite 3 reader, transaction engine and WAL writer written in Blood, by replacing only the note after `bsqlite` in `src/design/blood.html`; the HTML page and both Markdown files are built from that source (decision: D1, round 1) (evidence: src/design/blood.html; scripts/design_site.py; scripts/build-agent-content.py) (source: request)
- Change nothing else on `/blood/` or other pages; keep all existing checks passing, namely `sh spec/check.sh` and `npm run check` (decision: D2, round 1) (evidence: package.json; spec/check.sh) (source: request)
- The existing Blood guide test also requires the new description and refuses the old one (decision: D3, round 1) (evidence: tests/scenarios/15-blood-guide.test.js) (source: request)

## Source comparison
- Addressed: the problem reported on `KogenWorks/stack.menu` `main` at `48edcc81`, where `src/design/blood.html` line 57 reads `Database and storage packages include <code>sql</code>, <code>bsqlite</code> (a SQLite implementation written in Blood), <code>pg</code>, <code>redis</code>, and <code>kv</code>.`
- Addressed: request acceptance 1, `npm run build && python3 -c "import pathlib; t=pathlib.Path('dist/blood.md').read_text(); assert 'partial SQLite 3 reader, transaction engine and WAL writer written in Blood' in t; assert 'a SQLite implementation written in Blood' not in t"`, by the first scenario. It fails today because `dist/blood.md` says `a SQLite implementation written in Blood`.
- Addressed: request acceptance 2, `npm run build && grep -q 'partial SQLite 3 reader, transaction engine and WAL writer written in Blood' dist/blood/index.html && grep -q 'partial SQLite 3 reader, transaction engine and WAL writer written in Blood' dist/agent-content/blood.md`, by the second scenario.
- Addressed: nothing else on the Blood guide source changes, by the last step of the second scenario. `sh spec/check.sh` and `npm run check` stay covered by the configured project checks.

## Tests
- The Blood guide describes `bsqlite` as a partial SQLite 3 reader, transaction engine and WAL writer, not as a SQLite implementation: tests/scenarios/15-blood-guide.test.js (regression)

## Feasibility
- none
