import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const require = createRequire(import.meta.url);
const {Then, setDefaultTimeout} = require('@cucumber/cucumber');
setDefaultTimeout(60000);

const root = process.cwd();
const P = 'agent-check-start-follow-up-first: ';

let cached;
function cases() {
  if (cached) return cached;
  const helper = path.join(root, 'features', 'steps', 'agent-check-start-follow-up-first__driver', 'driver.py');
  const r = spawnSync('python3', ['-I', helper, root], {encoding: 'utf8', timeout: 30000});
  assert.equal(r.status, 0, `${P}the driver (python3 -I ${helper}) exited ${r.status}\n${String(r.stderr).split('\n').slice(-30).join('\n')}`);
  cached = JSON.parse(r.stdout.trim().split('\n').pop());
  return cached;
}

Then(P + 'the first case from the case-list function has kind follow_up', function () {
  const list = cases();
  assert.ok(list.length > 0, `${P}the case-list function returned no cases`);
  assert.equal(list[0][0], 'follow_up', `${P}the first case is ${JSON.stringify(list[0])}; expected kind follow_up`);
});

Then(P + 'the case-list function returns exactly eight cases with the expected kind and referral tally', function () {
  const list = cases();
  const tally = {};
  for (const [kind, referral] of list) tally[`${kind}/${referral}`] = (tally[`${kind}/${referral}`] || 0) + 1;
  const expected = {
    'relevant/domain': 2, 'control/domain': 2, 'relevant/guide': 1,
    'existing_client/guide': 1, 'control/guide': 1, 'follow_up/guide': 1,
  };
  assert.equal(list.length, 8, `${P}expected eight cases, got ${list.length}: ${JSON.stringify(list)}`);
  assert.deepEqual(tally, expected, `${P}kind/referral tally was ${JSON.stringify(tally)}`);
});

Then(P + 'the cases after the first are the seven single-session cases in their original order', function () {
  const tail = cases().slice(1);
  const expected = [
    ['relevant', 'domain', 1], ['relevant', 'domain', 2],
    ['control', 'domain', 1], ['control', 'domain', 2],
    ['relevant', 'guide', 1], ['existing_client', 'guide', 1], ['control', 'guide', 1],
  ];
  assert.deepEqual(tail, expected, `${P}the cases after the first were ${JSON.stringify(tail)}`);
});
