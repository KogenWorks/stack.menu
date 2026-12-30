import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const distPath = (...parts) => path.join(process.cwd(), 'dist', ...parts);
const readDist = (...parts) => fs.readFileSync(distPath(...parts), 'utf8');
const readJson = (...parts) => JSON.parse(fs.readFileSync(path.join(process.cwd(), ...parts), 'utf8'));

function markdownSections(md) {
  const sections = [{ title: '', body: [] }];
  for (const line of md.split('\n')) {
    const match = /^## (.+)$/.exec(line);
    if (match) sections.push({ title: `## ${match[1].trim()}`, body: [] });
    else sections[sections.length - 1].body.push(line);
  }
  return sections.map((s) => ({ title: s.title, text: s.body.join('\n') }));
}

test('elixir guide: HTML, Markdown twins, canonical metadata, sitemap, headers, and unchanged curated profiles', () => {
  for (const rel of ['elixir/index.html', 'elixir.md', 'agent-content/elixir.md']) {
    assert.ok(fs.existsSync(distPath(rel)), `missing dist/${rel}`);
    assert.ok(readDist(rel).trim().length > 0, `empty dist/${rel}`);
  }
  const html = readDist('elixir/index.html');
  const titleMatch = /<title>([^<]+)<\/title>/.exec(html);
  assert.ok(titleMatch && /elixir/i.test(titleMatch[1]));
  const homeTitle = /<title>([^<]+)<\/title>/.exec(readDist('index.html'));
  assert.notEqual(titleMatch[1], homeTitle?.[1]);
  const descMatch = /<meta\s+name="description"\s+content="([^"]+)"/.exec(html);
  assert.ok(descMatch && descMatch[1].trim().length > 20);
  assert.ok(html.includes('<link rel="canonical" href="https://stack.menu/elixir/"'));
  assert.ok(html.includes('<link rel="alternate" type="text/markdown" href="/agent-content/elixir.md"'));
  assert.ok(html.includes('<main id="main">'));

  const sitemap = readDist('sitemap.xml');
  assert.ok(sitemap.includes('<loc>https://stack.menu/elixir/</loc>'));

  const headers = readDist('_headers');
  const ruleCount = headers.split('\n').filter((line) => line.startsWith('/') || line.startsWith('https:')).length;
  assert.ok(ruleCount > 0 && ruleCount <= 100);
  for (const target of ['/elixir.md', '/agent-content/elixir.md']) {
    assert.ok(headers.includes(`${target}\n  Link: <https://stack.menu/elixir/>; rel="canonical"`));
  }

  const index = JSON.parse(readDist('selection-index.json'));
  assert.equal(index.profiles.length, 16);
  const profiles = readJson('menu/profiles.json');
  assert.equal(Object.keys(profiles).length, 16);
  assert.ok(fs.existsSync(distPath('stacks/elixir-phoenix-liveview/index.html')));
});

test('elixir guide: verbatim overview, snapshot sections, dates, attribution, normalized links, and starting commands', () => {
  const html = readDist('elixir/index.html');
  const profiles = readJson('menu/profiles.json');
  const research = readJson('menu/inputs/research/elixir.json')[0];
  assert.ok(html.includes(profiles['elixir-phoenix-liveview'].summary));
  for (const item of research.choose_when) assert.ok(html.includes(item));
  for (const item of research.avoid_when) assert.ok(html.includes(item));
  assert.ok(html.includes('/stacks/elixir-phoenix-liveview/'));

  for (const token of [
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
    'elixir-LICENSE.txt',
    'elixir-NOTICE.txt',
    'https://stack.menu/elixir/#foundation-stack',
    'https://stack.menu/elixir.md',
    'https://stack.menu/elixir/#boundary-checks',
  ]) {
    assert.ok(html.includes(token), `dist/elixir/index.html missing ${token}`);
  }
  assert.ok(!html.includes('href="/variants/reference.html"'));
  assert.ok(!html.includes('href="/setup.md"'));
  assert.ok(!html.includes('https://elixir.menu'));
  assert.ok(!html.includes('does not replace elixir.menu'));

  for (const file of ['app-types.json', 'stack.json', 'runtime.json', 'optional.json']) {
    const data = readJson('menu/inputs/elixir', file);
    assert.ok(html.includes(data.reviewed), `missing reviewed date from ${file}`);
  }

  for (const cmd of [
    'mix format',
    'mix format --check-formatted',
    'mix compile --warnings-as-errors',
    'mix test',
    'mix phx.server',
  ]) {
    assert.ok(html.includes(cmd), `missing starting command: ${cmd}`);
  }
  assert.match(html, /starting commands/i);
});

test('elixir guide: self-hosted-first policy, outbound tagging, prose checks, and llms.txt placement', () => {
  const html = readDist('elixir/index.html');
  assert.ok(html.includes('Defaults are open-source or self-hosted tools wherever a team can reasonably run them.'));
  assert.match(html, /payments,\s*email relay/i);
  assert.match(html, /names none/i);
  assert.ok(html.includes('Paid sponsor of stack.menu'));

  const expectedTagged = [
    'https://hexdocs.pm/phoenix/up_and_running.html?utm_source=stackmenu',
    'https://hexdocs.pm/oban/Oban.html?utm_source=stackmenu',
    'https://hexdocs.pm/elixir/Enum.html?utm_source=stackmenu',
  ];
  for (const rel of ['elixir/index.html', 'elixir.md', 'agent-content/elixir.md']) {
    const content = readDist(rel);
    for (const url of expectedTagged) {
      assert.ok(content.includes(url), `dist/${rel} missing ${url}`);
    }
  }

  const md = readDist('elixir.md');
  const noCode = md.replace(/```[\s\S]*?```/g, '').replaceAll('File.stream!', 'File.stream');
  assert.ok(!noCode.includes('—'));
  assert.ok(!noCode.includes('!'));

  const sections = markdownSections(readDist('llms.txt'));
  const langSections = sections.filter((s) => s.title === '## Language stack guides');
  assert.equal(langSections.length, 1);
  const rec = sections.find((s) => s.title === '## How recommendations and sponsorship work');
  const pub = sections.find((s) => s.title === '## Public site resources');
  assert.ok(rec && pub);
  assert.ok(langSections[0].text.includes('(/elixir/)'));
  assert.ok(!rec.text.includes('(/elixir/)'));
  assert.ok(!pub.text.includes('(/elixir/)'));
});
