import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tableObjects } from './lib/gherkin.mjs';
import { routeContext } from '../lib/router.js';
import { resolveRecommendation } from '../lib/recommendation-policy.js';
import { wantsMarkdown, agentContent } from '../lib/agent-response.js';
import { tagAddress, tagHtml, tagJson, tagMarkdown } from '../lib/outbound-links.js';
import { onRequest as routeHandler } from '../functions/route.js';
import { onRequest as siteMiddleware } from '../functions/_middleware.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readText = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const readJson = (rel) => JSON.parse(readText(rel));
const readDist = (world, rel) => fs.readFileSync(path.join(world.distDir, rel), 'utf8');
const untag = (text) => text.replace(/[?&]utm_source=stackmenu(?=["#)\s;]|$)/gm, '');
const cleanJson = (text) => JSON.parse(text, (_key, value) => (typeof value === 'string' && /^https?:\/\/\S+$/.test(value) ? untag(value) : value));

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

function routeRequest(query = '', init = {}) {
  return new Request(`https://stack.menu/route${query}`, { method: 'GET', ...init });
}

function makeAssets(distDir, forceMiss = false) {
  return {
    async fetch(req) {
      if (forceMiss) return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain' } });
      const pathname = new URL(req.url).pathname.replace(/^\/+/, '');
      const full = path.join(distDir, pathname);
      if (!fs.existsSync(full)) return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain' } });
      return new Response(fs.readFileSync(full, 'utf8'), { status: 200, headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
    },
  };
}

function discoverSponsors(distDir) {
  const slugs = new Set();
  const hosts = new Set();
  const sponsorsDir = path.join(distDir, 'sponsors');
  const addHost = (rawUrl) => {
    try {
      const host = new URL(rawUrl.replace(/&amp;/g, '&')).hostname.toLowerCase();
      if (host && host !== 'stack.menu' && !host.endsWith('.stack.menu')) hosts.add(host);
    } catch {}
  };
  if (fs.existsSync(sponsorsDir)) {
    for (const entry of fs.readdirSync(sponsorsDir, { withFileTypes: true })) {
      const pagePath = path.join(sponsorsDir, entry.name, 'index.html');
      if (entry.isDirectory() && fs.existsSync(pagePath)) {
        slugs.add(entry.name.toLowerCase());
        const html = fs.readFileSync(pagePath, 'utf8');
        const main = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html)?.[1] || html;
        for (const match of main.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"[^>]*>/gi)) addHost(match[1]);
      }
    }
  }
  const textExt = new Set(['.html', '.md', '.txt', '.json']);
  for (const full of walkFiles(distDir)) {
    if (!textExt.has(path.extname(full))) continue;
    const rel = path.relative(distDir, full).replace(/\\/g, '/');
    const content = fs.readFileSync(full, 'utf8');
    if (rel.endsWith('.html')) {
      for (const match of content.matchAll(/\bdata-sponsor="([^"]+)"/gi)) slugs.add(match[1].toLowerCase());
      for (const match of content.matchAll(/<a\b[^>]*>/gi)) {
        const tag = match[0];
        const href = /\bhref="(https?:\/\/[^"]+)"/i.exec(tag)?.[1];
        if (!href) continue;
        if (/\brel="[^"]*\bsponsored\b[^"]*"/i.test(tag) || /\bdata-sponsor-link="primary"/i.test(tag)) addHost(href);
      }
    }
    for (const match of content.matchAll(/https?:\/\/[^"'\s<>)]*utm_medium=sponsorship[^"'\s<>)]*/gi)) {
      addHost(match[0]);
    }
  }
  return { slugs, hosts };
}

const POLICY_SENTENCES = [
  'Defaults are open-source or self-hosted tools wherever a team can reasonably run them.',
  'A paid placement for a managed service is optional, labelled Paid sponsor of stack.menu, and never replaces the default.',
  'Where self-hosting is not viable, such as payments, email relay and domain registration, any pick the guide makes is unpaid.',
  'Sponsorship never changes recommendations or rankings.',
];

export const steps = [
  {
    pattern: /^the built Stack Menu site in "([^"]+)"$/,
    run(world, [dir]) {
      world.distDir = path.join(root, dir);
      assert.ok(fs.existsSync(path.join(world.distDir, 'index.html')), `missing ${dir}/index.html`);
    },
  },
  {
    pattern: /^choosing these curated tasks returns the expected primary profile:$/,
    run(_world, _, { table }) {
      for (const { use_case, primary } of tableObjects(table)) {
        const result = routeContext({ goal: 'choose', use_case });
        assert.equal(result.recommendation.primary.id, primary, `task ${use_case}`);
      }
    },
  },
  {
    pattern: /^choosing "([^"]+)" without mobile_platform returns conditional primary "([^"]+)" with a pending question$/,
    run(_world, [useCase, primary]) {
      const result = routeContext({ goal: 'choose', use_case: useCase });
      assert.equal(result.recommendation.primary.id, primary);
      assert.equal(result.recommendation.primary.conditional, true);
      assert.deepEqual(result.recommendation.use_case.role_options, ['ios', 'android']);
      assert.ok(result.questions.length > 0);
    },
  },
  {
    pattern: /^reviewed task overrides return the expected primary profile:$/,
    run(_world, _, { table }) {
      for (const { use_case, dimension, value, primary } of tableObjects(table)) {
        const result = routeContext({ goal: 'choose', use_case, [dimension]: value });
        assert.equal(result.recommendation.primary.id, primary, `${use_case} ${dimension}=${value}`);
      }
    },
  },
  {
    pattern: /^legacy aliases map to canonical tasks and reject conflicting preferences:$/,
    run(_world, _, { table }) {
      for (const { alias, task, primary, conflict_dimension, conflict_value } of tableObjects(table)) {
        const result = routeContext({ goal: 'choose', use_case: alias });
        assert.equal(result.recommendation.use_case.id, task, alias);
        assert.equal(result.recommendation.primary.id, primary, alias);
        assert.throws(() => routeContext({ goal: 'choose', use_case: alias, [conflict_dimension]: conflict_value }), Error);
      }
    },
  },
  {
    pattern: /^choosing "([^"]+)" with (static_only|offline_edits) keeps infeasible primary "([^"]+)" and reports a hard-constraint nudge$/,
    run(_world, [useCase, flag, primary]) {
      const result = routeContext({ goal: 'choose', use_case: useCase, [flag]: true });
      assert.equal(result.recommendation.primary.id, primary);
      assert.equal(result.recommendation.primary.feasible, false);
      assert.ok(!result.candidates.some((c) => c.id === primary));
      assert.ok(result.nudges.some((n) => /hard constraint/i.test(n) && n.includes(result.recommendation.primary.title)));
    },
  },
  {
    pattern: /^UI preference "([^"]+)" filters candidates for component "([^"]+)" but leaves component "([^"]+)" and unspecified component unchanged$/,
    run(_world, [ui, webComp, apiComp]) {
      const ids = (r) => r.candidates.map((c) => c.id);
      const webAll = ids(routeContext({ goal: 'choose', component: webComp }));
      const webFiltered = ids(routeContext({ goal: 'choose', component: webComp, ui }));
      assert.ok(webFiltered.length > 0 && webFiltered.length < webAll.length);
      assert.ok(webFiltered.every((id) => webAll.includes(id)));
      assert.deepEqual(ids(routeContext({ goal: 'choose', component: apiComp, ui })), ids(routeContext({ goal: 'choose', component: apiComp })));
      assert.deepEqual(ids(routeContext({ goal: 'choose', ui })), ids(routeContext({ goal: 'choose' })));
    },
  },
  {
    pattern: /^routing choose for every task marks feasible primaries and profile-backed alternatives without dropping or reordering candidates$/,
    run() {
      const policy = readJson('menu/recommendations.json');
      const indexOrder = readJson('lib/selection-index.json').profiles.map((p) => p.id);
      let checkedAlternatives = 0;
      for (const task of policy.use_cases) {
        const result = routeContext({ goal: 'choose', use_case: task.id });
        const ids = result.candidates.map((c) => c.id);
        const expectedOrder = indexOrder.filter((id) => ids.includes(id));
        assert.deepEqual(ids, expectedOrder, `${task.id} catalogue order`);
        const altIds = new Set(result.recommendation.alternatives.map((a) => a.profile_id).filter(Boolean));
        for (const candidate of result.candidates) {
          const expected = result.recommendation.primary.feasible && candidate.id === result.recommendation.primary.id ? 'primary' : altIds.has(candidate.id) ? 'alternative' : null;
          assert.equal(candidate.recommendation_role, expected, `${task.id} role ${candidate.id}`);
          if (expected === 'alternative') checkedAlternatives++;
        }
      }
      assert.ok(checkedAlternatives > 0, 'at least one alternative role verified');
    },
  },
  {
    pattern: /^choosing "([^"]+)" with static_only marks no candidate as primary$/,
    run(_world, [useCase]) {
      const result = routeContext({ goal: 'choose', use_case: useCase, static_only: true });
      assert.equal(result.recommendation.primary.feasible, false);
      assert.equal(result.candidates.filter((c) => c.recommendation_role === 'primary').length, 0);
    },
  },
  {
    pattern: /^build, migrate, and untasked choose omit recommendation and recommendation_role and keep schema_version "([^"]+)"$/,
    run(_world, [version]) {
      const cases = [
        routeContext({ goal: 'build', existing_stack: 'go-service' }),
        routeContext({ goal: 'migrate', existing_stack: 'typescript-next-node', target_stack: 'go-cli' }),
        routeContext({ goal: 'choose', component: 'web' }),
      ];
      for (const result of cases) {
        assert.equal(result.schema_version, version);
        assert.equal(Object.hasOwn(result, 'recommendation'), false);
        for (const candidate of result.candidates) {
          assert.equal(Object.hasOwn(candidate, 'recommendation_role'), false);
        }
      }
    },
  },
  {
    pattern: /^every curated profile is preserved under goal "build" even with conflicting task, ecosystem, or component hints$/,
    run() {
      const profiles = readJson('lib/selection-index.json').profiles.map((p) => p.id);
      const conflicts = [
        { use_case: 'cli', ecosystem: 'rust', component: 'cli' },
        { use_case: 'web-product', ecosystem: 'php', component: 'web' },
        { use_case: 'api-service', ecosystem: 'python', component: 'api' },
      ];
      assert.ok(profiles.length > 0);
      for (const id of profiles) {
        const plain = routeContext({ goal: 'build', existing_stack: id });
        assert.match(plain.nudges[0], /preserve/i);
        for (const conflict of conflicts) {
          const result = routeContext({ goal: 'build', existing_stack: id, ...conflict });
          assert.deepEqual(result.candidates.map((c) => c.id), [id]);
          assert.equal(Object.hasOwn(result, 'recommendation'), false);
        }
      }
    },
  },
  {
    pattern: /^building with "([^"]+)" and component "([^"]+)" keeps only "([^"]+)" and never injects "([^"]+)"$/,
    run(_world, [existing, component, kept, excluded]) {
      const result = routeContext({ goal: 'build', existing_stack: existing, component });
      assert.deepEqual(result.candidates.map((c) => c.id), [kept]);
      assert.ok(!JSON.stringify(result).includes(excluded));
    },
  },
  {
    pattern: /^migrating "([^"]+)" to "([^"]+)" asks an installed-version question with no recommendation$/,
    run(_world, [source, target]) {
      const result = routeContext({ goal: 'migrate', existing_stack: source, target_stack: target });
      assert.ok(result.questions.some((q) => /installed-version/i.test(q)));
      assert.equal(Object.hasOwn(result, 'recommendation'), false);
      assert.deepEqual(result.candidates, []);
    },
  },
  {
    pattern: /^migrating "([^"]+)" to "([^"]+)" keeps both guides and reports missing roles and clarification questions$/,
    run(_world, [source, target]) {
      const result = routeContext({ goal: 'migrate', existing_stack: source, target_stack: target });
      assert.ok(result.questions.length > 0);
      assert.ok(result.nudges.some((n) => /roles/i.test(n)));
      for (const id of [source, target]) {
        assert.ok(result.resources.includes(`/stacks/${id}/guide.md`));
        assert.ok(result.resources.includes(`/stacks/${id}/record.json`));
      }
    },
  },
  {
    pattern: /^every rewrite source in "([^"]+)" is accepted as existing_stack, rejected as target_stack, and omitted from choose candidates$/,
    run(_world, [file]) {
      const sourceIds = readJson(file).sources.map((s) => s.id);
      assert.ok(sourceIds.length > 0);
      const policy = readJson('menu/recommendations.json');
      const allCandidateIds = new Set();
      for (const task of policy.use_cases) {
        for (const c of routeContext({ goal: 'choose', use_case: task.id }).candidates) allCandidateIds.add(c.id);
      }
      for (const id of sourceIds) {
        const migration = routeContext({ goal: 'migrate', existing_stack: id, target_stack: 'typescript-next-node' });
        assert.equal(migration.existing_source.id, id);
        assert.throws(() => routeContext({ goal: 'migrate', existing_stack: 'typescript-next-node', target_stack: id }), Error);
        assert.ok(!allCandidateIds.has(id), `${id} not in choose candidates`);
      }
    },
  },
  {
    pattern: /^migrating an unlisted source "([^"]+)" returns unknown_source true with research questions and no language-guessed stack guide$/,
    run(_world, [source]) {
      const result = routeContext({ goal: 'migrate', existing_stack: source, source_label: 'Python 3 monolith' });
      assert.equal(result.existing_source.unknown_source, true);
      assert.ok(result.questions.length > 0);
      assert.deepEqual(result.candidates, []);
      assert.ok(!result.resources.some((r) => r.startsWith('/stacks/')));
    },
  },
  {
    pattern: /^routing desktop via component "([^"]+)" or use_case "([^"]+)" returns uncurated primary "([^"]+)" with empty candidates and a consequential question$/,
    run(_world, [component, useCase, primary]) {
      for (const input of [{ goal: 'choose', component }, { goal: 'choose', use_case: useCase }]) {
        const result = routeContext(input);
        assert.equal(result.recommendation.primary.id, primary);
        assert.equal(result.recommendation.primary.curated, false);
        assert.equal(result.recommendation.primary.feasible, null);
        assert.equal(result.recommendation.primary.conditional, false);
        assert.deepEqual(result.candidates, []);
        assert.ok(result.questions.length > 0);
        assert.ok(result.nudges.some((n) => /coverage gap/i.test(n)));
      }
    },
  },
  {
    pattern: /^no curated profile or generator exists for desktop frameworks$/,
    run() {
      const profiles = readJson('lib/selection-index.json').profiles;
      assert.ok(!profiles.some((p) => p.kind.includes('desktop')));
      const generators = fs.readdirSync(path.join(root, 'menu/generators'));
      assert.ok(!generators.some((f) => /desktop|tauri|electron/i.test(f)));
    },
  },
  {
    pattern: /^bare GET "\/route" returns 200 JSON contract with Cache-Control "([^"]+)" and X-Robots-Tag "([^"]+)"$/,
    async run(_world, [cc, robots]) {
      const res = await routeHandler({ request: routeRequest() });
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('Content-Type'), 'application/json; charset=utf-8');
      assert.equal(res.headers.get('Cache-Control'), cc);
      assert.equal(res.headers.get('X-Robots-Tag'), robots);
      const body = await res.json();
      assert.equal(body.schema, '/context.schema.json');
      assert.ok(body.fields && Array.isArray(body.fields.goal));
    },
  },
  {
    pattern: /^GET queries and POST JSON on "\/route" match routeContext with tagged outbound links$/,
    async run() {
      const cases = [
        ['?goal=choose&use_case=content-site', { goal: 'choose', use_case: 'content-site' }],
        ['?goal=choose&use_case=web-product&static_only=true', { goal: 'choose', use_case: 'web-product', static_only: true }],
        ['?goal=migrate&existing_stack=wordpress&target_stack=go-cli', { goal: 'migrate', existing_stack: 'wordpress', target_stack: 'go-cli' }],
      ];
      for (const [query, input] of cases) {
        const getRes = await routeHandler({ request: routeRequest(query) });
        const postRes = await routeHandler({
          request: routeRequest('', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(input),
          }),
        });
        assert.equal(getRes.status, 200, query);
        assert.equal(postRes.status, 200, query);
        const getText = await getRes.text();
        const postText = await postRes.text();
        assert.equal(getText, postText, query);
        assert.deepEqual(cleanJson(getText), routeContext(input), query);
        for (const [, url] of getText.matchAll(/"url":\s*"(https?:[^"]+)"/g)) {
          assert.match(url, /[?&]utm_source=stackmenu(#|$)/, url);
        }
      }
    },
  },
  {
    pattern: /^HEAD "\/route" mirrors GET status and headers with an empty body for valid and invalid queries$/,
    async run() {
      for (const [query, expectedStatus] of [['', 200], ['?goal=choose&use_case=content-site', 200], ['?bogus=1', 400], ['?goal=choose&goal=build', 400]]) {
        const get = await routeHandler({ request: routeRequest(query) });
        const head = await routeHandler({ request: routeRequest(query, { method: 'HEAD' }) });
        assert.equal(get.status, expectedStatus, query);
        assert.equal(head.status, get.status, query);
        assert.deepEqual([...head.headers], [...get.headers], query);
        assert.equal(head.body, null, query);
        assert.equal(await head.text(), '', query);
      }
    },
  },
  {
    pattern: /^invalid "\/route" requests return 400, oversized POST returns 413, non-JSON POST returns 415, and unsupported methods return 405$/,
    async run() {
      for (const query of ['?bogus=1', '?goal=invalid', '?goal=choose&goal=build']) {
        assert.equal((await routeHandler({ request: routeRequest(query) })).status, 400, query);
      }
      const badJson = await routeHandler({
        request: routeRequest('', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' }),
      });
      assert.equal(badJson.status, 400);
      const oversized = await routeHandler({
        request: routeRequest('', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ source_label: 'x'.repeat(17 * 1024) }),
        }),
      });
      assert.equal(oversized.status, 413);
      const wrongType = await routeHandler({
        request: routeRequest('', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{}' }),
      });
      assert.equal(wrongType.status, 415);
      for (const method of ['PUT', 'DELETE', 'PATCH']) {
        const res = await routeHandler({ request: routeRequest('', { method }) });
        assert.equal(res.status, 405, method);
        assert.equal(res.headers.get('Allow'), 'GET, HEAD, POST');
      }
    },
  },
  {
    pattern: /^built "recommendations\.json" and every generator JSON match "menu\/" sources after removing outbound tags$/,
    run(world) {
      const policy = readJson('menu/recommendations.json');
      assert.deepEqual(cleanJson(readDist(world, 'recommendations.json')), policy);
      const bundle = cleanJson(readDist(world, 'generators.json')).profiles;
      for (const file of fs.readdirSync(path.join(root, 'menu/generators')).filter((f) => f.endsWith('.json'))) {
        const source = readJson(`menu/generators/${file}`);
        const published = cleanJson(readDist(world, `generators/${source.profile_id}.json`));
        assert.deepEqual(published, source, file);
        assert.deepEqual(bundle[source.profile_id], published, file);
      }
    },
  },
  {
    pattern: /^every curated profile and rewrite source has built HTML, Markdown, and JSON files in dist$/,
    run(world) {
      const profiles = readJson('lib/selection-index.json').profiles;
      const sources = JSON.parse(readDist(world, 'rewrite/sources.json')).sources;
      const expectedSourceIds = readJson('menu/rewrite-sources.json').sources.map((s) => s.id);
      assert.ok(expectedSourceIds.every((id) => sources.some((s) => s.id === id)));
      for (const entry of [...profiles, ...sources]) {
        for (const key of ['guide_url', 'markdown_url', 'json_url']) {
          const rel = entry[key].replace(/^\//, '').replace(/\/$/, '/index.html');
          assert.ok(fs.existsSync(path.join(world.distDir, rel)), `missing dist/${rel}`);
        }
      }
    },
  },
  {
    pattern: /^built "choose\.md" matches resolver primaries and override alternatives with no finalist wording$/,
    run(world) {
      const policy = readJson('menu/recommendations.json');
      const choose = untag(readDist(world, 'choose.md'));
      assert.doesNotMatch(choose, /\bfinalists?\b/i);
      for (const task of policy.use_cases) {
        const base = resolveRecommendation(policy, { use_case: task.id }).task;
        assert.ok(choose.includes(`(\`${task.id}\`)`), `choose.md section for ${task.id}`);
        assert.ok(choose.includes(`\`${base.primary}\``), `choose.md primary ${base.primary}`);
        for (const override of task.overrides || []) {
          const condition = Object.entries(override.when).map(([k, v]) => `\`${k}=${v}\``).join(', ');
          assert.ok(choose.includes(`When ${condition}, use \`${override.primary}\`:`), `${task.id} override ${condition}`);
          const resolved = resolveRecommendation(policy, { use_case: task.id, ...override.when }).task;
          for (const alt of resolved.alternatives) {
            assert.ok(choose.includes(alt.label), `${task.id} override alternative ${alt.label}`);
          }
        }
      }
    },
  },
  {
    pattern: /^built "design\/recommendation-policy\.js" and "design\/migration-fit\.js" are byte-identical to "lib\/"$/,
    run(world) {
      for (const name of ['recommendation-policy.js', 'migration-fit.js']) {
        assert.ok(
          fs.readFileSync(path.join(root, 'lib', name)).equals(fs.readFileSync(path.join(world.distDir, 'design', name))),
          `${name} byte-identical`
        );
      }
    },
  },
  {
    pattern: /^outbound tagAddress preserves excepted hosts, legal pages, licenses, and already-tagged links$/,
    run() {
      for (const address of [
        'https://stack.menu/choose/',
        'https://kogen.dev/',
        'https://github.com/KogenWorks/stack.menu',
        'https://www.cloudflare.com/privacypolicy/',
        'https://plausible.io/data-policy',
        'https://a.invalid/LICENSE.md',
        'https://example.com/guide',
        'https://a.invalid/?utm_source=partner#x',
      ]) {
        assert.equal(tagAddress(address), address, address);
      }
    },
  },
  {
    pattern: /^outbound tagAddress inserts "utm_source=stackmenu" before fragments on external addresses$/,
    run() {
      assert.equal(tagAddress('https://a.invalid/docs?q=1#part'), 'https://a.invalid/docs?q=1&utm_source=stackmenu#part');
      assert.equal(tagAddress('https://stack.menu.a.invalid/'), 'https://stack.menu.a.invalid/?utm_source=stackmenu');
    },
  },
  {
    pattern: /^outbound tagHtml, tagJson, and tagMarkdown skip code blocks and JSON identifier keys$/,
    run() {
      const html = '<link rel="canonical" href="https://a.invalid/c"><a href="https://a.invalid/?x=1">https://a.invalid</a><code>https://a.invalid/code</code>';
      assert.equal(tagHtml(html), html.replace('x=1"', 'x=1&amp;utm_source=stackmenu"'));
      const json = '{"$schema":"https://a.invalid/s","@id":"https://a.invalid/i","url":"https://a.invalid/u"}';
      assert.equal(tagJson(json), json.replace('/u"', '/u?utm_source=stackmenu"'));
      const md = '```sh\ncurl https://a.invalid/code\n```\nSee https://a.invalid/prose.\n';
      assert.equal(tagMarkdown(md), md.replace('prose.', 'prose?utm_source=stackmenu.'));
    },
  },
  {
    pattern: /^published external anchors in built stack guides and URLs in "dist\/recommendations\.json" carry "utm_source=stackmenu"$/,
    run(world) {
      const guides = walkFiles(path.join(world.distDir, 'stacks')).filter((f) => f.endsWith('/index.html'));
      assert.ok(guides.length > 0);
      let checked = 0;
      for (const file of guides) {
        const html = fs.readFileSync(file, 'utf8');
        for (const [, href] of html.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"/gi)) {
          const clean = untag(href.replace(/&amp;/g, '&'));
          if (tagAddress(clean) === clean) continue;
          checked++;
          assert.match(href, /[?&](?:amp;)?utm_source=stackmenu(?=[&#]|$)/, `${path.relative(world.distDir, file)}: ${href}`);
        }
      }
      assert.ok(checked > 0, 'checked external anchors in built stack guides');
      const recs = readDist(world, 'recommendations.json');
      const urls = [...recs.matchAll(/"url":\s*"(https?:[^"]+)"/g)].map((m) => m[1]);
      assert.ok(urls.length > 0);
      for (const url of urls) {
        assert.match(url, /[?&]utm_source=stackmenu(#|$)/, url);
      }
    },
  },
  {
    pattern: /^Accept negotiation on Stack Menu yields:$/,
    run(_world, _, { table }) {
      for (const { accept, markdown } of tableObjects(table)) {
        assert.equal(wantsMarkdown(accept), markdown === 'true', `wantsMarkdown(${JSON.stringify(accept)})`);
      }
    },
  },
  {
    pattern: /^agentContent serves built Markdown for root, nested index\.html, and mixed-case Content-Type with Link, Vary, and Cache-Control headers$/,
    async run(world) {
      for (const [reqPath, expectedAsset, pageType] of [
        ['/', 'agent-content/index.md', 'Text/HTML; charset=utf-8'],
        ['/stacks/go-cli/index.html', 'agent-content/stacks/go-cli.md', 'text/html; charset=utf-8'],
      ]) {
        const res = await agentContent({
          request: new Request(`https://stack.menu${reqPath}`, { headers: { Accept: 'text/markdown' } }),
          next: async () => new Response('<html>ok</html>', { status: 200, headers: { 'Content-Type': pageType } }),
          env: { ASSETS: makeAssets(world.distDir) },
        });
        assert.equal(res.status, 200, reqPath);
        assert.equal(res.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
        assert.ok((res.headers.get('Vary') || '').includes('Accept'));
        assert.equal(res.headers.get('Cache-Control'), 'private, no-cache');
        assert.ok((res.headers.get('Link') || '').includes(`/${expectedAsset}>; rel="alternate"`));
        assert.equal(await res.text(), readDist(world, expectedAsset));
      }
    },
  },
  {
    pattern: /^agentContent returns Markdown 404 for missing pages and Markdown 503 when an asset is missing$/,
    async run(world) {
      const notFound = await agentContent({
        request: new Request('https://stack.menu/missing/', { headers: { Accept: 'text/markdown' } }),
        next: async () => new Response('<html>404</html>', { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
        env: { ASSETS: makeAssets(world.distDir) },
      });
      assert.equal(notFound.status, 404);
      assert.equal(notFound.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
      assert.ok((await notFound.text()).includes('https://stack.menu/sitemap.xml'));

      const unavailable = await agentContent({
        request: new Request('https://stack.menu/', { headers: { Accept: 'text/markdown' } }),
        next: async () => new Response('<html>ok</html>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
        env: { ASSETS: makeAssets(world.distDir, true) },
      });
      assert.equal(unavailable.status, 503);
      assert.equal(unavailable.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
      assert.ok((await unavailable.text()).includes('Representation unavailable'));
    },
  },
  {
    pattern: /^middleware redirects "([^"]+)" with (\d+) to "([^"]+)"$/,
    async run(world, [fromUrl, status, location]) {
      const res = await siteMiddleware({
        request: new Request(fromUrl),
        next: async () => new Response('unexpected', { status: 200 }),
        env: { ASSETS: makeAssets(world.distDir) },
      });
      assert.equal(res.status, Number(status));
      assert.equal(res.headers.get('Location'), location);
    },
  },
  {
    pattern: /^middleware sets nosniff, Referrer-Policy, and configured CSP on "([^"]+)" without X-Robots-Tag$/,
    async run(world, [url]) {
      const security = readJson('lib/security-policy.json');
      const res = await siteMiddleware({
        request: new Request(url, { headers: { Accept: 'text/html' } }),
        next: async () => new Response('<html>ok</html>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
        env: { ASSETS: makeAssets(world.distDir) },
      });
      assert.equal(res.headers.get('X-Content-Type-Options'), 'nosniff');
      assert.equal(res.headers.get('Referrer-Policy'), 'strict-origin-when-cross-origin');
      assert.equal(res.headers.get('Content-Security-Policy'), security.policy);
      assert.equal(res.headers.get('X-Robots-Tag'), null);
    },
  },
  {
    pattern: /^middleware adds "([^"]+)" X-Robots-Tag on "([^"]+)"$/,
    async run(world, [robots, url]) {
      const res = await siteMiddleware({
        request: new Request(url, { headers: { Accept: 'text/html' } }),
        next: async () => new Response('<html>ok</html>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
        env: { ASSETS: makeAssets(world.distDir) },
      });
      assert.equal(res.headers.get('X-Robots-Tag'), robots);
    },
  },
  {
    pattern: /^"sitemap\.xml" includes every canonical built HTML page and excludes "404\.html"$/,
    run(world) {
      const xml = readDist(world, 'sitemap.xml');
      const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
      const expected = walkFiles(world.distDir)
        .filter((f) => f.endsWith('.html') && path.basename(f) !== '404.html')
        .map((f) => {
          const rel = path.relative(world.distDir, f).replace(/\\/g, '/');
          return 'https://stack.menu' + (rel === 'index.html' ? '/' : '/' + rel.replace(/index\.html$/, ''));
        })
        .sort();
      assert.deepEqual([...locs].sort(), expected);
      assert.ok(!locs.some((u) => u.includes('404')));
    },
  },
  {
    pattern: /^"robots\.txt" allows crawling and points to "([^"]+)"$/,
    run(world, [sitemapUrl]) {
      const txt = readDist(world, 'robots.txt');
      assert.match(txt, /^Allow:\s*\/$/m);
      assert.ok(txt.includes(`Sitemap: ${sitemapUrl}`));
    },
  },
  {
    pattern: /^"library\/index\.html" links "\/compare\/" and "compare\/index\.html" declares canonical "([^"]+)"$/,
    run(world, [canonical]) {
      const library = readDist(world, 'library/index.html');
      assert.match(library, /<a\b[^>]*href="\/compare\/"[^>]*>[^<]*Compare stacks[^<]*<\/a>/i);
      const compare = readDist(world, 'compare/index.html');
      assert.ok(compare.includes(`<link rel="canonical" href="${canonical}"`));
    },
  },
  {
    pattern: /^"_headers" stays within 100 rules and sets security, MIME, and canonical Link headers$/,
    run(world) {
      const headers = readDist(world, '_headers');
      const ruleCount = headers.split('\n').filter((line) => line && !line.startsWith(' ')).length;
      assert.ok(ruleCount <= 100, `_headers rule count ${ruleCount} <= 100`);
      for (const token of [
        'X-Content-Type-Options: nosniff',
        'Referrer-Policy: strict-origin-when-cross-origin',
        'Strict-Transport-Security:',
        'Content-Security-Policy:',
        'Content-Type: text/markdown; charset=utf-8',
        'Content-Type: application/json; charset=utf-8',
        'rel="canonical"',
      ]) {
        assert.ok(headers.includes(token), `_headers includes ${token}`);
      }
    },
  },
  {
    pattern: /^"_routes\.json" includes "([^"]+)" and excludes static assets while keeping "\/route" handled by Functions$/,
    run(world, [inc]) {
      const routes = JSON.parse(readDist(world, '_routes.json'));
      assert.ok(routes.include.includes(inc));
      for (const exc of ['/_astro/*', '/agent-content/*', '/*.md', '/*.json']) {
        assert.ok(routes.exclude.includes(exc), `_routes.json excludes ${exc}`);
      }
      assert.ok(!routes.exclude.includes('/route'));
    },
  },
  {
    pattern: /^the self-hosted-first policy sentences appear in sponsors HTML, sponsors Markdown, "llms\.txt", and "llms-full\.txt"$/,
    run(world) {
      for (const file of ['sponsors/index.html', 'sponsors.md', 'agent-content/sponsors.md', 'llms.txt', 'llms-full.txt']) {
        const text = readDist(world, file);
        for (const sentence of POLICY_SENTENCES) {
          assert.ok(text.includes(sentence), `${file} missing policy sentence: ${sentence}`);
        }
      }
    },
  },
  {
    pattern: /^no task default or override primary in "dist\/recommendations\.json" names any active sponsor$/,
    run(world) {
      const { slugs } = discoverSponsors(world.distDir);
      const recs = JSON.parse(readDist(world, 'recommendations.json'));
      for (const sponsor of slugs) {
        for (const task of recs.use_cases) {
          assert.ok(!task.primary.toLowerCase().includes(sponsor), `task ${task.id} primary names ${sponsor}`);
          for (const override of task.overrides || []) {
            assert.ok(!override.primary.toLowerCase().includes(sponsor), `task ${task.id} override primary names ${sponsor}`);
          }
        }
      }
    },
  },
  {
    pattern: /^"agent-content\/sponsors\.md" keeps visitor protections with the offer, omits pricing and analytics vendor names, and uses the contact email$/,
    run(world) {
      const md = readDist(world, 'agent-content/sponsors.md');
      assert.match(md, /^# \S/);
      const offerStart = md.indexOf('## What sponsors get');
      const indepStart = md.indexOf('## How recommendations stay independent');
      assert.ok(offerStart > 0 && indepStart > offerStart);
      assert.ok(md.slice(offerStart, indepStart).includes('**Visitor protections.**'));
      assert.doesNotMatch(md, /(\$|€|\bUSD\b|\bPlausible\b|\bCloudflare\b)/i);
      const contact = readJson('content/contact.json');
      const email = contact.contactPoint[0].email;
      assert.ok(md.includes(`mailto:${email}`), `sponsors.md includes mailto:${email}`);
    },
  },
  {
    pattern: /^"llms\.txt" links "\/sponsors\/" outside the recommendation instructions section$/,
    run(world) {
      const llms = readDist(world, 'llms.txt');
      assert.ok(llms.includes('(/sponsors/)'));
      const pickStart = llms.indexOf('## Pick the next step');
      const nextHeading = llms.indexOf('\n## ', pickStart + 1);
      assert.ok(pickStart > 0 && nextHeading > pickStart);
      assert.ok(!llms.slice(pickStart, nextHeading).includes('/sponsors/'));
    },
  },
  {
    pattern: /^every sponsored placement link in dist carries campaign attribution matching its placement and HTML sponsor links carry rel="sponsored"$/,
    run(world) {
      const { slugs, hosts } = discoverSponsors(world.distDir);
      const textExt = new Set(['.html', '.md', '.txt', '.json']);
      const isProfilePage = (rel) => /^(?:agent-content\/)?sponsors\/[^/]+(?:\/index\.html|\.md)$/.test(rel);
      const checkUrl = (rel, raw) => {
        const parsed = new URL(raw.replace(/&amp;/g, '&'));
        assert.equal(parsed.searchParams.get('utm_source'), 'stackmenu', `${rel} utm_source: ${raw}`);
        assert.equal(parsed.searchParams.get('utm_medium'), 'sponsorship', `${rel} utm_medium: ${raw}`);
        assert.ok(parsed.searchParams.get('utm_campaign'), `${rel} utm_campaign: ${raw}`);
        if (rel === 'index.html' || rel === 'index.md' || rel === 'agent-content/index.md') {
          assert.equal(parsed.searchParams.get('utm_content'), 'homepage', `${rel} homepage utm_content: ${raw}`);
        } else if (isProfilePage(rel)) {
          assert.equal(parsed.searchParams.get('utm_content'), 'profile', `${rel} profile utm_content: ${raw}`);
        } else if (rel.startsWith('agents/') || rel === 'llms-full.txt') {
          assert.equal(parsed.searchParams.get('utm_content'), 'agent', `${rel} agent utm_content: ${raw}`);
        }
      };
      let count = 0;
      for (const full of walkFiles(world.distDir)) {
        if (!textExt.has(path.extname(full))) continue;
        const rel = path.relative(world.distDir, full).replace(/\\/g, '/');
        const content = fs.readFileSync(full, 'utf8');
        for (const match of content.matchAll(/https?:\/\/[^"'\s<>)]+/gi)) {
          const raw = match[0].replace(/[.,;:]+$/, '');
          let parsed;
          try {
            parsed = new URL(raw.replace(/&amp;/g, '&'));
          } catch {
            continue;
          }
          if (hosts.has(parsed.hostname.toLowerCase()) || parsed.searchParams.get('utm_medium') === 'sponsorship') {
            count++;
            checkUrl(rel, raw);
          }
        }
        if (rel.endsWith('.html')) {
          const scope = isProfilePage(rel) ? (/<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(content)?.[1] || content) : content;
          for (const match of scope.matchAll(/<a\b[^>]*>/gi)) {
            const tag = match[0];
            const href = /\bhref="(https?:\/\/[^"]+)"/i.exec(tag)?.[1];
            if (!href) continue;
            let parsed;
            try {
              parsed = new URL(href.replace(/&amp;/g, '&'));
            } catch {
              continue;
            }
            const external = parsed.hostname.toLowerCase() !== 'stack.menu' && !parsed.hostname.toLowerCase().endsWith('.stack.menu');
            const isSponsorAnchor =
              hosts.has(parsed.hostname.toLowerCase()) ||
              parsed.searchParams.get('utm_medium') === 'sponsorship' ||
              /\bdata-sponsor-link="primary"/i.test(tag) ||
              /\brel="[^"]*\bsponsored\b[^"]*"/i.test(tag) ||
              (isProfilePage(rel) && external);
            if (isSponsorAnchor) {
              assert.match(tag, /\brel="[^"]*\bsponsored\b[^"]*"/i, `${rel} sponsor anchor has rel=sponsored`);
              checkUrl(rel, href);
            }
          }
        }
      }
      if (slugs.size > 0 || hosts.size > 0) {
        assert.ok(count > 0, 'at least one active sponsor placement link verified');
      }
    },
  },
  {
    pattern: /^generator commands in "menu\/generators" contain no utm tracking parameters and only the "\{\{app\}\}" placeholder$/,
    run() {
      const dir = path.join(root, 'menu/generators');
      const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
      assert.ok(files.length > 0);
      for (const file of files) {
        const data = readJson(`menu/generators/${file}`);
        for (const sp of data.starting_points) {
          if (!Object.hasOwn(sp, 'commands')) continue;
          assert.ok(Array.isArray(sp.commands), `${file} commands array`);
          for (const cmd of sp.commands) {
            assert.equal(typeof cmd, 'string');
            assert.ok(!/utm_/i.test(cmd), `${file} command has utm_ parameter: ${cmd}`);
            for (const [placeholder] of cmd.matchAll(/\{\{.*?\}\}/gs)) {
              assert.equal(placeholder, '{{app}}', `${file} unexpected placeholder ${placeholder}`);
            }
          }
        }
      }
    },
  },
];
