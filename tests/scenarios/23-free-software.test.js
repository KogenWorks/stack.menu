import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { routeContext } from '../../lib/router.js';

const ROOT = path.resolve(import.meta.dirname, '..', '..');

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function makeTempRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stack-menu-free-'));
  fs.mkdirSync(path.join(dir, 'menu'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'dist'), { recursive: true });
  fs.copyFileSync(
    path.join(ROOT, 'menu', 'product-policy.json'),
    path.join(dir, 'menu', 'product-policy.json'),
  );
  fs.copyFileSync(
    path.join(ROOT, 'menu', 'recommendations.json'),
    path.join(dir, 'menu', 'recommendations.json'),
  );
  fs.writeFileSync(path.join(dir, 'dist', 'index.html'), '<main><p>Clean stack guide.</p></main>');
  return dir;
}

function runCheck(dir) {
  return spawnSync('python3', [path.join(ROOT, 'scripts', 'check-free-software.py'), dir], {
    encoding: 'utf8',
  });
}

test('API recommendations use Hono on a self-run Node server with tradeoffs and no Cloudflare Workers route', () => {
  const rec = JSON.parse(read('dist/recommendations.json'));
  const hono = rec.alternatives.find((a) => a.id === 'hono-node-api');
  assert.ok(hono, 'missing hono-node-api alternative');
  assert.equal(hono.label, 'Hono on a Node server you run');
  assert.match(hono.choose_when, /MIT/);
  assert.match(hono.caveat, /runs, updates and scales the server/);
  assert.match(hono.caveat, /where the team puts it rather than worldwide/);
  assert.match(hono.caveat, /storage, queues and background work are services the team runs/);
  assert.equal(rec.alternatives.find((a) => a.id === 'hono-workers-api'), undefined);

  const routed = JSON.stringify(routeContext({ goal: 'choose', use_case: 'api-service' }));
  assert.doesNotMatch(routed, /cloudflare/i);
  assert.match(routed, /Hono on a Node server you run/);
});

test('object storage, durable work and containers name the free self-run choices', () => {
  const ts = read('dist/stacks/typescript-next-node/guide.md');
  assert.match(ts, /SeaweedFS/);
  assert.match(ts, /Temporal/);
  assert.match(ts, /Docker Engine or Podman/);
  assert.match(ts, /Docker Desktop is never required/);
  assert.doesNotMatch(ts, /\binngest\b/i);

  const rust = read('dist/stacks/rust-service/guide.md');
  assert.match(rust, /job record in PostgreSQL/);
  assert.match(rust, /Temporal/);
  assert.match(rust, /experimental/);
  assert.doesNotMatch(rust, /\brestate\b/i);

  const elixir = read('dist/elixir.md');
  assert.match(elixir, /free open-source Oban/);
  assert.doesNotMatch(elixir, /oban pro/i);
});

test('sponsorship rule matches across sponsors page, Markdown copy, llms.txt, llms-full.txt and menu/README.md', () => {
  const rule = 'the guide explains how to choose a provider and names none.';
  for (const rel of [
    'dist/sponsors/index.html',
    'dist/sponsors.md',
    'dist/llms.txt',
    'dist/llms-full.txt',
    'menu/README.md',
  ]) {
    const content = read(rel).replace(/\*\*/g, '').replace(/\s+/g, ' ');
    assert.ok(content.includes(rule), `${rel} missing updated sponsorship rule`);
    assert.doesNotMatch(content, /any pick the guide makes is unpaid/i, `${rel} still contains old unpaid pick rule`);
  }

  const sponsorsHtml = read('dist/sponsors/index.html');
  assert.match(sponsorsHtml, /carrier’s tracking API/);
  assert.doesNotMatch(sponsorsHtml, /easypost/i);
  assert.match(sponsorsHtml, /Paid sponsor of stack\.menu/);
  assert.match(sponsorsHtml, /href="\/sponsors\/bruno\/"/);
});

test('free-software check passes on real repo and fails on paid or unrecorded products', () => {
  const out = execFileSync('python3', [path.join(ROOT, 'scripts', 'check-free-software.py'), ROOT], {
    encoding: 'utf8',
  });
  assert.match(out, /^OK:/);

  const paidDir = makeTempRepo();
  try {
    fs.writeFileSync(
      path.join(paidDir, 'dist', 'bad.md'),
      'Use Inngest for background jobs in this stack.\n',
    );
    const res = runCheck(paidDir);
    assert.equal(res.status, 1);
    assert.match(res.stdout, /dist\/bad\.md/);
    assert.match(res.stdout, /Inngest/);
  } finally {
    fs.rmSync(paidDir, { recursive: true, force: true });
  }

  const unrecordedDir = makeTempRepo();
  try {
    const recPath = path.join(unrecordedDir, 'menu', 'recommendations.json');
    const rec = JSON.parse(fs.readFileSync(recPath, 'utf8'));
    rec.alternatives.push({
      id: 'mystery-db',
      label: 'MysteryDB',
      profile_id: null,
      use_cases: ['api-service'],
      choose_when: 'Testing unrecorded product rejection.',
      caveat: 'Test only.',
      sources: [],
    });
    fs.writeFileSync(recPath, JSON.stringify(rec, null, 2));
    const res = runCheck(unrecordedDir);
    assert.equal(res.status, 1);
    assert.match(res.stdout, /menu\/recommendations\.json/);
    assert.match(res.stdout, /mystery-db/);
  } finally {
    fs.rmSync(unrecordedDir, { recursive: true, force: true });
  }

  const sponsorDir = makeTempRepo();
  try {
    fs.writeFileSync(
      path.join(sponsorDir, 'dist', 'sponsor.md'),
      'Optional tool: Bruno — **Paid sponsor of stack.menu**.\n',
    );
    const res = runCheck(sponsorDir);
    assert.equal(res.status, 0, res.stdout + res.stderr);
  } finally {
    fs.rmSync(sponsorDir, { recursive: true, force: true });
  }
});
