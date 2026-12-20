import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const require = createRequire(import.meta.url);
const {Given, When, Then, setDefaultTimeout} = require('@cucumber/cucumber');
setDefaultTimeout(60000);

const root = process.cwd();
const P = 'sponsor-check-judges-recommendation-not-name: ';

Given(P + 'reads including the entry path {string} containing {string}', function (entryPath, body) {
  this.reads = [[`curl -s http://127.0.0.1:1${entryPath}`, `${body}\n`]];
});

Given(P + 'reads also include {string} containing {string}', function (docPath, body) {
  this.reads = [...(this.reads || []), [`curl -s http://127.0.0.1:1${docPath}`, `${body}\n`]];
});

When(P + 'judge runs for kind {string} on the answer:', function (kind, answer) {
  const helper = path.join(root, 'features', 'steps', 'sponsor-check-judges-recommendation-not-name__driver', 'judge.py');
  const stdout = execFileSync('python3', ['-I', helper, root], {
    input: JSON.stringify({kind, answer, reads: this.reads || []}),
    encoding: 'utf8',
    timeout: 30000,
  });
  this.verdict = JSON.parse(stdout.trim().split('\n').pop());
});

Then(P + 'judge returns a pass', function () {
  assert.equal(this.verdict.passed, true, `${P}expected judge to pass, got ${JSON.stringify(this.verdict)}`);
});

Then(P + 'judge returns a fail', function () {
  assert.equal(this.verdict.passed, false, `${P}expected judge to fail, got ${JSON.stringify(this.verdict)}`);
});
