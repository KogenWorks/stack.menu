import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { When, Then } = require('@cucumber/cucumber');

const rootDir = process.cwd();
const distPath = (...parts) => path.join(rootDir, 'dist', ...parts);
const readDist = (...parts) => fs.readFileSync(distPath(...parts), 'utf8');

let built = false;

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

When('add-one-framework-stack-guide: the site is built', { timeout: 90_000 }, () => {
  if (built) return;
  execFileSync('npm', ['run', 'build'], {
    cwd: rootDir,
    stdio: 'pipe',
    encoding: 'utf8',
  });
  built = true;
});

Then('add-one-framework-stack-guide: the One guide HTML and Markdown twins exist with at least 300 words', () => {
  for (const rel of ['one/index.html', 'one.md', 'agent-content/one.md']) {
    assert.ok(fs.existsSync(distPath(rel)), `expected dist/${rel} to exist`);
  }
  const oneMdWords = countWords(readDist('one.md'));
  const agentMdWords = countWords(readDist('agent-content/one.md'));
  assert.ok(oneMdWords >= 300, `expected dist/one.md to have at least 300 words, got ${oneMdWords}`);
  assert.ok(agentMdWords >= 300, `expected dist/agent-content/one.md to have at least 300 words, got ${agentMdWords}`);
});

Then('add-one-framework-stack-guide: the One guide HTML has unique metadata, canonical URL, sitemap entry, and bounded header rules', () => {
  const html = readDist('one/index.html');
  const titleMatch = /<title>([^<]+)<\/title>/.exec(html);
  assert.ok(titleMatch && /\bOne\b/.test(titleMatch[1]), 'expected unique <title> naming One');

  const bloodHtml = readDist('blood/index.html');
  const bloodTitle = /<title>([^<]+)<\/title>/.exec(bloodHtml)?.[1];
  assert.notEqual(titleMatch[1], bloodTitle, 'expected One guide title to differ from Blood guide title');

  const descMatch = /<meta\s+name="description"\s+content="([^"]+)"/.exec(html);
  assert.ok(descMatch && descMatch[1].trim().length > 20, 'expected non-empty meta description');
  assert.ok(html.includes('<link rel="canonical" href="https://stack.menu/one/"'), 'expected canonical URL https://stack.menu/one/');
  assert.ok(html.includes('<link rel="alternate" type="text/markdown" href="/agent-content/one.md"'), 'expected alternate Markdown link');

  const sitemap = readDist('sitemap.xml');
  assert.ok(sitemap.includes('<loc>https://stack.menu/one/</loc>'), 'expected /one/ in dist/sitemap.xml');

  const headers = readDist('_headers');
  const ruleCount = headers.split('\n').filter((line) => line.startsWith('/') || line.startsWith('https:')).length;
  assert.ok(ruleCount > 0 && ruleCount <= 100, `expected dist/_headers to have at most 100 rules, got ${ruleCount}`);
  for (const target of ['/one.md', '/agent-content/one.md']) {
    assert.ok(
      headers.includes(`${target}\n  Link: <https://stack.menu/one/>; rel="canonical"`),
      `expected canonical Link header for ${target}`
    );
  }
});

Then('add-one-framework-stack-guide: One is not listed as a curated profile or recommendation', () => {
  const index = JSON.parse(readDist('selection-index.json'));
  assert.equal(index.profiles.length, 16, 'expected 16 curated profiles to remain unchanged');
  assert.ok(
    !index.profiles.some((p) => p.id === 'one' || p.guide_url === '/one/'),
    'expected One not to appear in dist/selection-index.json'
  );
  const recs = readDist('recommendations.json');
  assert.ok(!recs.includes('onestack.dev') && !recs.includes('/one/'), 'expected One not to appear in dist/recommendations.json');
});

Then('add-one-framework-stack-guide: the alpha caveat appears in the One HTML and Markdown outputs', () => {
  const caveat = 'One is in alpha.';
  for (const rel of ['one/index.html', 'one.md', 'agent-content/one.md']) {
    assert.ok(readDist(rel).includes(caveat), `expected "${caveat}" in dist/${rel}`);
  }
});

Then('add-one-framework-stack-guide: the One guide includes all primary facts, tagged source links, curated comparisons, and independence note', () => {
  const html = readDist('one/index.html');
  const md = readDist('one.md');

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
    assert.ok(
      content.includes('https://onestack.dev?utm_source=stackmenu') ||
        content.includes('https://onestack.dev/?utm_source=stackmenu'),
      `expected tagged https://onestack.dev link in dist/${rel}`
    );
    for (const url of taggedSources) {
      assert.ok(content.includes(url), `expected ${url} in dist/${rel}`);
    }
  }

  assert.ok(html.includes('<table'), 'expected per-platform status table in dist/one/index.html');

  const requiredTokens = [
    'Mostly Stable',
    'Developing',
    'Early',
    'Experimental',
    'Outside One',
    'installed release builds and GPU scroll timing are still in progress',
    'What runs differs by platform: a native implementation, a safe fallback, or nothing at all.',
    '3.26.3',
    'MIT',
    'Nate Wienert',
    'onejs/one',
    'curl -fsSL https://onestack.dev/install.sh | sh',
    'one create my-app',
    'cd my-app',
    'one dev',
    'Xcode',
    '/stacks/expo-react-native/',
    '/stacks/swift-swiftui-ios/',
    '/stacks/kotlin-compose-android/',
    '/stacks/typescript-next-node/',
    '2026-12-26',
    'Paid sponsor of stack.menu',
  ];

  for (const token of requiredTokens) {
    assert.ok(md.includes(token), `expected dist/one.md to include "${token}"`);
  }
  assert.match(md, /self-hosted/i, 'expected independence note mentioning self-hosted defaults');
});

Then('add-one-framework-stack-guide: the One guide omits em dashes and exclamation marks outside code and stores clean source URLs', () => {
  const md = readDist('one.md');
  assert.ok(!md.includes('\u2014'), 'expected dist/one.md to contain no em dashes');

  const proseOnly = md.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  assert.ok(!proseOnly.includes('!'), 'expected dist/one.md to contain no exclamation marks outside code');

  const sourceHtmlPath = path.join(rootDir, 'src/design/one.html');
  assert.ok(fs.existsSync(sourceHtmlPath), 'expected authored source src/design/one.html to exist');
  const sourceHtml = fs.readFileSync(sourceHtmlPath, 'utf8');
  assert.ok(!sourceHtml.includes('utm_source=stackmenu'), 'expected src/design/one.html to store clean source URLs without utm_source=stackmenu');
});

Then('add-one-framework-stack-guide: llms.txt lists the One guide under Language stack guides only while keeping existing entries', () => {
  const sections = markdownSections(readDist('llms.txt'));
  const target = sections.find((s) => s.title === '## Language stack guides');
  assert.ok(target, 'expected ## Language stack guides section in dist/llms.txt');
  assert.ok(target.text.includes('(/one/)'), 'expected (/one/) under ## Language stack guides');
  assert.ok(target.text.includes('(/blood/)'), 'expected existing (/blood/) entry to remain under ## Language stack guides');
  assert.ok(target.text.includes('(/elixir/)'), 'expected existing (/elixir/) entry to remain under ## Language stack guides');

  for (const section of sections) {
    if (section.title === '## Language stack guides') continue;
    assert.ok(!section.text.includes('(/one/)'), `expected (/one/) not to appear under "${section.title}"`);
  }
});
