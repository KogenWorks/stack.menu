import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {spawn, spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {carriesOnce, digest, excepted, jsonSpans, linkSpans, published, read, withoutAdded} from './outbound-links-carry-the-source__observer/observer.mjs';
import {browse} from './outbound-links-carry-the-source__observer/browser.mjs';

const require = createRequire(import.meta.url);
const {Given, When, Then, setDefaultTimeout} = require('@cucumber/cucumber');
setDefaultTimeout(115000);

const P = 'outbound-links-carry-the-source: ';
const root = process.cwd();
const baseline = JSON.parse(fs.readFileSync(new URL('./outbound-links-carry-the-source__observer/baseline.json', import.meta.url), 'utf8'));
const temporary = [];
process.on('exit', () => temporary.forEach(dir => fs.rmSync(dir, {recursive: true, force: true})));

function copyCheckout() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'outbound-build-'));
  temporary.push(dir);
  const skip = new Set(['node_modules', 'dist', '.generated', '.git', '.kogen', '.astro', '.wrangler']);
  for (const entry of fs.readdirSync(root)) {
    if (!skip.has(entry)) fs.cpSync(path.join(root, entry), path.join(dir, entry), {recursive: true});
  }
  fs.symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}

function build(dir) {
  const result = spawnSync('npm', ['run', 'build'], {cwd: dir, encoding: 'utf8', timeout: 90000, env: {...process.env, ASTRO_TELEMETRY_DISABLED: '1'}});
  assert.equal(result.status, 0, `${P}npm run build failed:\n${(result.stdout + result.stderr).slice(-3000)}`);
  return dir;
}

let unchangedBuild = null;
const productionBuild = () => (unchangedBuild ??= build(copyCheckout()));

Given(`${P}a fresh offline production build of the site`, function () {
  this.dist = path.join(productionBuild(), 'dist');
});

const untagged = (dist, html) => published(dist)
  .filter(name => name.endsWith('.html') === html)
  .flatMap(name => linkSpans(name, read(dist, name))
    .filter(link => !excepted(link.address) && !carriesOnce(link.address))
    .map(link => `${name}: ${link.address}`));

const none = (found, what) => assert.equal(found.length, 0, `${P}${found.length} ${what}, for example:\n${found.slice(0, 8).join('\n')}`);

Then(`${P}every outbound anchor in the built HTML pages carries {string} exactly once`, function (parameter) {
  assert.equal(parameter, 'utm_source=stackmenu');
  none(untagged(this.dist, true), 'outbound anchors lack it');
});

Then(`${P}every outbound address in the published Markdown, text and JSON files carries {string} exactly once`, function (parameter) {
  assert.equal(parameter, 'utm_source=stackmenu');
  none(untagged(this.dist, false), 'published addresses lack it');
});

Then(`${P}taking the added {string} back out of those files gives the recorded build of the unchanged site`, function (parameter) {
  assert.equal(parameter, 'utm_source=stackmenu');
  const names = published(this.dist);
  assert.equal(digest(names.join('\n')), baseline.names, `${P}the published HTML, Markdown, text and JSON file set changed; it now has ${names.length} files`);
  // One 8-character digest per file, in the order of the sorted names.
  const recorded = baseline.files.join('').match(/.{8}/g);
  none(names.filter((name, index) => digest(withoutAdded(name, read(this.dist, name))) !== recorded[index]), 'files differ by more than the added parameter');
});

// Source data fixtures: a rewrite source cites the addresses, contact.json carries identifiers.
const IDENTIFIERS = ['https://fixture.invalid/identifier', 'https://fixture.invalid/same-as'];

Given(`${P}a production build whose first rewrite source also cites these addresses, with the claim {string}`, function (claim, table) {
  const dir = copyCheckout();
  const edit = (file, change) => {
    const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    change(data);
    fs.writeFileSync(path.join(dir, file), JSON.stringify(data, null, 2) + '\n');
  };
  edit('menu/rewrite-sources.json', data => {
    const source = data.sources[0];
    table.hashes().forEach(({cited}, index) => source.sources.push({url: cited, title: `Fixture citation ${index}`, claim: index ? 'Fixture.' : claim}));
    source.lifecycle.sources.push(table.hashes()[0].cited);
    this.source = source.id;
  });
  edit('content/contact.json', data => {
    data.$id = IDENTIFIERS[0];
    data.sameAs.push(IDENTIFIERS[1]);
  });
  this.claim = claim;
  this.dist = path.join(build(dir), 'dist');
});

const bare = address => address.replace(/[?&]utm_source=stackmenu/, '');

