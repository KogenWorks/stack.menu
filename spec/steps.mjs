import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { onRequest as middlewareRequest } from '../functions/_middleware.js';
import { onRequest as routeRequest } from '../functions/route.js';
import { agentContent, wantsMarkdown } from '../lib/agent-response.js';
import { tagAddress, tagHtml, tagJson, tagMarkdown } from '../lib/outbound-links.js';
import { resolveRecommendation } from '../lib/recommendation-policy.js';
import { routeContext } from '../lib/router.js';

export const steps = [];

function defineStep(pattern, fn) {
  steps.push({ pattern, fn });
}

export function matchStep(text) {
  const matched = [];
  for (const def of steps) {
    if (typeof def.pattern === 'string') {
      if (def.pattern === text) matched.push({ def, args: [] });
    } else {
      const m = def.pattern.exec(text);
      if (m) matched.push({ def, args: m.slice(1) });
    }
  }
  return matched;
}

const readText = (world, rel) => fs.readFileSync(path.join(world.rootDir, rel), 'utf8');
const readJson = (world, rel) => JSON.parse(readText(world, rel));
const untag = (text) => text.replace(/[?&]utm_source=stackmenu(?=["#)\s;]|$)/gm, '');
const readCleanJson = (world, rel) =>
  JSON.parse(readText(world, rel), (key, value) =>
    typeof value === 'string' && /^https?:\/\/\S+$/.test(value) ? untag(value) : value
  );

const makeRouteRequest = (query = '', init = {}) =>
  new Request(`https://stack.menu/route${query}`, init);

async function callRoute(req) {
  const response = await routeRequest({ request: req });
  const text = await response.text();
  return {
    status: response.status,
    headers: response.headers,
    text,
    body: text ? JSON.parse(text) : null,
  };
}

function decodeEntities(text) {
  const map = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      return String.fromCodePoint(
        e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      );
    }
    return map[e.toLowerCase()] ?? m;
  });
}

