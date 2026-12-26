import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const ROOT = process.cwd();
let built = false;

const distPath = (...parts) => path.join(ROOT, 'dist', ...parts);

const readDist = (...parts) => {
  const file = distPath(...parts);
  assert.ok(fs.existsSync(file), `expected built file to exist: ${path.relative(ROOT, file)}`);
  return fs.readFileSync(file, 'utf8');
};

function markdownSections(md) {
  const sections = [{ title: '', body: [] }];
  for (const line of md.split('\n')) {
    const match = /^## (.+)$/.exec(line);
    if (match) sections.push({ title: `## ${match[1].trim()}`, body: [] });
    else sections[sections.length - 1].body.push(line);
  }
  return sections.map((s) => ({ title: s.title, text: s.body.join('\n') }));
}

Given('add-blood-stack-guide: the site is built', { timeout: 60_000 }, () => {
  if (built) return;
  execFileSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'pipe', encoding: 'utf8' });
  built = true;
});

Then('add-blood-stack-guide: the Blood HTML page and Markdown twins are published', () => {
  for (const rel of ['blood/index.html', 'blood.md', 'agent-content/blood.md']) {
    const file = distPath(rel);
    assert.ok(fs.existsSync(file), `expected dist/${rel} to exist`);
    assert.ok(fs.readFileSync(file, 'utf8').trim().length > 0, `expected dist/${rel} to be non-empty`);
  }
});

Then(
  'add-blood-stack-guide: the Blood HTML page has a unique title, meta description, canonical URL {string}, and alternate Markdown link {string}',
  (canonicalUrl, altMarkdown) => {
    const html = readDist('blood/index.html');
    const titleMatch = /<title>([^<]+)<\/title>/.exec(html);
    assert.ok(titleMatch && /blood/i.test(titleMatch[1]), 'dist/blood/index.html must have a Blood-specific <title>');
    const descMatch = /<meta\s+name="description"\s+content="([^"]+)"/.exec(html);
    assert.ok(descMatch && descMatch[1].trim().length > 20, 'dist/blood/index.html must have a meta description');
    assert.ok(
      html.includes(`<link rel="canonical" href="${canonicalUrl}"`),
      `dist/blood/index.html must declare canonical URL ${canonicalUrl}`
    );
    assert.ok(
      html.includes(`<link rel="alternate" type="text/markdown" href="${altMarkdown}"`),
      `dist/blood/index.html must declare alternate Markdown link ${altMarkdown}`
    );
  }
);

Then('add-blood-stack-guide: the sitemap includes {string}', (entry) => {
  const sitemap = readDist('sitemap.xml');
  assert.ok(sitemap.includes(entry), `dist/sitemap.xml must include ${entry}`);
});

Then(
  'add-blood-stack-guide: the Pages headers include canonical Link rules for the Blood Markdown files within 100 rules',
  () => {
    const headers = readDist('_headers');
    const ruleCount = headers
      .split('\n')
      .filter((line) => line.startsWith('/') || line.startsWith('https:')).length;
    assert.ok(ruleCount > 0 && ruleCount <= 100, `expected dist/_headers to have 1..100 rules, got ${ruleCount}`);
    for (const target of ['/blood.md', '/agent-content/blood.md']) {
      assert.ok(
        headers.includes(`${target}\n  Link: <https://stack.menu/blood/>; rel="canonical"`),
        `dist/_headers must include canonical Link header for ${target}`
      );
    }
  }
);

Then('add-blood-stack-guide: the 16 curated profiles in selection-index and recommendations remain free of Blood', () => {
  const index = JSON.parse(readDist('selection-index.json'));
  assert.equal(index.profiles.length, 16, 'dist/selection-index.json must keep exactly 16 curated profiles');
  assert.ok(
    !index.profiles.some((p) => p.id === 'blood' || /blood/i.test(p.language || '')),
    'Blood must not be added to dist/selection-index.json'
  );
  const recRaw = readDist('recommendations.json');
  assert.ok(!/\bblood\b/i.test(recRaw), 'Blood must not be added to dist/recommendations.json');
});

Then(
  'add-blood-stack-guide: the Blood HTML page states the pre-alpha production warning, ownership gaps, unaudited crypto and TLS, and review date {string}',
  (reviewDate) => {
    const html = readDist('blood/index.html');
    assert.match(html, /do not use.*production/i, 'dist/blood/index.html must warn not to use Blood in production');
    assert.match(html, /pre-alpha/i, 'dist/blood/index.html must state pre-alpha status');
    assert.match(html, /ownership/i, 'dist/blood/index.html must mention ownership checker gaps');
    assert.match(html, /unaudited/i, 'dist/blood/index.html must mention unaudited cryptography and TLS');
    assert.ok(html.includes(reviewDate), `dist/blood/index.html must include review date ${reviewDate}`);
  }
);

