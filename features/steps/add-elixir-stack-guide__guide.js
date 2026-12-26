import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const rootDir = process.cwd();
const distPath = (...parts) => path.join(rootDir, 'dist', ...parts);
const readDist = (...parts) => fs.readFileSync(distPath(...parts), 'utf8');
const readJson = (...parts) => JSON.parse(fs.readFileSync(path.join(rootDir, ...parts), 'utf8'));

let built = false;

function ensureSiteBuilt() {
  if (built) return;
  execFileSync('npm', ['run', 'build'], { cwd: rootDir, encoding: 'utf8', stdio: 'pipe' });
  built = true;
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

Given('add-elixir-stack-guide: the site is built', { timeout: 115000 }, () => {
  ensureSiteBuilt();
});

Then('add-elixir-stack-guide: the Elixir guide HTML and Markdown twins exist and are non-empty', () => {
  for (const rel of ['elixir/index.html', 'elixir.md', 'agent-content/elixir.md']) {
    const full = distPath(rel);
    assert.ok(fs.existsSync(full), `missing dist/${rel}`);
    assert.ok(fs.readFileSync(full, 'utf8').trim().length > 0, `empty dist/${rel}`);
  }
});

Then('add-elixir-stack-guide: the Elixir guide HTML has a unique title, meta description, canonical URL, and alternate Markdown link', () => {
  const html = readDist('elixir/index.html');
  const titleMatch = /<title>([^<]+)<\/title>/.exec(html);
  assert.ok(titleMatch && /elixir/i.test(titleMatch[1]), 'missing Elixir <title>');
  const homeTitle = /<title>([^<]+)<\/title>/.exec(readDist('index.html'));
  assert.notEqual(titleMatch[1], homeTitle?.[1], 'Elixir title must be unique');
  const descMatch = /<meta\s+name="description"\s+content="([^"]+)"/.exec(html);
  assert.ok(descMatch && descMatch[1].trim().length > 20, 'missing meta description');
  assert.ok(html.includes('<link rel="canonical" href="https://stack.menu/elixir/"'), 'missing canonical URL');
  assert.ok(html.includes('<link rel="alternate" type="text/markdown" href="/agent-content/elixir.md"'), 'missing alternate Markdown link');
  assert.ok(html.includes('<main id="main">'), 'missing <main id="main"> shell');
});

Then('add-elixir-stack-guide: the sitemap lists the Elixir guide canonical URL', () => {
  const sitemap = readDist('sitemap.xml');
  assert.ok(sitemap.includes('<loc>https://stack.menu/elixir/</loc>'), 'dist/sitemap.xml missing /elixir/ entry');
});

Then('add-elixir-stack-guide: the published headers add canonical Link rules for the Elixir Markdown twins within the 100-rule limit', () => {
  const headers = readDist('_headers');
  const ruleCount = headers.split('\n').filter((line) => line.startsWith('/') || line.startsWith('https:')).length;
  assert.ok(ruleCount > 0 && ruleCount <= 100, `expected 1..100 header rules, got ${ruleCount}`);
  for (const target of ['/elixir.md', '/agent-content/elixir.md']) {
    assert.ok(
      headers.includes(`${target}\n  Link: <https://stack.menu/elixir/>; rel="canonical"`),
      `dist/_headers missing canonical Link rule for ${target}`
    );
  }
});

Then('add-elixir-stack-guide: the Elixir guide includes the verbatim Phoenix profile overview and links to the curated profile', () => {
  const html = readDist('elixir/index.html');
  const profiles = readJson('menu/profiles.json');
  const research = readJson('menu/inputs/research/elixir.json')[0];
  assert.ok(html.includes(profiles['elixir-phoenix-liveview'].summary), 'missing verbatim profile summary');
  for (const item of research.choose_when) {
    assert.ok(html.includes(item), `missing verbatim choose_when entry: ${item}`);
  }
  for (const item of research.avoid_when) {
    assert.ok(html.includes(item), `missing verbatim avoid_when entry: ${item}`);
  }
  assert.ok(html.includes('/stacks/elixir-phoenix-liveview/'), 'missing link to /stacks/elixir-phoenix-liveview/');
});

Then('add-elixir-stack-guide: the Elixir guide includes all application paths, foundation stack groups, runtime topics, and optional libraries from the Elixir snapshots', () => {
  const html = readDist('elixir/index.html');
  const requiredTokens = [
    'command-line',
    'library-project',
    'service-project',
    'web-project',
    'data-project',
    'device-project',
    'media-project',
    'Application',
    'Accounts and permissions',
    'Jobs and integrations',
    'Queries and APIs',
    'Testing and deployment',
    'Computation and process state',
    'Lifecycle, naming and coordination',
    'Shared data and hot paths',
    'Accounts and product controls',
    'Files and documents',
    'AI features',
    'Performance and scaling',
  ];
  for (const token of requiredTokens) {
    assert.ok(html.includes(token), `dist/elixir/index.html missing snapshot token: ${token}`);
  }
});

