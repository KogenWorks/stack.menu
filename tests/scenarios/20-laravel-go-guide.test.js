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

test('laravel-go guide: HTML, Markdown twins, canonical metadata, sitemap, headers, and curated profile separation', () => {
  for (const rel of ['laravel-go/index.html', 'laravel-go.md', 'agent-content/laravel-go.md']) {
    assert.ok(fs.existsSync(distPath(rel)), `missing dist/${rel}`);
    assert.ok(readDist(rel).trim().length > 0, `empty dist/${rel}`);
  }
  assert.ok(countWords(readDist('laravel-go.md')) >= 300, 'dist/laravel-go.md should have at least 300 words');
  assert.ok(countWords(readDist('agent-content/laravel-go.md')) >= 300, 'dist/agent-content/laravel-go.md should have at least 300 words');

  const html = readDist('laravel-go/index.html');
  const titleMatch = /<title>([^<]+)<\/title>/.exec(html);
  assert.ok(titleMatch && /Laravel/i.test(titleMatch[1]) && /\bGo\b/i.test(titleMatch[1]));
  const bloodTitle = /<title>([^<]+)<\/title>/.exec(readDist('blood/index.html'))?.[1];
  const rustTitle = /<title>([^<]+)<\/title>/.exec(readDist('laravel-rust/index.html'))?.[1];
  assert.notEqual(titleMatch[1], bloodTitle);
  assert.notEqual(titleMatch[1], rustTitle);
  const descMatch = /<meta\s+name="description"\s+content="([^"]+)"/.exec(html);
  assert.ok(descMatch && descMatch[1].trim().length > 20);
  assert.ok(html.includes('<link rel="canonical" href="https://stack.menu/laravel-go/"'));
  assert.ok(html.includes('<link rel="alternate" type="text/markdown" href="/agent-content/laravel-go.md"'));

  const sitemap = readDist('sitemap.xml');
  assert.ok(sitemap.includes('<loc>https://stack.menu/laravel-go/</loc>'));

  const headers = readDist('_headers');
  const ruleCount = headers.split('\n').filter((line) => line.startsWith('/') || line.startsWith('https:')).length;
  assert.ok(ruleCount > 0 && ruleCount <= 100);
  for (const target of ['/laravel-go.md', '/agent-content/laravel-go.md']) {
    assert.ok(headers.includes(`${target}\n  Link: <https://stack.menu/laravel-go/>; rel="canonical"`));
  }

  const index = JSON.parse(readDist('selection-index.json'));
  assert.equal(index.profiles.length, 16);
  assert.ok(!index.profiles.some((p) => p.id === 'laravel-go' || p.guide_url === '/laravel-go/'));
  const recs = readDist('recommendations.json');
  assert.ok(!recs.includes('laravel.com/go') && !recs.includes('/laravel-go/'));
});

test('laravel-go guide: beta caveat, primary facts, tagged source links, migration advice, comparisons, independence note, and prose rules', () => {
  const caveat = 'Laravel for Go is currently in beta. Releases before 1.0 may include breaking changes to APIs and configuration.';
  const taggedSources = [
    'https://laravel.com/go/docs/installation?utm_source=stackmenu',
    'https://laravel.com/blog/introducing-laravel-for-go?utm_source=stackmenu',
    'https://pkg.go.dev/go.laravel.com?utm_source=stackmenu',
    'https://github.com/laravel/go-framework?utm_source=stackmenu',
  ];

  for (const rel of ['laravel-go/index.html', 'laravel-go.md', 'agent-content/laravel-go.md']) {
    const content = readDist(rel);
    assert.ok(content.includes(caveat), `dist/${rel} missing beta caveat`);
    assert.ok(
      content.includes('https://laravel.com/go?utm_source=stackmenu') ||
        content.includes('https://laravel.com/go/?utm_source=stackmenu'),
      `dist/${rel} missing tagged laravel.com/go link`
    );
    for (const url of taggedSources) {
      assert.ok(content.includes(url), `dist/${rel} missing ${url}`);
    }
  }

  const sourceHtml = fs.readFileSync(path.join(process.cwd(), 'src/design/laravel-go.html'), 'utf8');
  assert.ok(!sourceHtml.includes('utm_source=stackmenu'), 'src/design/laravel-go.html must store clean source URLs');

  const md = readDist('laravel-go.md');
  assert.ok(!md.includes('\u2014'), 'dist/laravel-go.md must not contain em dashes');
  const proseOnly = md.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  assert.ok(!proseOnly.includes('!'), 'dist/laravel-go.md must not contain exclamation marks outside code');

  for (const token of [
    '2026-12-02',
    'net/http',
    'http.Handler',
    'Go 1.27',
    'Node.js',
    'Git',
    'curl -fsSL https://laravel.com/install.sh | sh',
    'laravel new example-app --go',
    '--go',
    'PostgreSQL',
    'Inertia',
    'React',
    'TypeScript',
    'Tailwind',
    'Vite Plus',
    'v0.7.0',
    'go.laravel.com',
    'MIT',
    'Laravel Cloud',
    'Background work is not durable: Laravel does not retry failures, and a process crash loses in-flight tasks.',
    'not durable',
    'Livewire',
    '/stacks/laravel-livewire-postgresql/',
    '/stacks/go-service/',
    '2026-12-27',
    'Paid sponsor of stack.menu',
  ]) {
    assert.ok(md.includes(token), `dist/laravel-go.md missing ${token}`);
  }
  assert.match(md, /pull requests/i);
  assert.match(md, /self-hosted/i);
});

test('laravel-go guide: llms.txt lists /laravel-go/ under Language stack guides only while keeping existing entries', () => {
  const sections = markdownSections(readDist('llms.txt'));
  const target = sections.find((s) => s.title === '## Language stack guides');
  assert.ok(target, 'missing ## Language stack guides section');
  assert.ok(target.text.includes('(/laravel-go/)'));
  assert.ok(target.text.includes('(/blood/)'));
  assert.ok(target.text.includes('(/elixir/)'));
  assert.ok(target.text.includes('(/laravel-rust/)'));
  assert.ok(target.text.includes('(/one/)'));
  for (const section of sections) {
    if (section.title === '## Language stack guides') continue;
    assert.ok(!section.text.includes('(/laravel-go/)'), `unexpected (/laravel-go/) under ${section.title}`);
  }
});