function plainHtml(html) {
  return decodeEntities(
    html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function markdownSections(md) {
  const out = [{ level: 0, title: '', body: [] }];
  for (const line of md.split('\n')) {
    const h = /^(#{1,6}) (.*)$/.exec(line);
    if (h) out.push({ level: h[1].length, title: h[2].trim(), body: [] });
    else out[out.length - 1].body.push(line);
  }
  return out.map((s) => ({ ...s, text: s.body.join('\n').trim() }));
}

function markdownLinks(md) {
  return [...md.matchAll(/\[([^\]]*)\]\(([^)\s]+)\)/g)].map((m) => ({ label: m[1], href: m[2] }));
}

function discoverActiveSponsors(world) {
  const homeHtml = readText(world, 'dist/index.html');
  const slugs = [...new Set([...homeHtml.matchAll(/data-sponsor="([^"]+)"/g)].map((m) => m[1].toLowerCase()))];
  const domains = [
    ...new Set(
      [...homeHtml.matchAll(/href="https?:\/\/([^/"?]+)[^"]*"[^>]*rel="sponsored"/g)].map((m) =>
        m[1].toLowerCase().replace(/^www\./, '')
      )
    ),
  ];
  assert.ok(slugs.length > 0 && domains.length > 0, 'expected at least one active sponsor discovered from dist/index.html');
  return { slugs, domains };
}

defineStep('the site build outputs are present', (world) => {
  assert.ok(fs.existsSync(path.join(world.rootDir, 'dist', 'index.html')), 'dist/index.html must exist');
  assert.ok(
    fs.existsSync(path.join(world.rootDir, '.generated', 'build-digest.json')),
    '.generated/build-digest.json must exist'
  );
});

defineStep('routing chooses across every task default, reviewed override, and legacy alias', (world) => {
  const policy = readJson(world, 'menu/recommendations.json');
  world.policy = policy;
  world.taskDefaults = policy.use_cases.map((task) => ({
    task,
    result: routeContext({ goal: 'choose', use_case: task.id }),
  }));
  world.overrides = [];
  for (const task of policy.use_cases) {
    for (const override of task.overrides || []) {
      world.overrides.push({
        task,
        override,
        result: routeContext({ goal: 'choose', use_case: task.id, ...override.when }),
      });
    }
  }
  world.aliases = Object.entries(policy.aliases || {}).map(([alias, def]) => ({
    alias,
    def,
    result: routeContext({ goal: 'choose', use_case: alias }),
  }));
});

defineStep('each task default resolves to its curated primary profile', (world) => {
  for (const { task, result } of world.taskDefaults) {
    assert.equal(result.recommendation.use_case.id, task.id);
    assert.equal(result.recommendation.primary.id, task.primary);
    if (task.id === 'cross-platform-mobile') {
      assert.equal(result.recommendation.primary.conditional, true);
      assert.deepEqual(result.recommendation.use_case.role_options, ['ios', 'android']);
      assert.ok(result.questions.length > 0);
    }
  }
});

defineStep('each reviewed ecosystem and mobile override resolves to its override primary', (world) => {
  assert.ok(world.overrides.length > 0);
  for (const { override, result } of world.overrides) {
    assert.equal(result.recommendation.primary.id, override.primary);
  }
});

defineStep('each legacy alias maps to its neutral task with recorded constraints and rejects conflicting preferences', (world) => {
  assert.ok(world.aliases.length > 0);
  for (const { alias, def, result } of world.aliases) {
    assert.equal(result.recommendation.use_case.id, def.use_case);
    for (const dim of ['ecosystem', 'mobile_platform']) {
      if (def[dim]) {
        assert.equal(result.recommendation.constraints[dim], def[dim]);
        const conflictValue = dim === 'ecosystem' ? (def[dim] === 'php' ? 'ruby' : 'php') : def[dim] === 'ios' ? 'android' : 'ios';
        assert.throws(() => routeContext({ goal: 'choose', use_case: alias, [dim]: conflictValue }), Error);
      }
    }
  }
});

defineStep('routing applies static_only and offline_edits hard constraints and ui filters', (world) => {
  world.staticConstrained = routeContext({ goal: 'choose', use_case: 'web-product', static_only: true });
  world.offlineConstrained = routeContext({ goal: 'choose', use_case: 'web-product', offline_edits: true });
  world.webAll = routeContext({ goal: 'choose', component: 'web' });
  world.webClient = routeContext({ goal: 'choose', component: 'web', ui: 'client' });
  world.apiAll = routeContext({ goal: 'choose', component: 'api' });
  world.apiClient = routeContext({ goal: 'choose', component: 'api', ui: 'client' });
  world.noCompAll = routeContext({ goal: 'choose' });
  world.noCompClient = routeContext({ goal: 'choose', ui: 'client' });
});

defineStep('infeasible task primaries stay identified with feasible false and a conflict nudge', (world) => {
  for (const res of [world.staticConstrained, world.offlineConstrained]) {
    assert.equal(res.recommendation.primary.id, 'rails-hotwire-postgresql');
    assert.equal(res.recommendation.primary.feasible, false);
    assert.ok(!res.candidates.some((c) => c.id === 'rails-hotwire-postgresql'));
    assert.ok(
      res.nudges.some((n) => /hard constraint/i.test(n) && n.includes(res.recommendation.primary.title))
    );
  }
});

defineStep('ui filters candidates only when component is explicitly web', (world) => {
  const ids = (r) => r.candidates.map((c) => c.id);
  assert.ok(ids(world.webClient).length > 0);
  assert.ok(ids(world.webClient).length < ids(world.webAll).length);
  assert.ok(ids(world.webClient).every((id) => ids(world.webAll).includes(id)));
  assert.deepEqual(ids(world.apiClient), ids(world.apiAll));
  assert.deepEqual(ids(world.noCompClient), ids(world.noCompAll));
});

defineStep('routing chooses a stack for each curated task', (world) => {
  world.index = readJson(world, 'lib/selection-index.json');
  world.policy = readJson(world, 'menu/recommendations.json');
  world.curatedTaskRuns = world.policy.use_cases
    .filter((t) => t.curated !== false)
    .map((task) => ({ task, result: routeContext({ goal: 'choose', use_case: task.id }) }));
});

defineStep('every feasible candidate carries primary, alternative, or null in selection-index order', (world) => {
  const order = new Map(world.index.profiles.map((p, i) => [p.id, i]));
  for (const { result } of world.curatedTaskRuns) {
    assert.ok(result.candidates.length > 0);
    const altIds = new Set(result.recommendation.alternatives.map((a) => a.profile_id).filter(Boolean));
    let prev = -1;
    for (const candidate of result.candidates) {
      const idx = order.get(candidate.id);
      assert.ok(idx > prev, `candidate ${candidate.id} is out of catalogue order`);
      prev = idx;
      const expectedRole =
        candidate.id === result.recommendation.primary.id
          ? 'primary'
          : altIds.has(candidate.id)
            ? 'alternative'
            : null;
      assert.equal(candidate.recommendation_role, expectedRole);
    }
  }
});

defineStep('routing builds with each curated profile alongside conflicting task, ecosystem, and component hints', (world) => {
  const profiles = readJson(world, 'lib/selection-index.json').profiles;
  const conflicts = [
    { use_case: 'cli', ecosystem: 'rust', component: 'cli' },
    { use_case: 'web-product', ecosystem: 'php', component: 'web' },
    { use_case: 'api-service', ecosystem: 'python', component: 'api' },
    { use_case: 'content-site', ecosystem: 'elixir', component: 'ios' },
  ];
  world.buildChecks = [];
  for (const p of profiles) {
    const plain = routeContext({ goal: 'build', existing_stack: p.id });
    for (const conflict of conflicts) {
      world.buildChecks.push({
        id: p.id,
        plain,
        conflicted: routeContext({ goal: 'build', existing_stack: p.id, ...conflict }),
      });
    }
  }
});

defineStep('the chosen profile remains the sole candidate with no recommendation override and a preservation nudge', (world) => {
  assert.ok(world.buildChecks.length > 0);
  for (const { id, plain, conflicted } of world.buildChecks) {
    assert.match(plain.nudges[0], /preserve/i);
    assert.deepEqual(
      conflicted.candidates.map((c) => c.id),
      [id]
    );
    assert.equal(Object.hasOwn(conflicted, 'recommendation'), false);
    assert.equal(conflicted.nudges[0], plain.nudges[0]);
  }
});

defineStep('routing evaluates same-stack, role-mismatched, rewrite-source, and unlisted migrations', async (world) => {
  world.sameMigration = routeContext({
    goal: 'migrate',
    existing_stack: 'typescript-next-node',
    target_stack: 'typescript-next-node',
  });
  world.mismatchMigration = routeContext({
    goal: 'migrate',
    existing_stack: 'typescript-next-node',
    target_stack: 'go-cli',
  });
  world.rewriteSourceMigration = routeContext({
    goal: 'migrate',
    existing_stack: 'wordpress',
    target_stack: 'typescript-next-node',
  });
  world.rewriteSourceAcceptedHttp = await callRoute(
    makeRouteRequest('', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        goal: 'migrate',
        existing_stack: 'wordpress',
        target_stack: 'typescript-next-node',
      }),
    })
  );
  world.rewriteSourceRejectedHttp = await callRoute(
    makeRouteRequest('', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        goal: 'migrate',
        existing_stack: 'typescript-next-node',
        target_stack: 'wordpress',
      }),
    })
  );
  world.unlistedMigration = routeContext({
    goal: 'migrate',
    existing_stack: 'unlisted-legacy-system',
    source_label: 'Python 3 monolith',
  });
});

