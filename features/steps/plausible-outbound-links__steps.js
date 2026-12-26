import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const P = 'plausible-outbound-links: ';

// Runs the real tracker script against minimal browser globals for one page address.
function run(address) {
  const page = new URL(address);
  const window = {};
  const appended = [];
  vm.runInNewContext(fs.readFileSync('public/analytics.js', 'utf8'), {
    window,
    URL,
    location: {
      href: page.href,
      origin: page.origin,
      protocol: page.protocol,
      host: page.host,
      hostname: page.hostname,
      pathname: page.pathname,
      search: page.search,
      hash: page.hash,
    },
    document: {
      createElement: (tagName) => ({ tagName }),
      head: { appendChild: (element) => appended.push(element) },
    },
  });
  return { address: page.href, window, appended };
}

Given(P + 'public\\/analytics.js runs on a page at {string}', function (address) {
  this.tracker = run(address);
});

Then(P + 'the Plausible options are:', function (table) {
  const options = this.tracker.window.plausible?.o;
  assert.ok(options, `${P}plausible.init received no options`);
  const expected = Object.fromEntries(
    Object.entries(table.rowsHash()).map(([name, value]) => [name, value === 'true'])
  );
  const actual = Object.fromEntries(
    Object.entries(options).filter(([name]) => name !== 'transformRequest')
  );
  assert.deepEqual(actual, expected);
  assert.equal(this.tracker.appended.length, 1, `${P}the tracker script must be added once`);
  assert.match(this.tracker.appended[0].src, /^https:\/\/plausible\.io\//);
});

Then(
  P + 'transformRequest sends that visit, referred from {string}, as {string} referred from {string}',
  function (referrer, visited, sentReferrer) {
    const transform = this.tracker.window.plausible?.o?.transformRequest;
    assert.equal(typeof transform, 'function', `${P}transformRequest is missing`);
    const event = transform({ n: 'pageview', u: this.tracker.address, r: referrer });
    assert.equal(event.u, visited);
    assert.equal(event.r, sentReferrer);
  }
);

Then(P + 'on a page at {string} it sets up no Plausible tracker', function (address) {
  const { window, appended } = run(address);
  assert.equal(window.plausible, undefined, `${P}plausible was set up on ${address}`);
  assert.equal(appended.length, 0, `${P}a script was added on ${address}`);
});

Then(P + 'this command exits {int}:', { timeout: 115_000 }, function (status, command) {
  const result = spawnSync('sh', ['-c', command], { encoding: 'utf8', timeout: 110_000 });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.slice(-4000);
  assert.equal(result.status, status, `${P}${command}\n${output}`);
});