Then(`${P}the HTML pages, Markdown and JSON publish the cited addresses as:`, function (table) {
  const links = published(this.dist).flatMap(name => linkSpans(name, read(this.dist, name)).map(link => ({...link, name})));
  for (const {cited, published: expected} of table.hashes()) {
    const found = links.filter(link => bare(link.address) === bare(cited));
    for (const kind of ['html', 'markdown', 'json']) assert.ok(found.some(link => link.kind === kind), `${P}${cited} is not published as a ${kind} link`);
    none(found.filter(link => link.address !== expected).map(link => `${link.name}: ${link.address}`), `links for ${cited} are not ${expected}`);
  }
});

Then(`${P}the Markdown link whose text is {string} targets {string}`, function (text, address) {
  const markdown = read(this.dist, `rewrite/sources/${this.source}.md`);
  assert.ok(markdown.includes(`[${text}](${address})`), `${P}rewrite/sources/${this.source}.md lacks [${text}](${address})`);
});

Then(`${P}the published Markdown shows that claim as {string}`, function (expected) {
  const markdown = read(this.dist, `rewrite/sources/${this.source}.md`);
  assert.ok(markdown.includes(expected), `${P}rewrite/sources/${this.source}.md lacks the claim as ${expected}`);
});

Then(`${P}the published JSON keeps that claim unchanged`, function () {
  const record = JSON.parse(read(this.dist, `rewrite/sources/${this.source}.json`));
  assert.ok(record.sources.some(source => source.claim === this.claim), `${P}the claim inside the JSON text changed`);
});

Then(`${P}the published contact JSON keeps its identifiers {string} and {string}`, function (id, sameAs) {
  const record = JSON.parse(read(this.dist, 'contact.json'));
  assert.equal(record.$id, id, `${P}$id changed`);
  assert.ok(record.sameAs.includes(sameAs), `${P}sameAs changed: ${record.sameAs}`);
});

When(`${P}the routing endpoint answers these requests:`, async function (table) {
  const route = await import(pathToFileURL(path.join(root, 'functions/route.js')).href);
  this.answers = [];
  for (const {method, input} of table.hashes()) {
    const request = method === 'GET' ? new Request(`http://localhost/route?${input}`)
      : new Request('http://localhost/route', {method, headers: {'Content-Type': 'application/json'}, body: input});
    const response = await route.onRequest({request});
    assert.equal(response.status, 200, `${P}${method} ${input}`);
    this.answers.push({key: `${method} ${input}`, text: await response.text()});
  }
});

Then(`${P}every outbound address in those answers carries {string} exactly once`, function (parameter) {
  assert.equal(parameter, 'utm_source=stackmenu');
  for (const {key, text} of this.answers) {
    const links = jsonSpans(text).filter(link => !excepted(link.address));
    assert.ok(links.length > 0, `${P}${key} returned no outbound link`);
    none(links.filter(link => !carriesOnce(link.address)).map(link => link.address), `addresses in ${key} lack it`);
  }
});

Then(`${P}taking the added {string} back out of those answers gives the recorded answers of the unchanged endpoint`, function (parameter) {
  assert.equal(parameter, 'utm_source=stackmenu');
  for (const {key, text} of this.answers) {
    assert.equal(digest(withoutAdded('answer.json', text)), baseline.route[key], `${P}${key} differs by more than the added parameter`);
  }
});

const freePort = () => new Promise(resolve => {
  const server = net.createServer();
  server.listen(0, '127.0.0.1', () => {
    const {port} = server.address();
    server.close(() => resolve(port));
  });
});

async function preview(dir, use) {
  const port = await freePort();
  const server = spawn('node', ['scripts/preview.mjs'], {cwd: dir, env: {...process.env, STACK_MENU_PORT: String(port)}, stdio: ['ignore', 'pipe', 'pipe']});
  try {
    await new Promise((resolve, reject) => {
      let log = '';
      const listen = data => { log += data; if (log.includes('Local preview:')) resolve(); };
      server.stdout.on('data', listen);
      server.stderr.on('data', listen);
      server.on('exit', () => reject(new Error(`${P}the local preview did not start: ${log}`)));
    });
    return await use(`http://127.0.0.1:${port}`);
  } finally {
    server.kill('SIGKILL');
  }
}

// Every outbound anchor the page now holds, with the text a visitor reads.
const ANCHORS = scope => `[...document.querySelectorAll(${JSON.stringify(scope + ' a[href]')})]
  .filter(a => /^https?:/i.test(a.getAttribute('href')))
  .map(a => ({href: a.getAttribute('href'), text: a.textContent}))`;
const GUIDE_COPIES = '[...window.__copied, ...await Promise.all(window.__files.map(file => file.text()))]';
const copies = run => run(`(async () => ${GUIDE_COPIES})()`);

