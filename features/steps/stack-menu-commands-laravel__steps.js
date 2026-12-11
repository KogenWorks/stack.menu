import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { Then } = require('@cucumber/cucumber');
const P = 'stack-menu-commands-laravel: ';
const profile = 'menu/generators/laravel-livewire-postgresql.json';

Then(P + 'the Laravel starting point supplies non-interactive create, build, test and run commands with only the app placeholder', function () {
  const result = spawnSync(process.execPath, ['features/steps/stack-menu-commands-laravel__observer/check.cjs', profile], { encoding: 'utf8', timeout: 10000 });
  assert.equal(result.status, 0, `command guidance: ${result.stdout}${result.stderr}`);
});

Then(P + 'the existing generator command check accepts the Laravel commands and rejects an additional command with {string}', function (placeholder) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'laravel-commands-'));
  try {
    fs.mkdirSync(path.join(dir, 'tests/scenarios'), { recursive: true });
    fs.cpSync('menu/generators', path.join(dir, 'menu/generators'), { recursive: true });
    for (const f of ['10-generator-commands.test.js', 'helpers.js']) fs.copyFileSync(path.join('tests/scenarios', f), path.join(dir, 'tests/scenarios', f));
    fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}\n');
    const run = () => spawnSync(process.execPath, ['--test', 'tests/scenarios/10-generator-commands.test.js'], { cwd: dir, encoding: 'utf8', timeout: 20000 });
    const good = run();
    assert.equal(good.status, 0, `generator check did not accept commands: ${good.stdout}${good.stderr}`);
    const file = path.join(dir, profile);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    data.starting_points[0].commands.push(`echo ${placeholder}`);
    fs.writeFileSync(file, JSON.stringify(data));
    const bad = run();
    const output = `${bad.stdout}${bad.stderr}`;
    assert.notEqual(bad.status, 0, `generator check accepted ${placeholder}: ${output}`);
    assert.ok(output.includes('laravel-livewire-postgresql.json') && output.includes(`unsupported placeholder ${placeholder}`), `generator check failed for another reason: ${output}`);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
