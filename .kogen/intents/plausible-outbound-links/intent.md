# Track outbound link clicks with Plausible

Slug: plausible-outbound-links
Model: not applicable — one static tracker setting with no meaningful state
Acceptance:
- .kogen/intents/plausible-outbound-links/acceptance.feature
- features/steps/plausible-outbound-links__steps.js

Plausible does not track outbound link clicks on stack.menu because `public/analytics.js` sets `outboundLinks: false`. Change it to `outboundLinks: true`.

Keep these unchanged: `fileDownloads: false`, `formSubmissions: false`, `captureOnLocalhost: false`, `autoCapturePageviews: true`, the `location.origin === 'https://stack.menu'` guard, and `transformRequest` stripping query and fragments from visited and referring URLs.

The request's checks, each of which must exit 0:

- `grep -q 'outboundLinks: true' public/analytics.js`
- `grep -q 'fileDownloads: false' public/analytics.js && grep -q 'formSubmissions: false' public/analytics.js && grep -q 'captureOnLocalhost: false' public/analytics.js && grep -q 'autoCapturePageviews: true' public/analytics.js`
- `node --check public/analytics.js`
- `npm run build`
- `./spec/check.sh`

## Decisions
- Outbound click events carry the destination address as the link states it; transformRequest stays as it is and strips query and fragments only from visited and referring URLs. (decision: D1, round 1) (constraint: Do not change transformRequest.) (evidence: public/analytics.js) (assumption: The hosted Plausible script, fetched during shaping, sends the link href as the url property and transformRequest edits only u and r; that hosted script can change. Query strings seen on outbound links in the local built pages were utm_source tags, not visitor input.) (source: request)
- Leave the privacy page text in scripts/minimal_site.py unchanged, since the request changes only the tracker setting in public/analytics.js. (decision: D2, round 1) (evidence: scripts/minimal_site.py) (assumption: Confirm whether the privacy notice should also name outbound link clicks; it currently describes Plausible as aggregate pageview analytics.) (source: request)
- Cover the change with a new repository test under tests/scenarios, which the existing npm run check already picks up. (decision: D3, round 1) (evidence: package.json) (source: request)

## Source comparison
- `outboundLinks: false` becomes `outboundLinks: true` in `public/analytics.js`: addressed by the first scenario and by the first grep in the second scenario.
- The other four settings, the origin guard and `transformRequest`: kept, and checked by the first scenario; the four settings are also checked by the second grep.
- `node --check public/analytics.js`, `npm run build` and `./spec/check.sh`: addressed by the second scenario.

## Tests
- Outbound link clicks are tracked on the production site while the other tracker settings, the origin guard and URL stripping stay as they are: add tests/scenarios/17-outbound-click-tracking.test.js, which runs public/analytics.js with stubbed browser globals and checks what it hands to Plausible (integration)

## Feasibility
- none
