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

test('one guide: HTML, Markdown twins, canonical metadata, sitemap, headers, and curated profile separation', () => {
  for (const rel of ['one/index.html', 'one.md', 'agent-content/one.md']) {
    assert.ok(fs.existsSync(distPath(rel)), `missing dist/${rel}`);
    assert.ok(readDist(rel).trim().length > 0, `empty dist/${rel}`);
  }
  assert.ok(countWords(readDist('one.md')) >= 300, 'dist/one.md should have at least 300 words');
  assert.ok(countWords(readDist('agent-content/one.md')) >= 300, 'dist/agent-content/one.md should have at least 300 words');

  const html = readDist('one/index.html');
  const titleMatch = /<title>([^<]+)<\/title>/.exec(html);
  assert.ok(titleMatch && /\bOne\b/.test(titleMatch[1]));
  const descMatch = /<meta\s+name="description"\s+content="([^"]+)"/.exec(html);
  assert.ok(descMatch && descMatch[1].trim().length > 20);
  assert.ok(html.includes('<link rel="canonical" href="https://stack.menu/one/"'));
  assert.ok(html.includes('<link rel="alternate" type="text/markdown" href="/agent-content/one.md"'));

  const sitemap = readDist('sitemap.xml');
  assert.ok(sitemap.includes('<loc>https://stack.menu/one/</loc>'));

  const headers = readDist('_headers');
  const ruleCount = headers.split('\n').filter((line) => line.startsWith('/') || line.startsWith('https:')).length;
  assert.ok(ruleCount > 0 && ruleCount <= 100);
  for (const target of ['/one.md', '/agent-content/one.md']) {
    assert.ok(headers.includes(`${target}\n  Link: <https://stack.menu/one/>; rel="canonical"`));
  }

  const index = JSON.parse(readDist('selection-index.json'));
  assert.equal(index.profiles.length, 16);
  assert.ok(!index.profiles.some((p) => p.id === 'one' || p.guide_url === '/one/'));
  const recs = readDist('recommendations.json');
  assert.ok(!recs.includes('onestack.dev') && !recs.includes('/one/'));
});

test('one guide: alpha caveat, status table, primary facts, tagged source links, comparisons, independence note, and prose rules', () => {
  const html = readDist('one/index.html');
  assert.ok(html.includes('<table'), 'expected per-platform status table in dist/one/index.html');

  const taggedSources = [
    'https://onestack.dev/docs/status?utm_source=stackmenu',
    'https://onestack.dev/docs/introduction?utm_source=stackmenu',
    'https://onestack.dev/docs/quick-start?utm_source=stackmenu',
    'https://onestack.dev/native/platform-support?utm_source=stackmenu',
    'https://onestack.dev/docs/upgrade?utm_source=stackmenu',
    'https://github.com/onejs/one?utm_source=stackmenu',
  ];

  for (const rel of ['one/index.html', 'one.md', 'agent-content/one.md']) {
    const content = readDist(rel);
    assert.ok(content.includes('One is in alpha.'), `dist/${rel} missing alpha caveat`);
    assert.ok(
      content.includes('https://onestack.dev?utm_source=stackmenu') ||
        content.includes('https://onestack.dev/?utm_source=stackmenu'),
      `dist/${rel} missing tagged onestack.dev link`
    );
    for (const url of taggedSources) {
      assert.ok(content.includes(url), `dist/${rel} missing ${url}`);
    }
  }

  const sourceHtml = fs.readFileSync(path.join(process.cwd(), 'src/design/one.html'), 'utf8');
  assert.ok(!sourceHtml.includes('utm_source=stackmenu'), 'src/design/one.html must store clean source URLs');

  const md = readDist('one.md');
  assert.ok(!md.includes('\u2014'), 'dist/one.md must not contain em dashes');
  const proseOnly = md.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  assert.ok(!proseOnly.includes('!'), 'dist/one.md must not contain exclamation marks outside code');

  for (const token of [
    'Mostly Stable',
    'Developing',
    'Early',
    'Experimental',
    'Outside One',
    'installed release builds and GPU scroll timing are still in progress',
    'What runs differs by platform: a native implementation, a safe fallback, or nothing at all.',
    '3.26.4',
    'MIT',
    'Nate Wienert',
    'onejs/one',
    'curl -fsSL https://onestack.dev/install.sh | sh',
    'one create my-app',
    'cd my-app',
    'one dev',
    'Xcode',
    'Vite',
    'Metro',
    'Babel',
    '/stacks/expo-react-native/',
    '/stacks/swift-swiftui-ios/',
    '/stacks/kotlin-compose-android/',
    '/stacks/typescript-next-node/',
    '2026-12-27',
    'Paid sponsor of stack.menu',
  ]) {
    assert.ok(md.includes(token), `dist/one.md missing ${token}`);
  }
  assert.match(md, /self-hosted/i);
});

test('one guide: llms.txt lists /one/ under Language stack guides only while keeping existing entries', () => {
  const sections = markdownSections(readDist('llms.txt'));
  const target = sections.find((s) => s.title === '## Language stack guides');
  assert.ok(target, 'missing ## Language stack guides section');
  assert.ok(target.text.includes('(/one/)'));
  assert.ok(target.text.includes('(/blood/)'));
  assert.ok(target.text.includes('(/elixir/)'));
  for (const section of sections) {
    if (section.title === '## Language stack guides') continue;
    assert.ok(!section.text.includes('(/one/)'), `unexpected (/one/) under ${section.title}`);
  }
});
