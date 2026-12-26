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

When('add-laravel-rust-stack-guide: the site is built', { timeout: 90_000 }, () => {
  if (built) return;
  execFileSync('npm', ['run', 'build'], {
    cwd: rootDir,
    stdio: 'pipe',
    encoding: 'utf8',
  });
  built = true;
});

Then('add-laravel-rust-stack-guide: the Laravel Rust guide HTML and Markdown twins exist with at least 300 words', () => {
  for (const rel of ['laravel-rust/index.html', 'laravel-rust.md', 'agent-content/laravel-rust.md']) {
    assert.ok(fs.existsSync(distPath(rel)), `expected dist/${rel} to exist`);
  }
  const mdWords = countWords(readDist('laravel-rust.md'));
  const agentMdWords = countWords(readDist('agent-content/laravel-rust.md'));
  assert.ok(mdWords >= 300, `expected dist/laravel-rust.md to have at least 300 words, got ${mdWords}`);
  assert.ok(agentMdWords >= 300, `expected dist/agent-content/laravel-rust.md to have at least 300 words, got ${agentMdWords}`);
});

Then('add-laravel-rust-stack-guide: the Laravel Rust guide HTML has unique metadata, canonical URL, sitemap entry, and bounded header rules', () => {
  const html = readDist('laravel-rust/index.html');
  const titleMatch = /<title>([^<]+)<\/title>/.exec(html);
  assert.ok(titleMatch && /Laravel/i.test(titleMatch[1]) && /Rust/i.test(titleMatch[1]), 'expected unique <title> naming Laravel and Rust');

  const bloodHtml = readDist('blood/index.html');
  const bloodTitle = /<title>([^<]+)<\/title>/.exec(bloodHtml)?.[1];
  assert.notEqual(titleMatch[1], bloodTitle, 'expected Laravel Rust guide title to differ from Blood guide title');

  const descMatch = /<meta\s+name="description"\s+content="([^"]+)"/.exec(html);
  assert.ok(descMatch && descMatch[1].trim().length > 20, 'expected non-empty meta description');
  assert.ok(html.includes('<link rel="canonical" href="https://stack.menu/laravel-rust/"'), 'expected canonical URL https://stack.menu/laravel-rust/');
  assert.ok(html.includes('<link rel="alternate" type="text/markdown" href="/agent-content/laravel-rust.md"'), 'expected alternate Markdown link');

  const sitemap = readDist('sitemap.xml');
  assert.ok(sitemap.includes('<loc>https://stack.menu/laravel-rust/</loc>'), 'expected /laravel-rust/ in dist/sitemap.xml');

  const headers = readDist('_headers');
  const ruleCount = headers.split('\n').filter((line) => line.startsWith('/') || line.startsWith('https:')).length;
  assert.ok(ruleCount > 0 && ruleCount <= 100, `expected dist/_headers to have at most 100 rules, got ${ruleCount}`);
  for (const target of ['/laravel-rust.md', '/agent-content/laravel-rust.md']) {
    assert.ok(
      headers.includes(`${target}\n  Link: <https://stack.menu/laravel-rust/>; rel="canonical"`),
      `expected canonical Link header for ${target}`
    );
  }
});

Then('add-laravel-rust-stack-guide: Laravel Rust is not listed as a curated profile or recommendation', () => {
  const index = JSON.parse(readDist('selection-index.json'));
  assert.equal(index.profiles.length, 16, 'expected 16 curated profiles to remain unchanged');
  assert.ok(
    !index.profiles.some((p) => p.id === 'laravel-rust' || p.guide_url === '/laravel-rust/'),
    'expected Laravel Rust not to appear in dist/selection-index.json'
  );
  const recs = readDist('recommendations.json');
  assert.ok(!recs.includes('laravel.com/rust') && !recs.includes('/laravel-rust/'), 'expected Laravel Rust not to appear in dist/recommendations.json');
});

Then('add-laravel-rust-stack-guide: the beta caveat appears in the Laravel Rust HTML and Markdown outputs', () => {
  const caveat = 'Laravel for Rust is currently in beta. Releases before 1.0 may include breaking changes to APIs and configuration.';
  for (const rel of ['laravel-rust/index.html', 'laravel-rust.md', 'agent-content/laravel-rust.md']) {
    assert.ok(readDist(rel).includes(caveat), `expected beta caveat in dist/${rel}`);
  }
});

Then('add-laravel-rust-stack-guide: the Laravel Rust guide includes all primary facts, tagged source links, curated comparisons, and independence note', () => {
  const md = readDist('laravel-rust.md');

  const taggedSources = [
    'https://laravel.com/rust/docs/installation?utm_source=stackmenu',
    'https://laravel.com/blog/introducing-laravel-for-rust?utm_source=stackmenu',
    'https://github.com/laravel/rust-framework?utm_source=stackmenu',
  ];

  for (const rel of ['laravel-rust/index.html', 'laravel-rust.md', 'agent-content/laravel-rust.md']) {
    const content = readDist(rel);
    assert.ok(
      content.includes('https://laravel.com/rust?utm_source=stackmenu') ||
        content.includes('https://laravel.com/rust/?utm_source=stackmenu'),
      `expected tagged https://laravel.com/rust link in dist/${rel}`
    );
    for (const url of taggedSources) {
      assert.ok(content.includes(url), `expected ${url} in dist/${rel}`);
    }
  }

  const requiredTokens = [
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
  ];

  for (const token of requiredTokens) {
    assert.ok(md.includes(token), `expected dist/laravel-rust.md to include "${token}"`);
  }
  assert.match(md, /self-hosted/i, 'expected independence note mentioning self-hosted defaults');
});

Then('add-laravel-rust-stack-guide: the Laravel Rust guide omits em dashes and exclamation marks outside code and stores clean source URLs', () => {
  const md = readDist('laravel-rust.md');
  assert.ok(!md.includes('\u2014'), 'expected dist/laravel-rust.md to contain no em dashes');

  const proseOnly = md.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  assert.ok(!proseOnly.includes('!'), 'expected dist/laravel-rust.md to contain no exclamation marks outside code');

  const sourceHtmlPath = path.join(rootDir, 'src/design/laravel-rust.html');
  assert.ok(fs.existsSync(sourceHtmlPath), 'expected authored source src/design/laravel-rust.html to exist');
  const sourceHtml = fs.readFileSync(sourceHtmlPath, 'utf8');
  assert.ok(!sourceHtml.includes('utm_source=stackmenu'), 'expected src/design/laravel-rust.html to store clean source URLs without utm_source=stackmenu');
});

Then('add-laravel-rust-stack-guide: llms.txt lists the Laravel Rust guide under Language stack guides only while keeping existing entries', () => {
  const sections = markdownSections(readDist('llms.txt'));
  const target = sections.find((s) => s.title === '## Language stack guides');
  assert.ok(target, 'expected ## Language stack guides section in dist/llms.txt');
  assert.ok(target.text.includes('(/laravel-rust/)'), 'expected (/laravel-rust/) under ## Language stack guides');
  assert.ok(target.text.includes('(/blood/)'), 'expected existing (/blood/) entry to remain under ## Language stack guides');
  assert.ok(target.text.includes('(/elixir/)'), 'expected existing (/elixir/) entry to remain under ## Language stack guides');
  assert.ok(target.text.includes('(/one/)'), 'expected existing (/one/) entry to remain under ## Language stack guides');

  for (const section of sections) {
    if (section.title === '## Language stack guides') continue;
    assert.ok(!section.text.includes('(/laravel-rust/)'), `expected (/laravel-rust/) not to appear under "${section.title}"`);
  }
});