defineStep('same-stack migration asks about installed-version changes with no candidates', (world) => {
  assert.ok(world.sameMigration.questions.some((q) => /installed-version/i.test(q)));
  assert.equal(Object.hasOwn(world.sameMigration, 'recommendation'), false);
  assert.deepEqual(world.sameMigration.candidates, []);
});

defineStep('role-mismatched migration reports missing roles while retaining both source and target resources', (world) => {
  assert.ok(world.mismatchMigration.questions.length > 0);
  assert.ok(world.mismatchMigration.nudges.some((n) => /roles/i.test(n)));
  for (const id of ['typescript-next-node', 'go-cli']) {
    assert.ok(world.mismatchMigration.resources.includes(`/stacks/${id}/guide.md`));
    assert.ok(world.mismatchMigration.resources.includes(`/stacks/${id}/record.json`));
  }
});

defineStep('rewrite sources are accepted as existing_stack and rejected as target_stack', (world) => {
  assert.equal(world.rewriteSourceMigration.existing_source.id, 'wordpress');
  assert.equal(world.rewriteSourceAcceptedHttp.status, 200);
  assert.equal(world.rewriteSourceRejectedHttp.status, 400);
  assert.throws(
    () => routeContext({ goal: 'migrate', existing_stack: 'typescript-next-node', target_stack: 'wordpress' }),
    Error
  );
});

defineStep('unlisted sources record unknown_source true without substituting a curated guide by language', (world) => {
  assert.equal(world.unlistedMigration.existing_source.unknown_source, true);
  assert.ok(world.unlistedMigration.questions.length > 0);
  assert.deepEqual(world.unlistedMigration.candidates, []);
  assert.ok(!world.unlistedMigration.resources.some((r) => r.startsWith('/stacks/')));
});

defineStep('routing chooses for desktop component or desktop-app task', (world) => {
  world.desktopByComponent = routeContext({ goal: 'choose', component: 'desktop' });
  world.desktopByTask = routeContext({ goal: 'choose', use_case: 'desktop-app' });
});

defineStep('the response returns an uncurated research lead with feasible null, a clarifying question, and zero curated candidates', (world) => {
  for (const res of [world.desktopByComponent, world.desktopByTask]) {
    assert.equal(res.recommendation.use_case.id, 'desktop-app');
    assert.equal(res.recommendation.primary.curated, false);
    assert.equal(res.recommendation.primary.feasible, null);
    assert.ok(res.recommendation.alternatives.length > 0);
    assert.ok(res.questions.length > 0);
    assert.deepEqual(res.candidates, []);
    assert.ok(res.nudges.some((n) => /coverage gap/i.test(n)));
  }
});

defineStep('HTTP requests hit the /route handler across invalid, unsupported, oversized, and valid inputs', async (world) => {
  world.routeBad = [
    await callRoute(makeRouteRequest('?bogus=1')),
    await callRoute(makeRouteRequest('?goal=nonsense')),
    await callRoute(makeRouteRequest('?goal=choose&goal=build')),
    await callRoute(
      makeRouteRequest('', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{invalid',
      })
    ),
  ];
  world.routeMethods = [];
  for (const method of ['PUT', 'DELETE', 'PATCH']) {
    world.routeMethods.push(await callRoute(makeRouteRequest('', { method })));
  }
  world.routeOversized = await callRoute(
    makeRouteRequest('', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source_label: 'x'.repeat(17 * 1024) }),
    })
  );
  world.routeWrongType = await callRoute(
    makeRouteRequest('', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: '{}',
    })
  );
  const queries = [
    ['?goal=choose&use_case=content-site', { goal: 'choose', use_case: 'content-site' }],
    ['?goal=choose&use_case=web-product&static_only=true', { goal: 'choose', use_case: 'web-product', static_only: true }],
    ['?goal=migrate&existing_stack=typescript-next-node&target_stack=go-cli', { goal: 'migrate', existing_stack: 'typescript-next-node', target_stack: 'go-cli' }],
  ];
  world.routeValid = [];
  for (const [query, input] of queries) {
    world.routeValid.push({ query, input, res: await callRoute(makeRouteRequest(query)) });
  }
  world.routeHeadPairs = [];
  for (const query of ['', '?goal=choose&use_case=content-site', '?bogus=1']) {
    const getRes = await routeRequest({ request: makeRouteRequest(query) });
    const headRes = await routeRequest({ request: makeRouteRequest(query, { method: 'HEAD' }) });
    world.routeHeadPairs.push({ query, getRes, headRes, headText: await headRes.text() });
  }
});

defineStep('/route returns 400, 405 with Allow, 413, and 415 for rejected requests', (world) => {
  for (const res of world.routeBad) assert.equal(res.status, 400);
  for (const res of world.routeMethods) {
    assert.equal(res.status, 405);
    assert.equal(res.headers.get('Allow'), 'GET, HEAD, POST');
  }
  assert.equal(world.routeOversized.status, 413);
  assert.equal(world.routeWrongType.status, 415);
});

