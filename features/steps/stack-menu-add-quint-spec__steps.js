import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { When, Then } = require('@cucumber/cucumber');

const prefix = 'stack-menu-add-quint-spec:';
const intentDir = path.join('.kogen', 'intents', 'stack-menu-add-quint-spec');
const quintDir = path.join('spec', 'quint');

const recorder = `
const fs = require('node:fs');
try {
  const script = fs.realpathSync(process.argv[1]).split(require('node:path').sep).join('/');
  if (script.endsWith('@informalsystems/quint/dist/src/cli.js')) {
    fs.appendFileSync(process.env.STACK_MENU_QUINT_LOG, JSON.stringify(process.argv.slice(2)) + '\\n');
  }
} catch {}
`;

function deliveredModel() {
  if (!fs.existsSync(quintDir)) return null;
  const expected = fs.readFileSync(path.join(intentDir, 'model.qnt'));
  const name = fs.readdirSync(quintDir)
    .filter((entry) => entry.endsWith('.qnt'))
    .find((entry) => fs.readFileSync(path.join(quintDir, entry)).equals(expected));
  return name ? path.resolve(quintDir, name) : null;
}

function invariantNames() {
  const intent = fs.readFileSync(path.join(intentDir, 'intent.md'), 'utf8');
  return /^Model: .* invariants=(\S+)/m.exec(intent)[1].split(',');
}

function runCheck() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'smq-'));
  const preload = path.join(temp, 'record.cjs');
  const log = path.join(temp, 'calls.jsonl');
  fs.writeFileSync(preload, recorder);
  fs.writeFileSync(log, '');
  const env = { ...process.env, STACK_MENU_QUINT_LOG: log };
  env.NODE_OPTIONS = `${process.env.NODE_OPTIONS || ''} --require "${preload}"`.trim();
  delete env.NODE_TEST_CONTEXT;
  const result = spawnSync('sh', ['spec/check.sh'], { env, encoding: 'utf8', timeout: 100000, maxBuffer: 32 * 1024 * 1024 });
  const calls = fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
  fs.rmSync(temp, { recursive: true, force: true });
  return { status: result.status, output: `${result.stdout}${result.stderr}`, calls };
}

function simulations(world) {
  return world.run.calls.filter((args) => args.includes('run')
    && args.some((arg) => world.model && path.resolve(arg) === world.model));
}

When(`${prefix} the spec check \`sh spec\\/check.sh\` runs`, { timeout: 110000 }, function () {
  this.model = deliveredModel();
  this.run = runCheck();
});

When(`${prefix} the spec check runs while one invariant of the model no longer holds`, { timeout: 110000 }, function () {
  this.model = deliveredModel();
  if (!this.model) {
    this.run = runCheck();
    return;
  }
  const [name] = invariantNames();
  const original = fs.readFileSync(this.model, 'utf8');
  const broken = original.replace(new RegExp(`\\bval\\s+${name}\\s*=`), `val ${name} = false\n  val unchecked_${name} =`);
  assert.notEqual(broken, original, `model does not define ${name}`);
  try {
    fs.writeFileSync(this.model, broken);
    this.run = runCheck();
  } finally {
    fs.writeFileSync(this.model, original);
  }
});

Then(`${prefix} the check passes`, function () {
  assert.equal(this.run.status, 0, this.run.output.slice(-4000));
});

Then(`${prefix} the check fails`, function () {
  assert.notEqual(this.run.status, 0, `spec/check.sh passed:\n${this.run.output.slice(-4000)}`);
});

Then(`${prefix} spec\\/quint\\/ holds a byte copy of the Intent's model`, function () {
  assert.ok(this.model, 'no .qnt file in spec/quint/ equals the Intent model.qnt');
});

Then(`${prefix} Quint simulated that model from spec\\/quint\\/`, function () {
  assert.ok(this.model, 'no .qnt file in spec/quint/ equals the Intent model.qnt');
  assert.ok(simulations(this).length > 0, `no "quint run" of ${this.model}; recorded calls: ${JSON.stringify(this.run.calls)}`);
});

Then(`${prefix} the simulation checked every invariant the Intent names`, function () {
  const names = invariantNames();
  const checked = simulations(this).map((args) => args.join(' '));
  const missing = names.filter((name) => !checked.some((line) => new RegExp(`\\b${name}\\b`).test(line)));
  assert.deepEqual(missing, [], `invariants not checked: ${missing.join(', ')}`);
});

Then(`${prefix} the existing living specification tests also ran`, function () {
  assert.match(this.run.output, /living specification traceability/);
});
