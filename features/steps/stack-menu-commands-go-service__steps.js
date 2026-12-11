import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const { Then } = createRequire(import.meta.url)('@cucumber/cucumber');
const P = 'stack-menu-commands-go-service: ';
const profile = 'menu/generators/go-service.json';
const observer = 'features/steps/stack-menu-commands-go-service__observer/check.cjs';

function observe(mode) {
  const result = spawnSync(process.execPath, [observer, profile, mode], { encoding: 'utf8', timeout: 10000 });
  assert.equal(result.status, 0, `Go service command guidance (${mode}): ${result.stdout}${result.stderr}`);
}

function generatorCheckCopy() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'go-generator-'));
  fs.mkdirSync(path.join(dir, 'tests/scenarios'), { recursive: true });
  fs.cpSync('menu/generators', path.join(dir, 'menu/generators'), { recursive: true });
  for (const f of ['10-generator-commands.test.js', 'helpers.js']) fs.copyFileSync(path.join('tests/scenarios', f), path.join(dir, 'tests/scenarios', f));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}\n');
  const file = path.join(dir, profile);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const run = () => spawnSync(process.execPath, ['--test', 'tests/scenarios/10-generator-commands.test.js'], { cwd: dir, encoding: 'utf8', timeout: 20000 });
  return { dir, file, data, run };
}

Then(P + 'the Go service source supplies non-interactive create, build, test and run commands in that order with only the app placeholder', function () {
  observe('workflow');
});

Then(P + 'every Go service command after creation runs inside the generated project directory', function () {
  observe('directory');
});

Then(P + 'the existing generator command check accepts the Go service commands and rejects an additional command with {string}', function (placeholder) {
  const { dir, file, data, run } = generatorCheckCopy();
  try {
    const point = data.starting_points[0];
    assert.ok(Array.isArray(point.commands) && point.commands.length, 'Go service first starting point has no commands');
    const good = run();
    assert.equal(good.status, 0, `generator check did not accept Go service commands: ${good.stdout}${good.stderr}`);
    point.commands.push(`echo ${placeholder}`);
    fs.writeFileSync(file, JSON.stringify(data));
    const bad = run();
    const output = `${bad.stdout}${bad.stderr}`;
    assert.notEqual(bad.status, 0, `generator check accepted ${placeholder}: ${output}`);
    assert.ok(output.includes('go-service.json') && output.includes(`unsupported placeholder ${placeholder}`), `generator check failed for another reason: ${output}`);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

Then(P + 'the generator command tests pin the Go service commands and the fast repository checks pass', function () {
  const yaml = fs.readFileSync('.kogen/project.yaml', 'utf8');
  const checks = new Map([...yaml.matchAll(/- name: (\S+)\n\s+run: '(.*)'/g)].map(m => [m[1], m[2].replaceAll("''", "'")]));
  for (const name of ['js-syntax', 'py-compile', 'build', 'scenario-checks']) assert.ok(checks.has(name), `.kogen/project.yaml does not define check ${name}`);
  const cache = fs.mkdtempSync(path.join(os.tmpdir(), 'go-pycache-'));
  try {
    for (const name of ['js-syntax', 'py-compile']) {
      const result = spawnSync('sh', ['-c', checks.get(name)], { encoding: 'utf8', timeout: 60000, env: { ...process.env, PYTHONPYCACHEPREFIX: cache } });
      assert.equal(result.status, 0, `check ${name} failed: ${result.stdout}${result.stderr}`);
    }
  } finally { fs.rmSync(cache, { recursive: true, force: true }); }
  const { dir, file, data, run } = generatorCheckCopy();
  try {
    const point = data.starting_points[0];
    assert.ok(Array.isArray(point.commands) && point.commands.length > 1, 'Go service first starting point has no commands to pin');
    const good = run();
    assert.equal(good.status, 0, `generator command tests failed on the repository profile: ${good.stdout}${good.stderr}`);
    point.commands[1] += ' --changed';
    fs.writeFileSync(file, JSON.stringify(data));
    const changed = run();
    assert.notEqual(changed.status, 0, `generator command tests did not notice a changed Go service command: ${changed.stdout}${changed.stderr}`);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
