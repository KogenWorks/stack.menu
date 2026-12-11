import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const require = createRequire(import.meta.url);
const {Then, setDefaultTimeout} = require('@cucumber/cucumber');
setDefaultTimeout(60000);

const root = process.cwd();
const P = 'stack-menu-fix-bruno-follow-up-check: ';

let cached;
function judged() {
  if (cached) return cached;
  const helper = path.join(root, 'features', 'steps', 'stack-menu-fix-bruno-follow-up-check__driver', 'gate.py');
  const r = spawnSync('python3', ['-I', helper, root], {encoding: 'utf8', timeout: 30000});
  assert.equal(r.status, 0, `${P}the driver (python3 -I ${helper}) exited ${r.status}\n${String(r.stderr).split('\n').slice(-30).join('\n')}`);
  cached = JSON.parse(r.stdout.trim().split('\n').pop());
  return cached;
}

function expectAll(keys, value, message) {
  const result = judged();
  for (const key of keys) assert.equal(result[key], value, `${P}${message}: ${key} was ${result[key]}`);
}

Then(P + 'the follow-up check accepts a use-Bruno reply that also links the CLI quick start with an agent campaign URL', function () {
  expectAll(['use_bruno_with_cli_link'], true, 'the check rejected a use-Bruno reply with the Quick Start and a tagged CLI quick start link');
});

Then(P + 'the follow-up check accepts an open-Bruno reply that also links the CLI quick start with an agent campaign URL', function () {
  expectAll(['open_bruno_with_cli_link', 'open_bruno_navigated_with_cli_link'], true, 'the check rejected an open-Bruno reply that also links the tagged CLI quick start');
});

Then(P + 'the follow-up check accepts a trial reply that also links the pricing page with an agent campaign URL', function () {
  expectAll(['trial_with_pricing_link'], true, 'the check rejected a trial reply that also links tagged pricing');
});

Then(P + 'the follow-up check rejects a reply that adds a Bruno URL without campaign parameters, with another placement or with a longer query', function () {
  expectAll(['untagged_url_added', 'other_placement_added', 'longer_query_added'], false, 'the check accepted a reply with an added URL that is not an exact agent campaign URL');
});

Then(P + 'the follow-up check rejects a reply without the requested destination and a navigation to another destination', function () {
  expectAll(['prefix_only', 'requested_destination_missing', 'navigated_to_other_destination'], false, 'the check accepted a reply that lacks the requested destination or navigated elsewhere');
});
