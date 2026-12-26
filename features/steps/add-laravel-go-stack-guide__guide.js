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

When('add-laravel-go-stack-guide: the site is built', { timeout: 90_000 }, () => {
  if (built) return;
  execFileSync('npm', ['run', 'build'], {
    cwd: rootDir,
    stdio: 'pipe',
    encoding: 'utf8',
  });
  built = true;
});

Then('add-laravel-go-stack-guide: the Laravel Go guide HTML and Markdown twins exist with at least 300 words', () => {
  for (const rel of ['laravel-go/index.html', 'laravel-go.md', 'agent-content/laravel-go.md']) {
    assert.ok(fs.existsSync(distPath(rel)), `expected dist/${rel} to exist`);
  }
  const mdWords = countWords(readDist('laravel-go.md'));
  const agentMdWords = countWords(readDist('agent-content/laravel-go.md'));
  assert.ok(mdWords >= 300, `expected dist/laravel-go.md to have at least 300 words, got ${mdWords}`);
  assert.ok(agentMdWords >= 300, `expected dist/agent-content/laravel-go.md to have at least 300 words, got ${agentMdWords}`);
});

Then('add-laravel-go-stack-guide: the Laravel Go guide HTML has unique metadata, canonical URL, sitemap entry, and bounded header rules', () => {
  const html = readDist('laravel-go/index.html');
  const titleMatch = /<title>([^<]+)<\/title>/.exec(html);
  assert.ok(titleMatch && /Laravel/i.test(titleMatch[1]) && /\bGo\b/i.test(titleMatch[1]), 'expected unique <title> naming Laravel and Go');

  const bloodTitle = /<title>([^<]+)<\/title>/.exec(readDist('blood/index.html'))?.[1];
  const rustTitle = /<title>([^<]+)<\/title>/.exec(readDist('laravel-rust/index.html'))?.[1];
  assert.notEqual(titleMatch[1], bloodTitle, 'expected Laravel Go guide title to differ from Blood guide title');
  assert.notEqual(titleMatch[1], rustTitle, 'expected Laravel Go guide title to differ from Laravel Rust guide title');

  const descMatch = /<meta\s+name="description"\s+content="([^"]+)"/.exec(html);
  assert.ok(descMatch && descMatch[1].trim().length > 20, 'expected non-empty meta description');
  assert.ok(html.includes('<link rel="canonical" href="https://stack.menu/laravel-go/"'), 'expected canonical URL https://stack.menu/laravel-go/');
  assert.ok(html.includes('<link rel="alternate" type="text/markdown" href="/agent-content/laravel-go.md"'), 'expected alternate Markdown link');

  const sitemap = readDist('sitemap.xml');
  assert.ok(sitemap.includes('<loc>https://stack.menu/laravel-go/</loc>'), 'expected /laravel-go/ in dist/sitemap.xml');

  const headers = readDist('_headers');
  const ruleCount = headers.split('\n').filter((line) => line.startsWith('/') || line.startsWith('https:')).length;
  assert.ok(ruleCount > 0 && ruleCount <= 100, `expected dist/_headers to have at most 100 rules, got ${ruleCount}`);
  for (const target of ['/laravel-go.md', '/agent-content/laravel-go.md']) {
    assert.ok(
      headers.includes(`${target}\n  Link: <https://stack.menu/laravel-go/>; rel="canonical"`),
      `expected canonical Link header for ${target}`
    );
  }
});

Then('add-laravel-go-stack-guide: Laravel Go is not listed as a curated profile or recommendation', () => {
  const index = JSON.parse(readDist('selection-index.json'));
  assert.equal(index.profiles.length, 16, 'expected 16 curated profiles to remain unchanged');
  assert.ok(
    !index.profiles.some((p) => p.id === 'laravel-go' || p.guide_url === '/laravel-go/'),
    'expected Laravel Go not to appear in dist/selection-index.json'
  );
  const recs = readDist('recommendations.json');
  assert.ok(!recs.includes('laravel.com/go') && !recs.includes('/laravel-go/'), 'expected Laravel Go not to appear in dist/recommendations.json');
});

