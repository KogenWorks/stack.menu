import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const distPath = (...parts) => path.join(process.cwd(), 'dist', ...parts);
const readDist = (...parts) => fs.readFileSync(distPath(...parts), 'utf8');

function markdownSections(md) {
  const sections = [{ title: '', body: [] }];
  for (const line of md.split('\n')) {
    const match = /^## (.+)$/.exec(line);
    if (match) sections.push({ title: `## ${match[1].trim()}`, body: [] });
    else sections[sections.length - 1].body.push(line);
  }
  return sections.map((s) => ({ title: s.title, text: s.body.join('\n') }));
}

test('blood guide: HTML, Markdown twins, sitemap, headers, and curated profile separation', () => {
  for (const rel of ['blood/index.html', 'blood.md', 'agent-content/blood.md']) {
    assert.ok(fs.existsSync(distPath(rel)), `missing dist/${rel}`);
    assert.ok(readDist(rel).trim().length > 0, `empty dist/${rel}`);
  }
  const html = readDist('blood/index.html');
  const titleMatch = /<title>([^<]+)<\/title>/.exec(html);
  assert.ok(titleMatch && /blood/i.test(titleMatch[1]));
  const descMatch = /<meta\s+name="description"\s+content="([^"]+)"/.exec(html);
  assert.ok(descMatch && descMatch[1].trim().length > 20);
  assert.ok(html.includes('<link rel="canonical" href="https://stack.menu/blood/"'));
  assert.ok(html.includes('<link rel="alternate" type="text/markdown" href="/agent-content/blood.md"'));

  const sitemap = readDist('sitemap.xml');
  assert.ok(sitemap.includes('<loc>https://stack.menu/blood/</loc>'));

  const headers = readDist('_headers');
  const ruleCount = headers.split('\n').filter((line) => line.startsWith('/') || line.startsWith('https:')).length;
  assert.ok(ruleCount > 0 && ruleCount <= 100);
  for (const target of ['/blood.md', '/agent-content/blood.md']) {
    assert.ok(headers.includes(`${target}\n  Link: <https://stack.menu/blood/>; rel="canonical"`));
  }

  const index = JSON.parse(readDist('selection-index.json'));
  assert.equal(index.profiles.length, 16);
  assert.ok(!index.profiles.some((p) => p.id === 'blood' || /blood/i.test(p.language || '')));
  assert.ok(!/\bblood\b/i.test(readDist('recommendations.json')));
});

test('blood guide: warning, review date, tagged primary sources, independence note, and prose rules', () => {
  const html = readDist('blood/index.html');
  assert.match(html, /do not use.*production/i);
  assert.match(html, /pre-alpha/i);
  assert.match(html, /ownership/i);
  assert.match(html, /unaudited/i);
  assert.ok(html.includes('2026-12-26'));
  assert.match(html, /self-hosted/i);
  assert.ok(html.includes('Paid sponsor of stack.menu'));

  const taggedSources = [
    'https://blood-lang.org/?utm_source=stackmenu',
    'https://blood-lang.org/llms.txt?utm_source=stackmenu',
    'https://github.com/anomalyco/blood?utm_source=stackmenu',
  ];
  for (const rel of ['blood/index.html', 'blood.md', 'agent-content/blood.md']) {
    const content = readDist(rel);
    for (const url of taggedSources) {
      assert.ok(content.includes(url), `dist/${rel} missing ${url}`);
    }
  }

  const md = readDist('blood.md');
  const noCode = md.replace(/```[\s\S]*?```/g, '');
  assert.ok(!noCode.includes('—'));
  assert.ok(!noCode.includes('!'));
  assert.ok(!md.includes('HarBuzz'));
  for (const token of [
    'needs { ... }', 'provide', 'race', '@derive', 'std.Json', 'http.Api', 'sql.Row',
    'blood check', 'blood test', '--replay', 'verify', 'wasm-ld', 'wgpu-native', 'ui.web',
    'HarfBuzz', 'tui', 'terminal', 'vt', 'motion', 'sql', 'bsqlite', 'pg', 'redis', 'kv',
    'http', 'grpc', 'jsonrpc', 'otel', 'metrics', 'toml', 'yaml', 'csv', 'cbor', 'msgpack',
    'proto', 'std.compress', 'lz4', 'xz', 'snappy', 'zip', 'tar', 'regex', 'diff', 'fuzzy',
    'syntax', 'image', 'audio', 'color', 'math', 'skills/blood/SKILL.md', 'llms.txt',
    'blood guide', 'blood guide std', 'blood lsp', 'editors/',
    '/stacks/go-service/', '/stacks/go-cli/', '/stacks/rust-service/', '/stacks/rust-cli/',
    '/stacks/elixir-phoenix-liveview/',
  ]) {
    assert.ok(md.includes(token), `dist/blood.md missing ${token}`);
  }
});

test('blood guide: bsqlite is described as partial, not as a SQLite implementation', () => {
  for (const rel of ['blood/index.html', 'blood.md', 'agent-content/blood.md']) {
    const content = readDist(rel);
    assert.ok(content.includes('partial SQLite 3 reader, transaction engine and WAL writer written in Blood'), `dist/${rel} missing the bsqlite description`);
    assert.ok(!content.includes('a SQLite implementation written in Blood'), `dist/${rel} overstates bsqlite`);
  }
});

test('blood guide: llms.txt lists /blood/ under Language stack guides only', () => {
  const sections = markdownSections(readDist('llms.txt'));
  const target = sections.find((s) => s.title === '## Language stack guides');
  const rec = sections.find((s) => s.title === '## How recommendations and sponsorship work');
  const pub = sections.find((s) => s.title === '## Public site resources');
  assert.ok(target && rec && pub);
  assert.ok(target.text.includes('(/blood/)'));
  assert.ok(!rec.text.includes('(/blood/)'));
  assert.ok(!pub.text.includes('(/blood/)'));
});
