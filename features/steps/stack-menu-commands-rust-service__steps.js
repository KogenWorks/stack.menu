import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const { Then } = createRequire(import.meta.url)('@cucumber/cucumber');
const P = 'stack-menu-commands-rust-service: ';
const profile = 'menu/generators/rust-service.json';
const observer = 'features/steps/stack-menu-commands-rust-service__observer/check.cjs';

Then(P + 'the Rust service source supplies non-interactive create, build, test and run commands with only the app placeholder', function () {
  const result = spawnSync(process.execPath, [observer, profile], { encoding: 'utf8', timeout: 10000 });
  assert.equal(result.status, 0, `Rust service command guidance: ${result.stdout}${result.stderr}`);
});

Then(P + 'the existing generator command check accepts the Rust service commands and rejects an additional command with {string}', function (placeholder) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rust-generator-'));
  try {
    fs.mkdirSync(path.join(dir, 'tests/scenarios'), { recursive: true });
    fs.cpSync('menu/generators', path.join(dir, 'menu/generators'), { recursive: true });
    for (const f of ['10-generator-commands.test.js', 'helpers.js']) fs.copyFileSync(path.join('tests/scenarios', f), path.join(dir, 'tests/scenarios', f));
    fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}\n');
    const file = path.join(dir, profile);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const point = data.starting_points.find(p => Array.isArray(p.commands) && p.commands.length);
    assert.ok(point, 'Rust service source has no command-bearing starting point');
    const run = () => spawnSync(process.execPath, ['--test', 'tests/scenarios/10-generator-commands.test.js'], { cwd: dir, encoding: 'utf8', timeout: 20000 });
    const good = run();
    assert.equal(good.status, 0, `generator check did not accept Rust service commands: ${good.stdout}${good.stderr}`);
    point.commands.push(`echo ${placeholder}`);
    fs.writeFileSync(file, JSON.stringify(data));
    const bad = run();
    const output = `${bad.stdout}${bad.stderr}`;
    assert.notEqual(bad.status, 0, `generator check accepted ${placeholder}: ${output}`);
    assert.ok(output.includes('rust-service.json') && output.includes(`unsupported placeholder ${placeholder}`), `generator check failed for another reason: ${output}`);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
