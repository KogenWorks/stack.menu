# Make routing HEAD answers match GET status

Slug: route-head-mirrors-get-status
Model: not applicable — the change is a stateless mapping from a request's method and query string to a status and headers.
Acceptance:
- .kogen/intents/route-head-mirrors-get-status/acceptance.feature
- features/steps/route-head-mirrors-get-status__steps.js

The routing endpoint in `functions/route.js` currently answers every HEAD request with 200 and the JSON headers before it looks at the query string, while GET validates the query through `lib/router.js` and answers 400 for an invalid or conflicting query. This change makes HEAD with a query string validated exactly as GET is, using the same field checks, duplicate-field check and router errors, so that HEAD returns the same status and the same headers as the same GET request, with no body. HEAD without a query string keeps returning 200 with no body. POST, GET and the 405 handling are unchanged, and `content/routing.md` ("HEAD returns headers without a body") stays accurate and is not edited. The HEAD test is added to `tests/scenarios/6-handler.test.js`.

## Decisions
- HEAD is answered by running the same handling GET uses and returning only its status and headers with a null body, so no second copy of the field checks, duplicate-field check or router call exists. (decision: D1, round 1) (evidence: functions/route.js; lib/router.js) (source: request)
- HEAD with a query string returns the same status and the same headers as GET for that query, and HEAD without a query string returns 200, and every HEAD answer has no body. (decision: D2, round 1) (evidence: functions/route.js) (source: request)
- content/routing.md is left unchanged because its HEAD sentence remains true. (decision: D3, round 1) (evidence: content/routing.md) (source: request)
- Acceptance imports the handler from `functions/route.js` and sends Request objects with no network, the way the existing scenario tests do. (decision: D4, round 1) (evidence: tests/scenarios/helpers.js; tests/scenarios/6-handler.test.js) (source: request)

## Source comparison
- Unknown field `?bogus=1`, bad enum `?goal=nonsense`, repeated field `?goal=choose&goal=build`, router conflict `?use_case=content-site&component=ios`: addressed as HEAD 400, empty body, same headers as GET; acceptance.feature scenarios 1, 2, 3 and 4. (source: request)
- Valid `?goal=choose&use_case=content-site` and no query string: HEAD stays 200 with no body; scenario 2. (source: request)
- `content/routing.md` HEAD statement: kept accurate, unchanged. (source: request)
- HEAD test in `tests/scenarios/6-handler.test.js`: addressed in Tests. (source: request)

## Tests
- HEAD with an invalid, repeated or router-conflicting query returns GET's 400 and headers with no body; valid and empty queries return 200 with no body: a new HEAD test in tests/scenarios/6-handler.test.js (existing node:test scenario file, run by `npm run check`) (scenario)
- HEAD endpoint behavior through the handler for the four named queries: acceptance.feature scenarios (scenario)

## Feasibility
- none