Then('add-elixir-stack-guide: the Elixir guide preserves snapshot review dates, Apache attribution links, and absolute elixir.menu links', () => {
  const html = readDist('elixir/index.html');
  const appTypes = readJson('menu/inputs/elixir/app-types.json');
  const stack = readJson('menu/inputs/elixir/stack.json');
  const runtime = readJson('menu/inputs/elixir/runtime.json');
  const optional = readJson('menu/inputs/elixir/optional.json');
  for (const date of [appTypes.reviewed, stack.reviewed, runtime.reviewed, optional.reviewed]) {
    assert.ok(html.includes(date), `dist/elixir/index.html missing reviewed date ${date}`);
  }
  assert.ok(html.includes('elixir-LICENSE.txt'), 'missing elixir-LICENSE.txt attribution link');
  assert.ok(html.includes('elixir-NOTICE.txt'), 'missing elixir-NOTICE.txt attribution link');
  assert.ok(html.includes('https://elixir.menu/#stack'), 'missing normalized https://elixir.menu/#stack link');
  assert.ok(html.includes('https://elixir.menu/setup.md'), 'missing normalized https://elixir.menu/setup.md link');
  assert.ok(!html.includes('href="/variants/reference.html"'), 'relative /variants/reference.html link must be normalized');
  assert.ok(!html.includes('href="/setup.md"'), 'relative /setup.md link must be normalized');
});

Then('add-elixir-stack-guide: the Elixir guide lists these Mix verification commands as starting commands:', (dataTable) => {
  const html = readDist('elixir/index.html');
  for (const [cmd] of dataTable.raw()) {
    assert.ok(html.includes(cmd), `dist/elixir/index.html missing command: ${cmd}`);
  }
  assert.match(html, /starting commands/i, 'verification commands must be labeled as starting commands');
});

Then('add-elixir-stack-guide: the Elixir guide states the self-hosted-first recommendation policy and sponsor labeling rule', () => {
  const html = readDist('elixir/index.html');
  assert.ok(
    html.includes('Defaults are open-source or self-hosted tools wherever a team can reasonably run them.'),
    'missing self-hosted-first defaults statement'
  );
  assert.match(html, /payments,\s*email relay/i, 'missing non-viable self-hosting examples');
  assert.match(html, /unpaid/i, 'missing unpaid pick statement');
  assert.ok(html.includes('Paid sponsor of stack.menu'), 'missing Paid sponsor of stack.menu label');
});

Then('add-elixir-stack-guide: outbound links in the Elixir HTML and Markdown twins carry the stackmenu source tag', () => {
  const expectedTagged = [
    'https://hexdocs.pm/phoenix/up_and_running.html?utm_source=stackmenu',
    'https://hexdocs.pm/oban/Oban.html?utm_source=stackmenu',
    'https://hexdocs.pm/elixir/Enum.html?utm_source=stackmenu',
  ];
  for (const rel of ['elixir/index.html', 'elixir.md', 'agent-content/elixir.md']) {
    const content = readDist(rel);
    assert.ok(content.includes('utm_source=stackmenu'), `dist/${rel} missing utm_source=stackmenu`);
    for (const url of expectedTagged) {
      assert.ok(content.includes(url), `dist/${rel} missing tagged outbound link ${url}`);
    }
  }
});

Then('add-elixir-stack-guide: newly authored Elixir guide copy contains no em dashes or exclamation marks', () => {
  const md = readDist('elixir.md');
  const noCode = md.replace(/```[\s\S]*?```/g, '').replaceAll('File.stream!', 'File.stream');
  assert.ok(!noCode.includes('—'), 'newly authored Elixir guide copy must not contain em dashes');
  assert.ok(!noCode.includes('!'), 'newly authored Elixir guide copy must not contain exclamation marks');
});

Then('add-elixir-stack-guide: llms.txt lists the Elixir guide only under Language stack guides', () => {
  const sections = markdownSections(readDist('llms.txt'));
  const langSections = sections.filter((s) => s.title === '## Language stack guides');
  assert.equal(langSections.length, 1, 'expected exactly one ## Language stack guides section');
  const target = langSections[0];
  const rec = sections.find((s) => s.title === '## How recommendations and sponsorship work');
  const pub = sections.find((s) => s.title === '## Public site resources');
  assert.ok(rec && pub, 'expected recommendation and public site resources sections in dist/llms.txt');
  assert.ok(target.text.includes('(/elixir/)'), 'dist/llms.txt missing (/elixir/) under ## Language stack guides');
  assert.ok(!rec.text.includes('(/elixir/)'), '(/elixir/) must not appear under ## How recommendations and sponsorship work');
  assert.ok(!pub.text.includes('(/elixir/)'), '(/elixir/) must not appear under ## Public site resources');
});

Then('add-elixir-stack-guide: the 16 curated profiles and Elixir snapshot inputs remain unchanged', () => {
  const index = JSON.parse(readDist('selection-index.json'));
  assert.equal(index.profiles.length, 16, 'expected 16 curated profiles');
  const profiles = readJson('menu/profiles.json');
  assert.equal(Object.keys(profiles).length, 16, 'expected 16 entries in menu/profiles.json');
  assert.ok(fs.existsSync(distPath('stacks/elixir-phoenix-liveview/index.html')), 'curated Phoenix profile must remain');
  const libraryHtml = readDist('library/index.html');
  const compareLinks = [...libraryHtml.matchAll(/<a\b[^>]*href="\/compare\/"[^>]*>([^<]+)<\/a>/g)];
  assert.equal(compareLinks.length, 1, 'dist/library/index.html must keep a single Compare stacks link');
  assert.equal(compareLinks[0][1].trim(), 'Compare stacks');
  assert.ok(fs.existsSync(distPath('sponsors/index.html')), 'dist/sponsors/ must remain');
});
