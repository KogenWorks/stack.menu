# Make every stack work without a paid product

Slug: stacks-need-no-paid-product
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### Make every stack work without a paid product

Slug: stacks-need-no-paid-product

Repository: KogenWorks/stack.menu.

### Problem
The rule for Stack Menu is that every stack uses free software a team can run itself, with no vendor lock-in. Paid or hosted-only products are named only when they are sponsors, marked and optional. Today, on main:
- The API recommendations offer "TypeScript API on Cloudflare Workers", which runs only on Cloudflare.
- The Astro stack lists Cloudflare, Netlify and Vercel adapters.
- Object storage defaults are the AWS S3 client libraries, with no storage server a team can run.
- The Rust service stack picks Restate for durable work. Its licence (Business Source License 1.1) is not open source.
- The Next.js stack picks Inngest for durable work. Its server licence (SSPL) is not open source.
- Expo offers EAS cloud builds; the Elixir material mentions paid Oban Pro.
- The sponsors page example names EasyPost, which is no sponsor.
- Laravel Cloud, Forge, the WorkOS starter, SQS, Xcode Cloud and managed hosting or device testing are offered as options.
- Container advice says "Docker" without saying that the free engine is enough.
- Nothing stops the next guide from adding such a product.

### Need
A person reading any stack, guide, recommendation or migration page, and an agent reading llms.txt, the JSON and Markdown files or the routing answer, gets the same result: every suggested product is free software they can run themselves.
- Cloudflare route: replaced by "Hono on a Node server you run" (Hono and its Node adapter are MIT). It says what that costs compared with a hosted edge platform: the team runs, updates and scales the server, it runs where the team puts it rather than worldwide, and storage, queues and background work are services the team runs.
- Astro request-time rendering: the Node adapter on the team's own server.
- Object storage: local disk, or a self-run S3-compatible store such as SeaweedFS (Apache 2.0). The S3 client library may stay as the way to talk to it.
- Rust durable work: none by default; a job record in PostgreSQL, or Temporal (server MIT), saying that its Rust SDK still has parts marked experimental. Next.js durable work: Temporal in place of Inngest.
- Expo: local builds. Oban: the free Oban only.
- Containers: the free Docker Engine or Podman; Docker Desktop is never required.
- The sponsors page example speaks of the carrier's tracking API instead of EasyPost.
- The other managed options go. Where a company is unavoidable (payments, email relay, domains, a server to rent, app store accounts, sign-in run by someone else), the text says how to choose one and names none. Apple and Google Play are named only as the platforms an app is published to.
- The published sponsorship rule says the same, replacing the sentence that lets the guide make an unpaid pick in those areas.
- A sponsor may be named, marked "Paid sponsor of stack.menu", optional and never the default. Bruno stays as it is.
- Text about a product someone already uses, for example in a rewrite or migration, may still name it, as something they have and not something to adopt.
- The repository's check fails, naming the product and the file, when a stack or guide suggests a paid or hosted-only product that is no sponsor. A newly suggested product that the repository has not recorded as free (with its licence) or as a sponsor also fails, so a new name cannot slip in. The check covers what is published (pages, Markdown, JSON, llms.txt, full text bundle, routing answers). A product is a default, alternative, adapter or service the text suggests; libraries and clients that only talk to it count as free by their own licence. A mention of something the reader already has passes only when the repository records that mention as such. Where the record and these lists live is the builder's choice.

Files of earlier, finished changes that quote the old wording stay as they are; they are history.

The Cloudflare route has no page of its own, so no redirect or note about the old choice is wanted. The hosting of stack.menu itself is not part of this request.

### Acceptance
1. The API recommendations show Hono on a self-run Node server with its tradeoffs, and no Cloudflare Workers route.
2. No stack, guide or agent file suggests adopting Cloudflare, Vercel, Netlify, AWS S3 hosting, Restate, Inngest, EAS, Oban Pro, Laravel Cloud, Forge, WorkOS, SQS, Xcode Cloud, EasyPost or a managed hosting or device-testing service.
3. Object storage, durable work and containers name the free choices above.
4. Unavoidable-company areas explain how to choose and name no company.
5. The sponsorship rule on the sponsors page, its Markdown copy, llms.txt, the full text bundle and the maintainer README matches.
6. Bruno's placement, label and links are as before.
7. Adding a paid or unrecorded product to a stack makes the repository's check fail with its name; adding a marked, optional sponsor does not.