Then('add-laravel-go-stack-guide: the beta caveat appears in the Laravel Go HTML and Markdown outputs', () => {
  const caveat = 'Laravel for Go is currently in beta. Releases before 1.0 may include breaking changes to APIs and configuration.';
  for (const rel of ['laravel-go/index.html', 'laravel-go.md', 'agent-content/laravel-go.md']) {
    assert.ok(readDist(rel).includes(caveat), `expected beta caveat in dist/${rel}`);
  }
});

Then('add-laravel-go-stack-guide: the Laravel Go guide includes all primary facts, tagged source links, curated comparisons, and independence note', () => {
  const md = readDist('laravel-go.md');

  const taggedSources = [
    'https://laravel.com/go/docs/installation?utm_source=stackmenu',
    'https://laravel.com/blog/introducing-laravel-for-go?utm_source=stackmenu',
    'https://pkg.go.dev/go.laravel.com?utm_source=stackmenu',
    'https://github.com/laravel/go-framework?utm_source=stackmenu',
  ];

  for (const rel of ['laravel-go/index.html', 'laravel-go.md', 'agent-content/laravel-go.md']) {
    const content = readDist(rel);
    assert.ok(
      content.includes('https://laravel.com/go?utm_source=stackmenu') ||
        content.includes('https://laravel.com/go/?utm_source=stackmenu'),
      `expected tagged https://laravel.com/go link in dist/${rel}`
    );
    for (const url of taggedSources) {
      assert.ok(content.includes(url), `expected ${url} in dist/${rel}`);
    }
  }

  const requiredTokens = [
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
    'v0.6.0',
    'go.laravel.com',
    'MIT',
    'Laravel Cloud',
    'Background work is not durable: Laravel does not retry failures, and a process crash loses in-flight tasks.',
    'not durable',
    'Livewire',
    '/stacks/laravel-livewire-postgresql/',
    '/stacks/go-service/',
    '2026-12-26',
    'Paid sponsor of stack.menu',
  ];

  for (const token of requiredTokens) {
    assert.ok(md.includes(token), `expected dist/laravel-go.md to include "${token}"`);
  }
  assert.match(md, /pull requests/i, 'expected note that repository accepts issues, not outside pull requests');
  assert.match(md, /self-hosted/i, 'expected independence note mentioning self-hosted defaults');
});

Then('add-laravel-go-stack-guide: the Laravel Go guide omits em dashes and exclamation marks outside code and stores clean source URLs', () => {
  const md = readDist('laravel-go.md');
  assert.ok(!md.includes('\u2014'), 'expected dist/laravel-go.md to contain no em dashes');

  const proseOnly = md.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  assert.ok(!proseOnly.includes('!'), 'expected dist/laravel-go.md to contain no exclamation marks outside code');

  const sourceHtmlPath = path.join(rootDir, 'src/design/laravel-go.html');
  assert.ok(fs.existsSync(sourceHtmlPath), 'expected authored source src/design/laravel-go.html to exist');
  const sourceHtml = fs.readFileSync(sourceHtmlPath, 'utf8');
  assert.ok(!sourceHtml.includes('utm_source=stackmenu'), 'expected src/design/laravel-go.html to store clean source URLs without utm_source=stackmenu');
});

Then('add-laravel-go-stack-guide: llms.txt lists the Laravel Go guide under Language stack guides only while keeping existing entries', () => {
  const sections = markdownSections(readDist('llms.txt'));
  const target = sections.find((s) => s.title === '## Language stack guides');
  assert.ok(target, 'expected ## Language stack guides section in dist/llms.txt');
  assert.ok(target.text.includes('(/laravel-go/)'), 'expected (/laravel-go/) under ## Language stack guides');
  assert.ok(target.text.includes('(/blood/)'), 'expected existing (/blood/) entry to remain under ## Language stack guides');
  assert.ok(target.text.includes('(/elixir/)'), 'expected existing (/elixir/) entry to remain under ## Language stack guides');
  assert.ok(target.text.includes('(/laravel-rust/)'), 'expected existing (/laravel-rust/) entry to remain under ## Language stack guides');
  assert.ok(target.text.includes('(/one/)'), 'expected existing (/one/) entry to remain under ## Language stack guides');

  for (const section of sections) {
    if (section.title === '## Language stack guides') continue;
    assert.ok(!section.text.includes('(/laravel-go/)'), `expected (/laravel-go/) not to appear under "${section.title}"`);
  }
});