defineStep('valid GET responses match routeContext with outbound links tagged utm_source=stackmenu', (world) => {
  for (const { query, input, res } of world.routeValid) {
    assert.equal(res.status, 200, query);
    const serialized = JSON.stringify(res.body);
    assert.deepEqual(
      JSON.parse(serialized.replace(/[?&]utm_source=stackmenu(?=["#])/g, '')),
      routeContext(input),
      query
    );
    for (const [, url] of serialized.matchAll(/"url":"(https?:[^"]+)"/g)) {
      assert.match(url, /[?&]utm_source=stackmenu(#|$)/, query);
    }
  }
});

defineStep('HEAD responses mirror GET status and headers with an empty body', (world) => {
  for (const { query, getRes, headRes, headText } of world.routeHeadPairs) {
    assert.equal(headRes.status, getRes.status, query);
    assert.deepEqual([...headRes.headers], [...getRes.headers], query);
    assert.equal(headRes.body, null, query);
    assert.equal(headText, '', query);
  }
});

defineStep('dist/recommendations.json and dist/generators.json agree with authored menu sources', (world) => {
  const policy = readJson(world, 'menu/recommendations.json');
  assert.deepEqual(readCleanJson(world, 'dist/recommendations.json'), policy);
  const rawRec = readText(world, 'dist/recommendations.json');
  const urls = [...rawRec.matchAll(/"url": ?"(https?:[^"]+)"/g)].map((m) => m[1]);
  assert.ok(urls.length > 0);
  for (const url of urls) assert.match(url, /[?&]utm_source=stackmenu(#|$)/);

  const generators = readCleanJson(world, 'dist/generators.json').profiles;
  const genDir = path.join(world.rootDir, 'menu/generators');
  for (const file of fs.readdirSync(genDir).filter((f) => f.endsWith('.json'))) {
    const source = readJson(world, `menu/generators/${file}`);
    const published = readCleanJson(world, `dist/generators/${source.profile_id}.json`);
    assert.deepEqual(published, source, file);
    assert.deepEqual(generators[source.profile_id], published, file);
  }
});

defineStep('dist/choose.md matches every task default, override, and alternative from the resolver', (world) => {
  const policy = readJson(world, 'menu/recommendations.json');
  const choose = readText(world, 'dist/choose.md');
  const lines = untag(choose).split('\n');
  const render = (alts) =>
    alts.flatMap((a) => [
      `- ${a.label}${a.profile_id ? ` \`${a.profile_id}\`` : ''}: ${a.choose_when} Tradeoff: ${a.caveat}`,
      '  Sources: ' + a.sources.map((s) => `[${s.title}](${s.url})`).join('; '),
    ]);
  const blockAfter = (start) => {
    const block = [];
    for (let i = start + 1; i < lines.length && lines[i] !== ''; i += 1) block.push(lines[i]);
    return block;
  };
  for (const task of policy.use_cases) {
    const start = lines.findIndex((l) => l.endsWith(`(\`${task.id}\`)`) && l.startsWith('### '));
    assert.ok(start >= 0, `choose.md missing section for ${task.id}`);
    const next = lines.findIndex((l, i) => i > start && l.startsWith('### '));
    const section = lines.slice(start, next === -1 ? lines.length : next);
    const base = resolveRecommendation(policy, { use_case: task.id }).task;
    assert.ok(choose.includes(`\`${base.primary}\``), `choose.md missing primary ${base.primary}`);
    const defaultHeading = section.findIndex((l) =>
      /^(Other scoped alternatives|Alternatives for shared or undecided mobile scope):$/.test(l)
    );
    assert.deepEqual(
      defaultHeading === -1 ? [] : blockAfter(start + defaultHeading),
      render(base.alternatives),
      task.id
    );
    for (const override of task.overrides || []) {
      const selected = resolveRecommendation(policy, { use_case: task.id, ...override.when }).task;
      const cond = Object.entries(override.when)
        .map(([k, v]) => `\`${k}=${v}\``)
        .join(', ');
      const at = section.findIndex((l) => l.startsWith(`When ${cond}, use \`${override.primary}\`:`));
      assert.ok(at >= 0, `${task.id} missing override ${cond}`);
      let stop = section.length;
      for (let i = at + 3; i < section.length; i += 1) {
        if (
          /^(When `|Aliases: |Sources: |Other scoped alternatives:|Alternatives for shared or undecided)/.test(
            section[i]
          )
        ) {
          stop = i;
          break;
        }
      }
      const heading = section.slice(at, stop).findIndex((l) => l === 'Alternatives for this platform choice:');
      if (override.alternative_ids || selected.alternatives.length) {
        assert.notEqual(heading, -1);
        assert.deepEqual(blockAfter(start + at + heading), render(selected.alternatives));
      } else {
        assert.equal(heading, -1);
      }
    }
  }
});

defineStep('every curated profile and rewrite source publishes HTML, Markdown, and JSON outputs', (world) => {
  const profiles = readJson(world, 'lib/selection-index.json').profiles;
  const advertised = readJson(world, 'dist/rewrite/sources.json').sources;
  const sourceIds = readJson(world, 'menu/rewrite-sources.json').sources.map((s) => s.id);
  assert.ok(sourceIds.every((id) => advertised.some((s) => s.id === id)));
  const exists = (url) =>
    fs.existsSync(path.join(world.rootDir, 'dist', url.replace(/^\//, '').replace(/\/$/, '/index.html')));
  for (const entry of [...profiles, ...advertised]) {
    for (const key of ['guide_url', 'markdown_url', 'json_url']) {
      assert.ok(entry[key] && exists(entry[key]), `${entry.id} missing ${key}: ${entry[key]}`);
    }
  }
});

defineStep('shared browser scripts under dist/design/ are byte-identical to lib/', (world) => {
  for (const name of ['recommendation-policy.js', 'migration-fit.js']) {
    const src = fs.readFileSync(path.join(world.rootDir, 'lib', name));
    const built = fs.readFileSync(path.join(world.rootDir, 'dist', 'design', name));
    assert.ok(src.equals(built), `${name} must be byte-identical`);
  }
});

defineStep('outbound link tagging runs across external, excepted, HTML, JSON, and Markdown inputs', (world) => {
  world.outboundExternal = [
    ['https://a.invalid/?q=1#part', 'https://a.invalid/?q=1&utm_source=stackmenu#part'],
    ['https://stack.menu.a.invalid/', 'https://stack.menu.a.invalid/?utm_source=stackmenu'],
    ['https://github.com/KogenWorksMirror', 'https://github.com/KogenWorksMirror?utm_source=stackmenu'],
    ['http://www.apache.org/licenses/', 'http://www.apache.org/licenses/?utm_source=stackmenu'],
  ];
  world.outboundExcepted = [
    'https://stack.menu',
    'https://elixir.menu/a',
    'https://kogen.dev',
    'https://optimum.ba',
    'https://github.com/KogenWorks',
    'https://github.com/optimumBA/tool',
    'https://www.cloudflare.com/privacypolicy/',
    'https://plausible.io/data-policy',
    'https://a.invalid/LICENSE.md',
    'https://www.w3.org/',
    'http://localhost:8770/',
    'https://example.com/guide',
    'https://a.invalid/?utm_source=partner#x',
    '/choose/',
  ];
});

defineStep('external links receive utm_source=stackmenu before any fragment', (world) => {
  for (const [input, expected] of world.outboundExternal) {
    assert.equal(tagAddress(input), expected);
  }
});

defineStep('excepted hosts, trees, policy pages, licenses, already-sourced URLs, identifier JSON keys, and code blocks remain unchanged', (world) => {
  for (const address of world.outboundExcepted) {
    assert.equal(tagAddress(address), address);
  }
  const html =
    '<link rel="canonical" href="https://a.invalid/c"><a href="https://a.invalid/?x=1&amp;y=2">link</a><code>https://a.invalid/code</code>';
  assert.equal(tagHtml(html), html.replace('y=2"', 'y=2&amp;utm_source=stackmenu"'));
  const json =
    '{"$schema":"https://a.invalid/s","$id":"https://a.invalid/i","@id":"https://a.invalid/j","@context":"https://a.invalid/x","sameAs":["https://a.invalid/a"],"url":"https://a.invalid/u","text":"see https://a.invalid/t"}';
  const expectedJson = json.replace('a.invalid/u"', 'a.invalid/u?utm_source=stackmenu"');
  assert.equal(tagJson(json), expectedJson);
  const md = '```sh\ncurl https://a.invalid/code\n```\nRun `curl https://a.invalid/inline`, then see https://a.invalid/prose.\n';
  assert.equal(tagMarkdown(md), md.replace('a.invalid/prose.', 'a.invalid/prose?utm_source=stackmenu.'));
});

defineStep('content negotiation evaluates Accept headers and HTML/Markdown asset states', async (world) => {
  world.acceptCases = [
    ['text/markdown; q = 0, text/html', false],
    ['text/markdown; q = 0.9, text/html; q = 0.5', true],
    ['text/markdown; q = 0.5, text/html; q = 0.9', false],
    ['text/markdown, text/html', true],
    ['*/*', false],
  ];
  const runAgent = (url, accept, nextResponse, assetResponse) =>
    agentContent({
      request: new Request(url, { headers: { Accept: accept } }),
      next: async () => nextResponse(),
      env: { ASSETS: { fetch: async () => assetResponse() } },
    });
  world.md200 = await runAgent(
    'https://stack.menu/',
    'text/markdown',
    () => new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'Text/HTML; charset=utf-8' } }),
    () => new Response('# Home\n', { status: 200, headers: { 'Content-Type': 'Text/Markdown; charset=utf-8' } })
  );
  world.md404 = await runAgent(
    'https://stack.menu/missing/',
    'text/markdown',
    () => new Response('<html>404</html>', { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
    () => new Response('', { status: 404 })
  );
  world.md503 = await runAgent(
    'https://stack.menu/about/',
    'text/markdown',
    () => new Response('<html>ok</html>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
    () => new Response('missing', { status: 404, headers: { 'Content-Type': 'text/plain' } })
  );
});

defineStep('Accept quality weights with whitespace and mixed-case media types negotiate Markdown accurately', (world) => {
  for (const [header, expected] of world.acceptCases) {
    assert.equal(wantsMarkdown(header), expected, header);
  }
  assert.equal(wantsMarkdown(), false);
});

defineStep('negotiated pages emit Vary Accept and Link headers and return Markdown 200, 404, or 503 according to page and asset status', async (world) => {
  assert.equal(world.md200.status, 200);
  assert.equal(world.md200.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
  assert.match(world.md200.headers.get('Vary') || '', /\bAccept\b/i);
  assert.match(
    world.md200.headers.get('Link') || '',
    /^<https:\/\/stack\.menu\/agent-content\/index\.md>; rel="alternate"; type="text\/markdown"/
  );
  assert.equal(await world.md200.text(), '# Home\n');

  assert.equal(world.md404.status, 404);
  assert.equal(world.md404.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
  assert.match(await world.md404.text(), /Page not found/);

  assert.equal(world.md503.status, 503);
  assert.equal(world.md503.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
  assert.match(await world.md503.text(), /Representation unavailable/);
});

defineStep('the Pages middleware handles www, production apex, and preview hostnames', async (world) => {
  const next = async () =>
    new Response('<!doctype html><html></html>', {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  const env = { ASSETS: { fetch: async () => new Response('# ok\n', { headers: { 'Content-Type': 'text/markdown' } }) } };
  world.mwWww = await middlewareRequest({
    request: new Request('https://www.stack.menu/library/?x=1'),
    next,
    env,
  });
  world.mwApex = await middlewareRequest({
    request: new Request('https://stack.menu/library/', { headers: { Accept: 'text/html' } }),
    next,
    env,
  });
  world.mwPreview = await middlewareRequest({
    request: new Request('https://preview.stack-menu.pages.dev/library/', { headers: { Accept: 'text/html' } }),
    next,
    env,
  });
});

defineStep('www.stack.menu redirects with 301 to https://stack.menu', (world) => {
  assert.equal(world.mwWww.status, 301);
  assert.equal(world.mwWww.headers.get('Location'), 'https://stack.menu/library/?x=1');
});

defineStep('served responses include X-Content-Type-Options, Referrer-Policy, and Content-Security-Policy', (world) => {
  const security = readJson(world, 'lib/security-policy.json');
  for (const res of [world.mwApex, world.mwPreview]) {
    assert.equal(res.headers.get('X-Content-Type-Options'), 'nosniff');
    assert.equal(res.headers.get('Referrer-Policy'), 'strict-origin-when-cross-origin');
    assert.equal(res.headers.get('Content-Security-Policy'), security.policy);
  }
});

defineStep('non-production hostnames receive X-Robots-Tag noindex, nofollow while production apex omits it', (world) => {
  assert.equal(world.mwPreview.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  assert.equal(world.mwApex.headers.get('X-Robots-Tag'), null);
});

defineStep('dist/library/index.html contains a crawlable link to /compare/ and dist/compare/index.html has one canonical URL listed once in dist/sitemap.xml', (world) => {
  const libraryHtml = readText(world, 'dist/library/index.html');
  const compareLinks = [...libraryHtml.matchAll(/<a\b[^>]*href="\/compare\/"[^>]*>([^<]+)<\/a>/g)];
  assert.equal(compareLinks.length, 1);
  assert.equal(compareLinks[0][1].trim(), 'Compare stacks');

  const compareHtml = readText(world, 'dist/compare/index.html');
  const canonicals = [...compareHtml.matchAll(/<link\b[^>]*rel="canonical"[^>]*>/g)].map(
    (m) => (/href="([^"]*)"/.exec(m[0]) || [])[1]
  );
  assert.deepEqual(canonicals, ['https://stack.menu/compare/']);

  const sitemap = readText(world, 'dist/sitemap.xml');
  const sitemapMatches = sitemap.split('<loc>https://stack.menu/compare/</loc>').length - 1;
  assert.equal(sitemapMatches, 1);
});

defineStep('dist/robots.txt allows crawling and advertises https://stack.menu/sitemap.xml', (world) => {
  const robots = readText(world, 'dist/robots.txt');
  assert.match(robots, /^User-agent:\s*\*\s*$/m);
  assert.match(robots, /^Allow:\s*\/\s*$/m);
  assert.doesNotMatch(robots, /^Disallow:\s*\/\s*$/m);
  assert.match(robots, /^Sitemap:\s*https:\/\/stack\.menu\/sitemap\.xml\s*$/m);
});

defineStep('dist/_headers stays within 100 rules and dist/_routes.json excludes static assets while keeping /route included', (world) => {
  const headersText = readText(world, 'dist/_headers');
  const ruleCount = headersText
    .split('\n')
    .filter((line) => line.startsWith('/') || line.startsWith('https:')).length;
  assert.ok(ruleCount > 0 && ruleCount <= 100, `expected 1..100 header rules, got ${ruleCount}`);

  const routes = readJson(world, 'dist/_routes.json');
  assert.ok(Array.isArray(routes.include) && routes.include.includes('/*'));
  assert.ok(Array.isArray(routes.exclude) && routes.exclude.includes('/_astro/*'));
  assert.ok(!routes.exclude.includes('/route') && !routes.exclude.includes('/route/*'));
});

defineStep('published sponsorship pages and agent entry files state the self-hosted-first independence policy', (world) => {
  const requiredPhrases = [
    'Defaults are open-source or self-hosted tools wherever a team can reasonably run them.',
    'Sponsorship never changes recommendations or rankings.',
  ];
  const htmlText = plainHtml(readText(world, 'dist/sponsors/index.html'));
  for (const phrase of requiredPhrases) assert.ok(htmlText.includes(phrase), `dist/sponsors/index.html missing policy phrase`);
  for (const file of ['dist/sponsors.md', 'dist/agent-content/sponsors.md', 'dist/llms.txt', 'dist/llms-full.txt']) {
    const text = readText(world, file).replace(/\*\*/g, '').replace(/\s+/g, ' ');
    for (const phrase of requiredPhrases) assert.ok(text.includes(phrase), `${file} missing policy phrase`);
  }
});

defineStep('no task default or override primary names any active sponsor discovered from the built site', (world) => {
  const { slugs, domains } = discoverActiveSponsors(world);
  const terms = [...slugs, ...domains];
  for (const file of ['menu/recommendations.json', 'dist/recommendations.json']) {
    const policy = readJson(world, file);
    const primaries = [];
    for (const task of policy.use_cases) {
      primaries.push(task.primary);
      for (const override of task.overrides || []) primaries.push(override.primary);
    }
    assert.ok(primaries.length > 0);
    for (const primary of primaries) {
      const lower = String(primary).toLowerCase();
      for (const term of terms) {
        assert.ok(!lower.includes(term), `${file} primary "${primary}" names active sponsor term "${term}"`);
      }
    }
  }
});

defineStep('agent-readable sponsorship copies retain the visitor protections paragraph and sole verified contact inquiry link', (world) => {
  const contact = readJson(world, 'content/contact.json');
  const verifiedEmails = new Set((contact.contactPoint || []).map((c) => c.email).filter(Boolean));
  assert.ok(verifiedEmails.size > 0);

  for (const file of ['dist/sponsors.md', 'dist/agent-content/sponsors.md']) {
    const md = readText(world, file);
    assert.match(md, /Visitor protections\./);
    assert.match(md, /Guides can be read without an account/i);
    assert.match(md, /Aggregate pageviews are measured only on https:\/\/stack\.menu/i);
    assert.match(md, /local and preview hostnames do not load that measurement/i);
    assert.match(md, /visitor should not send passwords or access tokens/i);

    const mailLinks = markdownLinks(md).filter((l) => /^mailto:/i.test(l.href));
    assert.equal(mailLinks.length, 1, `${file} must have exactly one mailto inquiry link`);
    const mailbox = decodeURIComponent(mailLinks[0].href.slice(7).split('?')[0]).toLowerCase();
    assert.ok(verifiedEmails.has(mailbox), `${file} inquiry mailbox ${mailbox} is not in content/contact.json`);
  }
});

defineStep('agent-readable sponsorship copies omit pricing figures, traffic claims, and analytics vendor or dashboard names', (world) => {
  const banned = [
    /[$€£]\s?\d|\d\s?[$€£]/,
    /\b\d[\d.,]*\s*(usd|eur|gbp|dollars?|euros?)\b/i,
    /\b\d[\d.,]*\s*[kKmM]?\+?\s*(visitors?|visits?|page ?views|impressions|clicks)\b/i,
    /plausible/i,
    /cloudflare/i,
    /dashboard/i,
  ];
  for (const file of ['dist/sponsors.md', 'dist/agent-content/sponsors.md']) {
    const md = readText(world, file);
    for (const re of banned) assert.doesNotMatch(md, re, `${file} matched forbidden pattern ${re}`);
  }
});

defineStep('dist/llms.txt links /sponsors/ only in its public site resources section separate from recommendation instructions', (world) => {
  const llms = readText(world, 'dist/llms.txt');
  const norm = (href) => href.replace(/^https:\/\/stack\.menu(?=\/)/, '');
  const allSponsorsLinks = markdownLinks(llms).filter((l) => norm(l.href) === '/sponsors/');
  assert.equal(allSponsorsLinks.length, 1);

  const sections = markdownSections(llms).filter((s) => s.level === 2);
  const publicSec = sections.find((s) =>
    ['/about/', '/contact/', '/privacy/'].every((t) => markdownLinks(s.text).some((l) => norm(l.href) === t))
  );
  const recSec = sections.find((s) => /recommendations and sponsorship/i.test(s.title));
  assert.ok(publicSec && recSec);
  assert.notEqual(publicSec.title, recSec.title);
  assert.equal(
    markdownLinks(publicSec.text).filter((l) => norm(l.href) === '/sponsors/').length,
    1
  );
  assert.equal(
    markdownLinks(recSec.text).filter((l) => norm(l.href) === '/sponsors/').length,
    0
  );
});

defineStep('every sponsored placement link discovered on the built site carries campaign attribution matching its placement and rel="sponsored" on HTML anchors', (world) => {
  const { slugs, domains } = discoverActiveSponsors(world);
  const domainMatches = (host) => domains.some((d) => host === d || host.endsWith(`.${d}`));

  const checkUrlParams = (rawUrl, expectedContent, label) => {
    const parsed = new URL(decodeEntities(rawUrl));
    assert.equal(parsed.searchParams.get('utm_source'), 'stackmenu', `${label}: utm_source`);
    assert.equal(parsed.searchParams.get('utm_medium'), 'sponsorship', `${label}: utm_medium`);
    assert.ok(parsed.searchParams.get('utm_campaign'), `${label}: utm_campaign`);
    assert.equal(parsed.searchParams.get('utm_content'), expectedContent, `${label}: utm_content`);
  };

  const checkHtmlSponsoredAnchors = (file, expectedContent) => {
    const html = readText(world, file);
    const anchors = [...html.matchAll(/<a\b([^>]*)>/g)].map((m) => m[1]);
    let checked = 0;
    for (const attrs of anchors) {
      const hrefMatch = /\bhref="([^"]+)"/.exec(attrs);
      if (!hrefMatch) continue;
      const href = decodeEntities(hrefMatch[1]);
      if (!/^https?:\/\//i.test(href)) continue;
      const host = new URL(href).hostname.toLowerCase();
      if (!domainMatches(host)) continue;
      assert.match(attrs, /\brel="[^"]*\bsponsored\b[^"]*"/, `${file} missing rel="sponsored" on ${href}`);
      checkUrlParams(href, expectedContent, `${file} ${href}`);
      checked += 1;
    }
    assert.ok(checked > 0, `${file} had no sponsored external anchors`);
  };

  checkHtmlSponsoredAnchors('dist/index.html', 'homepage');
  for (const slug of slugs) {
    checkHtmlSponsoredAnchors(`dist/sponsors/${slug}/index.html`, 'profile');
  }

  const apiTools = readText(world, 'dist/agents/api-tools.md');
  let agentChecked = 0;
  for (const link of markdownLinks(apiTools)) {
    if (!/^https?:\/\//i.test(link.href)) continue;
    const host = new URL(link.href).hostname.toLowerCase();
    if (!domainMatches(host)) continue;
    checkUrlParams(link.href, 'agent', `dist/agents/api-tools.md ${link.href}`);
    agentChecked += 1;
  }
  assert.ok(agentChecked > 0, 'dist/agents/api-tools.md had no sponsor links');
});

defineStep('every generator command contains no utm_ parameters and uses only the {{app}} placeholder', (world) => {
  const checkCommand = (cmd, label) => {
    assert.equal(typeof cmd, 'string', `${label}: command must be a string`);
    assert.doesNotMatch(cmd, /\butm_/i, `${label}: generator command contains utm_ parameter: ${cmd}`);
    for (const [placeholder] of cmd.matchAll(/\{\{.*?\}\}/gs)) {
      assert.equal(placeholder, '{{app}}', `${label}: unsupported placeholder ${placeholder}`);
    }
  };
  const checkProfile = (profile, label) => {
    let count = 0;
    for (const sp of profile.starting_points || []) {
      for (const cmd of sp.commands || []) {
        count += 1;
        checkCommand(cmd, `${label} starting_points.commands`);
      }
      for (const detail of sp.command_details || []) {
        count += 1;
        checkCommand(detail.run, `${label} starting_points.command_details`);
      }
    }
    for (const fu of profile.follow_up_generators || []) {
      for (const cmd of fu.commands || []) {
        count += 1;
        checkCommand(typeof cmd === 'string' ? cmd : cmd?.run, `${label} follow_up_generators.commands`);
      }
    }
    return count;
  };
  const builtGenerators = readJson(world, 'dist/generators.json').profiles;
  const entries = Object.entries(builtGenerators);
  assert.ok(entries.length > 0);
  let commandCount = 0;
  for (const [id, profile] of entries) {
    commandCount += checkProfile(profile, `dist/generators.json:${id}`);
  }
  const genDir = path.join(world.rootDir, 'menu/generators');
  let sourceCommandCount = 0;
  for (const file of fs.readdirSync(genDir).filter((f) => f.endsWith('.json'))) {
    sourceCommandCount += checkProfile(readJson(world, `menu/generators/${file}`), `menu/generators/${file}`);
  }
  assert.ok(commandCount > 0, 'expected at least one built generator command');
  assert.ok(sourceCommandCount > 0, 'expected at least one source generator command');
});

defineStep('/go/ and /rust/ publish data-page language-guide HTML, Markdown twins, sitemap entries, and canonical headers within 100 rules', (world) => {
  const sitemap = readText(world, 'dist/sitemap.xml');
  const headers = readText(world, 'dist/_headers');
  const ruleCount = headers.split('\n').filter((line) => line.startsWith('/') || line.startsWith('https:')).length;
  assert.ok(ruleCount > 0 && ruleCount <= 100, `expected 1..100 header rules, got ${ruleCount}`);

  for (const slug of ['go', 'rust']) {
    const html = readText(world, `dist/${slug}/index.html`);
    assert.match(html, /<body\b[^>]*data-page="language-guide"/);
    assert.ok(html.includes(`<link rel="canonical" href="https://stack.menu/${slug}/"`));
    const libraryHtml = readText(world, 'dist/library/index.html');
    const cardMatch = [...libraryHtml.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g)].find((m) =>
      m[0].includes(`href="/${slug}/"`)
    );
    assert.ok(cardMatch, `dist/library/index.html missing card for /${slug}/`);
    assert.doesNotMatch(plainHtml(cardMatch[0]), /\b(pre-alpha|alpha|beta|not for production)\b/i);

    const md = readText(world, `dist/${slug}.md`);
    const agentMd = readText(world, `dist/agent-content/${slug}.md`);
    assert.equal(md, agentMd);
    assert.ok(md.split(/\s+/).filter(Boolean).length >= 200);

    const sitemapMatches = sitemap.split(`<loc>https://stack.menu/${slug}/</loc>`).length - 1;
    assert.equal(sitemapMatches, 1);

    for (const target of [`/${slug}.md`, `/agent-content/${slug}.md`]) {
      assert.ok(headers.includes(`${target}\n  Link: <https://stack.menu/${slug}/>; rel="canonical"`));
    }
  }
});

defineStep('dist/llms.txt links /go/ and /rust/ only under Language stack guides', (world) => {
  const llms = readText(world, 'dist/llms.txt');
  const sections = markdownSections(llms).filter((s) => s.level === 2);
  const langSections = sections.filter((s) => s.title === 'Language stack guides');
  assert.equal(langSections.length, 1);
  for (const route of ['/go/', '/rust/']) {
    assert.ok(langSections[0].text.includes(`(${route})`), `Language stack guides missing (${route})`);
    for (const section of sections) {
      if (section === langSections[0]) continue;
      assert.ok(!section.text.includes(`(${route})`), `unexpected (${route}) under ${section.title}`);
    }
  }
});

defineStep('/go/ and /rust/ include profile links, tool defaults, commands, review dates, independence policy, tagged source URLs, and plain prose', (world) => {
  const guides = [
    { slug: 'go', profiles: ['go-service', 'go-cli'] },
    { slug: 'rust', profiles: ['rust-service', 'rust-cli'] },
  ];
  for (const guide of guides) {
    const html = readText(world, `dist/${guide.slug}/index.html`);
    const htmlText = plainHtml(html);
    const md = readText(world, `dist/${guide.slug}.md`);
    const mdProse = md.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
    for (const profileId of guide.profiles) {
      const record = readJson(world, `dist/stacks/${profileId}/record.json`);
      assert.ok(html.includes(`/stacks/${profileId}/`), `${guide.slug} missing /stacks/${profileId}/`);
      assert.ok(html.includes(record.reviewed), `${guide.slug} missing reviewed date ${record.reviewed}`);
      assert.ok(html.includes(record.evidence_status), `${guide.slug} missing profile evidence status`);
      assert.ok(html.includes(record.generators.reviewed_on), `${guide.slug} missing generator review date`);
      assert.ok(html.includes(record.generators.evidence_status), `${guide.slug} missing generator evidence status`);
      for (const sp of record.generators.starting_points) {
        const expected = sp.commands?.length ? sp.commands : sp.command_details.map((d) => d.run);
        assert.ok(expected.length > 0, `${profileId} starting point ${sp.name} missing commands`);
        for (const cmd of expected) {
          assert.ok(htmlText.includes(cmd.replace(/\s+/g, ' ').trim()), `${guide.slug} missing starting command for ${sp.name}: ${cmd}`);
        }
      }
      assert.ok(html.includes(record.verification_commands[0]), `${guide.slug} missing verification command`);
    }
    assert.ok(html.includes('Paid sponsor of stack.menu'), `${guide.slug} missing sponsor label policy`);
    assert.ok(html.includes('utm_source=stackmenu'), `${guide.slug} missing utm_source=stackmenu`);
    assert.ok(!mdProse.includes('\u2014'), `${guide.slug}.md must not contain em dashes`);
    assert.ok(!mdProse.includes('!'), `${guide.slug}.md must not contain exclamation marks outside code`);
  }
});