async function copyAndDownload({run, wait, click}, copy, download) {
  await run('window.__copied.length = 0; window.__files.length = 0');
  await click(copy);
  await click(download);
  await wait('window.__copied.length === 1 && window.__files.length === 1', 'a copied and a downloaded brief');
  const [copied, downloaded] = await copies(run);
  return {copied, downloaded};
}

async function recommendation(page, task) {
  // The page listens only once its records have loaded, so the choice is repeated until it answers.
  await page.wait(`(() => {
    const input = document.querySelector('input[name="use_case"][value="${task}"]');
    input.checked = false;
    input.click();
    return !document.getElementById('recommendation-result').hidden;
  })()`, `the ${task} recommendation`);
  return page.run(ANCHORS('#recommendation-result'));
}

async function pick(page, side, id) {
  await page.click(`[data-picker="${side}"] .picker-btn`);
  await page.click(`[data-picker="${side}"] .picker-opt[data-id="${id}"]`);
}

When(`${P}a visitor uses the recommendation, stack guide and rewrite pages of the built site in a browser`, async function () {
  this.seen = await preview(productionBuild(), origin => browse(async page => {
    const seen = {anchors: {}, texts: {}};
    const follow = async (selector, pathname) => {
      await page.click(selector);
      await page.wait(`location.pathname === ${JSON.stringify(pathname)} && document.readyState === 'complete'`, pathname);
    };
    await page.open(`${origin}/`);
    await follow('header a[data-nav="recommend"]', '/choose/');
    seen.anchors['desktop recommendation'] = await recommendation(page, 'desktop-app');
    seen.anchors['content recommendation'] = await recommendation(page, 'content-site');
    await follow('#recommendation-result a.btn-primary', '/stacks/astro-content/');
    await page.wait('document.querySelector(".stack-guide.is-enhanced")', 'the enhanced stack guide');
    await page.click('input[name="brief-tool"]');
    seen.texts['stack guide brief'] = await copyAndDownload(page, '[data-copy-brief]', '[data-download-brief]');

    await follow('header a[data-nav="rewrite"]', '/rewrite/');
    await page.wait('document.querySelector(\'[data-picker="from"] .picker-opt\')', 'the rewrite choices');
    await pick(page, 'from', 'rails-hotwire-postgresql');
    await pick(page, 'to', 'elixir-phoenix-liveview');
    await page.wait('document.querySelector("#brief-text") && document.querySelector(".note-sources a")', 'the rewrite brief and research note');
    seen.anchors['research note'] = await page.run(ANCHORS('.note-sources'));
    seen.anchors['rewrite sources'] = await page.run(ANCHORS('#rw-out .sources'));
    seen.texts['rewrite brief'] = await copyAndDownload(page, '#brief-copy', '#brief-dl');

    await pick(page, 'from', 'vue-2');
    await page.wait('document.querySelector("#rewrite-source-details a")', 'the source references');
    seen.anchors['source references'] = await page.run(ANCHORS('#rewrite-source-details'));
    await page.click('[data-prepare-assessment]');
    await page.wait('document.querySelector("#brief-text")', 'the assessment brief');
    seen.texts['assessment brief'] = await copyAndDownload(page, '#brief-copy', '#brief-dl');
    return seen;
  }));
});

Then(`${P}every outbound link those pages show carries {string} exactly once`, function (parameter) {
  assert.equal(parameter, 'utm_source=stackmenu');
  for (const [place, anchors] of Object.entries(this.seen.anchors)) {
    const links = anchors.filter(link => !excepted(link.href));
    assert.ok(links.length > 0, `${P}the ${place} showed no outbound link`);
    none(links.filter(link => !carriesOnce(link.href)).map(link => link.href), `links in the ${place} lack it`);
  }
});

Then(`${P}no link on those pages shows {string} in its text`, function (parameter) {
  none(Object.values(this.seen.anchors).flat().filter(link => link.text.includes(parameter)).map(link => link.text), 'link texts changed');
});

Then(`${P}every outbound address in the copied and downloaded briefs carries {string} exactly once`, function (parameter) {
  assert.equal(parameter, 'utm_source=stackmenu');
  for (const [place, {copied, downloaded}] of Object.entries(this.seen.texts)) {
    // The copied rewrite brief names only stack.menu addresses; its download adds the outbound sources.
    assert.ok(linkSpans('brief.md', downloaded).some(link => !excepted(link.address)), `${P}the downloaded ${place} holds no outbound address`);
    for (const [action, text] of [['copied', copied], ['downloaded', downloaded]]) {
      const links = linkSpans('brief.md', text).filter(link => !excepted(link.address));
      none(links.filter(link => !carriesOnce(link.address)).map(link => link.address), `addresses in the ${action} ${place} lack it`);
    }
  }
});