Then(
  'add-blood-stack-guide: the Blood HTML page and Markdown twins tag primary source links with {string}',
  (utmParam) => {
    const expectedUrls = [
      `https://blood-lang.org/?${utmParam}`,
      `https://blood-lang.org/llms.txt?${utmParam}`,
      `https://github.com/anomalyco/blood?${utmParam}`,
    ];
    for (const rel of ['blood/index.html', 'blood.md', 'agent-content/blood.md']) {
      const content = readDist(rel);
      for (const url of expectedUrls) {
        assert.ok(content.includes(url), `dist/${rel} must include tagged primary source URL ${url}`);
      }
    }
  }
);

Then(
  'add-blood-stack-guide: the Blood HTML page states the self-hosted-first independence note with {string}',
  (sponsorLabel) => {
    const html = readDist('blood/index.html');
    assert.match(html, /self-hosted/i, 'dist/blood/index.html must state self-hosted-first defaults');
    assert.ok(html.includes(sponsorLabel), `dist/blood/index.html must include "${sponsorLabel}"`);
  }
);

Then('add-blood-stack-guide: the Blood Markdown guide contains no em dashes or exclamation marks outside code blocks', () => {
  const md = readDist('blood.md');
  const noCode = md.replace(/```[\s\S]*?```/g, '');
  assert.ok(!noCode.includes('—'), 'dist/blood.md must not contain em dashes outside code blocks');
  assert.ok(!noCode.includes('!'), 'dist/blood.md must not contain exclamation marks outside code blocks');
});

Then(
  'add-blood-stack-guide: the Blood Markdown guide lists the required technical tokens, HarfBuzz spelling, agent workflow paths, and Go, Rust, and Elixir stack links',
  () => {
    const md = readDist('blood.md');
    const requiredTokens = [
      'needs { ... }',
      'provide',
      'race',
      '@derive',
      'std.Json',
      'http.Api',
      'sql.Row',
      'blood check',
      'blood test',
      '--replay',
      'verify',
      'wasm-ld',
      'wgpu-native',
      'ui.web',
      'HarfBuzz',
      'tui',
      'terminal',
      'vt',
      'motion',
      'sql',
      'bsqlite',
      'pg',
      'redis',
      'kv',
      'http',
      'grpc',
      'jsonrpc',
      'otel',
      'metrics',
      'toml',
      'yaml',
      'csv',
      'cbor',
      'msgpack',
      'proto',
      'std.compress',
      'lz4',
      'xz',
      'snappy',
      'zip',
      'tar',
      'regex',
      'diff',
      'fuzzy',
      'syntax',
      'image',
      'audio',
      'color',
      'math',
      'skills/blood/SKILL.md',
      'llms.txt',
      'blood guide',
      'blood guide std',
      'blood lsp',
      'editors/',
      '/stacks/go-service/',
      '/stacks/go-cli/',
      '/stacks/rust-service/',
      '/stacks/rust-cli/',
      '/stacks/elixir-phoenix-liveview/',
    ];
    for (const token of requiredTokens) {
      assert.ok(md.includes(token), `dist/blood.md must mention ${token}`);
    }
    assert.ok(!md.includes('HarBuzz'), 'dist/blood.md must spell HarfBuzz correctly, not HarBuzz');
  }
);

Then(
  'add-blood-stack-guide: the agent index links {string} under {string} outside {string} and {string}',
  (linkFragment, targetSection, recSection, publicSection) => {
    const llms = readDist('llms.txt');
    const sections = markdownSections(llms);
    const target = sections.find((s) => s.title === targetSection);
    const rec = sections.find((s) => s.title === recSection);
    const pub = sections.find((s) => s.title === publicSection);
    assert.ok(target, `dist/llms.txt must contain section ${targetSection}`);
    assert.ok(rec, `dist/llms.txt must contain section ${recSection}`);
    assert.ok(pub, `dist/llms.txt must contain section ${publicSection}`);
    assert.ok(target.text.includes(linkFragment), `${targetSection} in dist/llms.txt must link ${linkFragment}`);
    assert.ok(!rec.text.includes(linkFragment), `${recSection} in dist/llms.txt must not contain ${linkFragment}`);
    assert.ok(!pub.text.includes(linkFragment), `${publicSection} in dist/llms.txt must not contain ${linkFragment}`);
  }
);
