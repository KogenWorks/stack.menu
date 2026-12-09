# Make the agent check wait out a slow preview start

Slug: agent-check-preview-startup-retry
Model: not applicable — the change is a stateless retry rule in a script's startup wait with no meaningful state
Acceptance:
- .kogen/intents/agent-check-preview-startup-retry/acceptance.feature
- features/steps/agent-check-preview-startup-retry__steps.js
- features/steps/agent-check-preview-startup-retry__driver/driver.py

In scripts/check-agent-recommendations.py, the `preview` context manager starts `node scripts/preview.mjs` on a free port and polls `/llms.txt` for about ten seconds, retrying only on `urllib.error.URLError`. A connection that is reset, closed without a response or timed out is raised by the socket layer as an `OSError` that is not a `URLError`, so it escapes the retry and aborts the whole agent check before any Claude session starts.

After this change the readiness wait retries on any connection-level `OSError` and allows a startup of at least 30 seconds before giving up with the existing "did not serve llms.txt" error. A preview process that exits during startup still fails at once with the existing error "The Stack Menu preview exited during startup." Nothing else changes: no setting, no new message, no change to the per-attempt one-second request timeout or the quarter-second pause between attempts.

## Decisions
- The readiness loop catches `OSError` instead of `URLError` (`URLError` is itself an `OSError`, so the old retries are kept), which covers reset, closed-without-response and timed-out connections. (decision: D1, round 1) (evidence: scripts/check-agent-recommendations.py) (assumption: Observed in a scratch copy outside the checkout with a stub preview that closes the first connection: the old code raised ConnectionResetError, the OSError form retried; Kogen's readiness is the authoritative run.) (source: request)
- The wait allows at least 30 seconds by raising the attempt count from 40 to 120, keeping the existing quarter-second pause so 120 attempts always span at least 30 seconds; the limit is a fixed constant, not a setting. (decision: D2, round 1) (constraint: at least 30 seconds before giving up) (evidence: scripts/check-agent-recommendations.py) (source: request)
- A preview that exits during startup still fails at once: the existing `server.poll()` check at the top of each attempt stays and raises the existing startup-exit RuntimeError, so the retry never swallows an exit. (decision: D3, round 1) (constraint: a preview that exits during startup must still fail at once with the existing startup error) (evidence: scripts/check-agent-recommendations.py) (source: request)
- Acceptance puts a stub `node` executable first on PATH inside a Python driver that imports the real script and enters the real `preview()`; the stub is a shell wrapper that runs the acceptance runner's own node on a small stub server, so no build or real preview is needed. (decision: D4, round 1) (evidence: scripts/check-agent-recommendations.py; features/steps/agent-check-survive-session-failures__steps.js; features/steps/agent-check-survive-session-failures__driver/driver.py; scripts/preview.mjs) (assumption: Stub behavior was probed in a scratch copy with Python 3.14.4 and Node 24; Kogen's readiness is the authoritative run.) (source: request)

## Source comparison
- A dropped first connection is retried: addressed by Scenario 1 (stub closes the first connection without a response, entry returns the origin URL). (source: request)
- A slow preview start is waited out: addressed by Scenario 2 (stub listens 15 seconds after launch, entry succeeds after roughly 15 seconds). (source: request)
- A preview that exits at startup fails fast: addressed by Scenario 3 (stub exits with status 3, the startup-exit error is raised in under 5 seconds). This behavior is kept, so Scenario 3 already passes on the unchanged tree and guards against a wrong implementation that swallows the exit. (source: request)
- Nothing is omitted, conflicting or superseded; no path is retired.

## Tests
- A dropped first connection is retried through the real `preview()` entry point: Scenario 1 (scenario)
- A startup of 15 seconds is waited out: Scenario 2 (scenario)
- A preview that exits during startup fails at once with the startup-exit error: Scenario 3 (scenario)

## Feasibility
- none
