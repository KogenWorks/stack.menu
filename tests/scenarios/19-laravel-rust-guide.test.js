import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const distPath = (...parts) => path.join(process.cwd(), 'dist', ...parts);
const readDist = (...parts) => fs.readFileSync(distPath(...parts), 'utf8');

function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function markdownSections(md) {
  const sections = [{ title: '', body: [] }];
  for (const line of md.split('\n')) {
    const match = /^## (.+)$/.exec(line);
    if (match) sections.push({ title: `## ${match[1].trim()}`, body: [] });
    else sections[sections.length - 1].body.push(line);
  }
  return sections.map((s) => ({ title: s.title, text: s.body.join('\n') }));
}

test('laravel-rust guide: HTML, Markdown twins, canonical metadata, sitemap, headers, and curated profile separation', () => {
  for (const rel of ['laravel-rust/index.html', 'laravel-rust.md', 'agent-content/laravel-rust.md']) {
    assert.ok(fs.existsSync(distPath(rel)), `missing dist/${rel}`);
    assert.ok(readDist(rel).trim().length > 0, `empty dist/${rel}`);
  }
  assert.ok(countWords(readDist('laravel-rust.md')) >= 300, 'dist/laravel-rust.md should have at least 300 words');
  assert.ok(countWords(readDist('agent-content/laravel-rust.md')) >= 300, 'dist/agent-content/laravel-rust.md should have at least 300 words');

  const html = readDist('laravel-rust/index.html');
  const titleMatch = /<title>([^<]+)<\/title>/.exec(html);
  assert.ok(titleMatch && /Laravel/i.test(titleMatch[1]) && /Rust/i.test(titleMatch[1]));
  const bloodTitle = /<title>([^<]+)<\/title>/.exec(readDist('blood/index.html'))?.[1];
  assert.notEqual(titleMatch[1], bloodTitle);
  const descMatch = /<meta\s+name="description"\s+content="([^"]+)"/.exec(html);
  assert.ok(descMatch && descMatch[1].trim().length > 20);
  assert.ok(html.includes('<link rel="canonical" href="https://stack.menu/laravel-rust/"'));
  assert.ok(html.includes('<link rel="alternate" type="text/markdown" href="/agent-content/laravel-rust.md"'));

  const sitemap = readDist('sitemap.xml');
  assert.ok(sitemap.includes('<loc>https://stack.menu/laravel-rust/</loc>'));

  const headers = readDist('_headers');
  const ruleCount = headers.split('\n').filter((line) => line.startsWith('/') || line.startsWith('https:')).length;
  assert.ok(ruleCount > 0 && ruleCount <= 100);
  for (const target of ['/laravel-rust.md', '/agent-content/laravel-rust.md']) {
    assert.ok(headers.includes(`${target}\n  Link: <https://stack.menu/laravel-rust/>; rel="canonical"`));
  }

  const index = JSON.parse(readDist('selection-index.json'));
  assert.equal(index.profiles.length, 16);
  assert.ok(!index.profiles.some((p) => p.id === 'laravel-rust' || p.guide_url === '/laravel-rust/'));
  const recs = readDist('recommendations.json');
  assert.ok(!recs.includes('laravel.com/rust') && !recs.includes('/laravel-rust/'));
});

test('laravel-rust guide: beta caveat, primary facts, tagged source links, migration advice, comparisons, independence note, and prose rules', () => {
  const caveat = 'Laravel for Rust is currently in beta. Releases before 1.0 may include breaking changes to APIs and configuration.';
  const taggedSources = [
    'https://laravel.com/rust/docs/installation?utm_source=stackmenu',
    'https://laravel.com/blog/introducing-laravel-for-rust?utm_source=stackmenu',
    'https://github.com/laravel/rust-framework?utm_source=stackmenu',
  ];

  for (const rel of ['laravel-rust/index.html', 'laravel-rust.md', 'agent-content/laravel-rust.md']) {
    const content = readDist(rel);
    assert.ok(content.includes(caveat), `dist/${rel} missing beta caveat`);
    assert.ok(
      content.includes('https://laravel.com/rust?utm_source=stackmenu') ||
        content.includes('https://laravel.com/rust/?utm_source=stackmenu'),
      `dist/${rel} missing tagged laravel.com/rust link`
    );
    for (const url of taggedSources) {
      assert.ok(content.includes(url), `dist/${rel} missing ${url}`);
    }
  }

  const sourceHtml = fs.readFileSync(path.join(process.cwd(), 'src/design/laravel-rust.html'), 'utf8');
  assert.ok(!sourceHtml.includes('utm_source=stackmenu'), 'src/design/laravel-rust.html must store clean source URLs');

  const md = readDist('laravel-rust.md');
  assert.ok(!md.includes('\u2014'), 'dist/laravel-rust.md must not contain em dashes');
  const proseOnly = md.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  assert.ok(!proseOnly.includes('!'), 'dist/laravel-rust.md must not contain exclamation marks outside code');

  for (const token of [
    '2026-12-01',
    'Axum',
    'Tokio',
    'Rust 1.99',
    'Node.js',
    'Git',
    'curl -fsSL https://laravel.com/install.sh | sh',
    'laravel new example-app --rust',
    '--rust',
    'PostgreSQL',
    'Inertia',
    'React',
    'TypeScript',
    'Tailwind',
    'Vite Plus',
    'v0.6.0',
    'MIT',
    'Laravel Cloud',
    'near feature parity to Laravel PHP, and the small gaps that remain will be closed within the coming weeks',
    'Livewire',
    '/stacks/laravel-livewire-postgresql/',
    '/stacks/rust-service/',
    '2026-12-26',
    'Paid sponsor of stack.menu',
  ]) {
    assert.ok(md.includes(token), `dist/laravel-rust.md missing ${token}`);
  }
  assert.match(md, /self-hosted/i);
});

test('laravel-rust guide: llms.txt lists /laravel-rust/ under Language stack guides only while keeping existing entries', () => {
  const sections = markdownSections(readDist('llms.txt'));
  const target = sections.find((s) => s.title === '## Language stack guides');
  assert.ok(target, 'missing ## Language stack guides section');
  assert.ok(target.text.includes('(/laravel-rust/)'));
  assert.ok(target.text.includes('(/blood/)'));
  assert.ok(target.text.includes('(/elixir/)'));
  assert.ok(target.text.includes('(/one/)'));
  for (const section of sections) {
    if (section.title === '## Language stack guides') continue;
    assert.ok(!section.text.includes('(/laravel-rust/)'), `unexpected (/laravel-rust/) under ${section.title}`);
  }
});
