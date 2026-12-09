import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const require = createRequire(import.meta.url);
const {Then, setDefaultTimeout} = require('@cucumber/cucumber');
setDefaultTimeout(115000);

const root = process.cwd();
const P = 'agent-check-preview-startup-retry: ';
const tail = text => String(text).split('\n').slice(-40).join('\n');

const cache = new Map();
function drive(mode) {
  if (cache.has(mode)) return cache.get(mode);
  const helper = path.join(root, 'features', 'steps', 'agent-check-preview-startup-retry__driver', 'driver.py');
  const r = spawnSync('python3', ['-I', helper, root, mode, process.execPath], {encoding: 'utf8', timeout: 90000});
  assert.equal(r.status, 0, `${P}the driver (python3 -I ${helper} ${mode}) exited ${r.status}\n${tail(r.stderr)}`);
  const outcome = JSON.parse(r.stdout.trim().split('\n').pop());
  cache.set(mode, outcome);
  return outcome;
}
const describe = outcome => JSON.stringify(outcome);

Then(P + 'entering the preview returns the origin URL and the stub dropped one connection before serving llms.txt', function () {
  const outcome = drive('drop');
  assert.equal(outcome.raised, undefined, `${P}entering the preview raised ${outcome.raised}: ${outcome.message}; outcome ${describe(outcome)}`);
  assert.match(outcome.origin, /^http:\/\/127\.0\.0\.1:\d+$/, `${P}unexpected origin; outcome ${describe(outcome)}`);
  assert.equal(outcome.log[0], 'dropped', `${P}the stub did not drop the first connection; outcome ${describe(outcome)}`);
  assert.ok(outcome.log.some(line => line === 'served /llms.txt'), `${P}the stub never served /llms.txt after the dropped connection; outcome ${describe(outcome)}`);
});

Then(P + 'entering the preview succeeds after roughly 15 seconds and returns the origin URL', function () {
  const outcome = drive('slow');
  assert.equal(outcome.raised, undefined, `${P}entering the preview raised ${outcome.raised}: ${outcome.message}; outcome ${describe(outcome)}`);
  assert.match(outcome.origin, /^http:\/\/127\.0\.0\.1:\d+$/, `${P}unexpected origin; outcome ${describe(outcome)}`);
  assert.ok(outcome.entered >= 14 && outcome.entered <= 25, `${P}entry took ${outcome.entered} s; expected roughly 15 s (14 to 25)`);
  assert.ok(outcome.log.some(line => line === 'served /llms.txt'), `${P}the stub never served /llms.txt; outcome ${describe(outcome)}`);
});

Then(P + 'entering the preview raises the startup-exit error in under 5 seconds', function () {
  const outcome = drive('exit');
  assert.equal(outcome.raised, 'RuntimeError', `${P}entering the preview raised ${outcome.raised}, entered ${outcome.entered}; outcome ${describe(outcome)}`);
  assert.match(outcome.message, /Stack Menu preview exited during startup/, `${P}unexpected error text ${JSON.stringify(outcome.message)}; outcome ${describe(outcome)}`);
  assert.ok(outcome.elapsed < 5, `${P}the call took ${outcome.elapsed} s; expected under 5 s`);
});
