# Declare FastAPI scaffold run readiness

Slug: fastapi-signal-server-ready
Model: not applicable — this adds one static data field to a generator record; there is no evolving state.
Acceptance:
- .kogen/intents/fastapi-signal-server-ready/acceptance.feature
- features/steps/fastapi-signal-server-ready__steps.js

The fourth command of the first python-fastapi starting point (`uv run fastapi dev --host 127.0.0.1`) launches a development server that never exits, so a caller waits for it forever. This change declares, with the existing `run_ready` convention already used by `menu/generators/go-service.json`, how a supporting generator recognises that the server is ready.

In `menu/generators/python-fastapi.json`, `starting_points[0]` gets the sibling field `run_ready` with exactly `{"url":"http://127.0.0.1:8000/","body":"{\"message\":\"Hello World\"}"}`: the body is the 25 characters `{"message":"Hello World"}` with no trailing newline. The URL is the loopback address that the fourth command serves: `--host 127.0.0.1` with the FastAPI CLI default port 8000 (the command has no port override). All four command strings of that starting point, their order, every other starting point, the follow-up generators and every other piece of metadata of the profile stay byte for byte as they are. The only other profile that declares `run_ready` stays the Go service one; no other profile or starting point is marked.

A new offline regression reads the maintained recipe and verifies the URL, the exact body and the corresponding run command, and checks that the generator JSON delivered by the existing site build (`dist/generators/python-fastapi.json` and the python-fastapi entry of `dist/generators.json`) carries the declaration intact. The build copies the source file unchanged, so the served recipe stays consistent with the source. Setup, timeouts, unrelated profiles and the global checks are unchanged. No comments, fallbacks or options are added.

## Decisions
- `run_ready` is a sibling field of `commands` on `starting_points[0]` of `menu/generators/python-fastapi.json` with exactly the keys `url` and `body`, the values `http://127.0.0.1:8000/` and `{"message":"Hello World"}` without a trailing newline; it follows the shape and inline formatting of the existing go-service declaration. (decision: D1, round 1) (constraint: Exact response body {"message":"Hello World"} with no trailing newline) (constraint: Use the existing go-service readiness convention) (evidence: menu/generators/python-fastapi.json; menu/generators/go-service.json) (source: request)
- All four command strings and their order, the other starting points, the follow-up generators and all other metadata of the python-fastapi profile are unchanged byte for byte; the regression compares the commands and a digest of the profile without `run_ready`. (decision: D2, round 1) (constraint: Preserve all four commands and other starting points) (evidence: menu/generators/python-fastapi.json; tests/scenarios/10-generator-commands.test.js) (source: request)
- The declared URL is checked against the maintained fourth command offline: it must be a `fastapi dev` command with `--host` equal to the URL host and no `--port`/`-p` override, and the URL port must be 8000, the FastAPI CLI default for `fastapi dev`; nothing is executed because uvx and FastAPI are not available offline. (decision: D3, round 1) (constraint: Offline; verify the URL, exact body and corresponding run command from the maintained recipe) (evidence: menu/generators/python-fastapi.json) (assumption: the FastAPI CLI default port for `fastapi dev` is 8000 and the scaffold's root endpoint answers {"message":"Hello World"}, as the request states; neither was executed here because fastapi and uv are not installed in the shaping environment.) (source: request)
- Only `starting_points[0]` of python-fastapi is newly marked; the existing go-service declaration is the only other `run_ready` in `menu/generators`, and the regression scans every generator JSON for it. (decision: D4, round 1) (constraint: Leave unrelated profiles unchanged) (evidence: menu/generators/go-service.json; menu/generators/python-fastapi.json) (source: request)
- The generated recipe served to Setup is the site build's `dist/generators/python-fastapi.json` and the python-fastapi profile in `dist/generators.json`; the check runs the project's own build script in a disposable copy and compares them with the source, so no build-script change is required. (decision: D5, round 1) (constraint: Keep the generated recipe served to Setup consistent with the source) (evidence: scripts/build-menu.py; features/steps/go-service-declare-generator-readiness__steps.js) (source: request)
- The README already describes `run_ready`; it is not edited, and Setup, timeouts, evidence labels and global checks are untouched. Each new step registers with `{timeout: -1}` like the go-service steps. (decision: D6, round 1) (constraint: Leave Setup, timeouts, unrelated profiles and global checks unchanged) (evidence: menu/generators/README.md; features/steps/go-service-declare-generator-readiness__steps.js) (source: request)

## Source comparison
- Addressed: `run_ready` with `http://127.0.0.1:8000/` and the exact body `{"message":"Hello World"}` on `starting_points[0]` of `menu/generators/python-fastapi.json` (scenario "FastAPI declares run_ready").
- Addressed: the corresponding run command is `(cd {{app}} && uv run fastapi dev --host 127.0.0.1)` (scenario "Declaration matches the development server command").
- Addressed: all four commands and the other starting points preserved (scenario "Existing FastAPI commands and metadata are preserved"); unrelated profiles and starting points unmarked (scenario "Only the first FastAPI starting point is newly marked").
- Addressed: the recipe served by the site build is consistent with the source (scenario "The site build delivers the declaration").
- Omitted intentionally: any reader of `run_ready` in Setup, timeouts, README edits, global checks and any live uv/FastAPI execution.

## Tests
- FastAPI first starting point declares run_ready with the exact URL and body: read `menu/generators/python-fastapi.json` (regression)
- The declared URL corresponds to the fourth run command: parse the command's host and port from the maintained recipe (regression)
- The four commands and the rest of the profile are unchanged: compare the commands and a digest of the profile without run_ready (regression)
- Only the first python-fastapi starting point is newly marked and go-service keeps its declaration: scan every generator JSON (regression)
- The site build delivers the declaration intact: run the project build in a disposable copy and read the delivered JSON (integration)
- Existing generator command checks keep passing: `tests/scenarios/10-generator-commands.test.js` and the configured project checks (existing)

## Feasibility
- none
