import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const { Then } = createRequire(import.meta.url)('@cucumber/cucumber');
const P = 'stack-menu-commands-typescript-react-vite: ';
const profile = 'menu/generators/typescript-react-vite-browser.json';
const observer = 'features/steps/stack-menu-commands-typescript-react-vite__observer/check.cjs';

Then(P + 'the TypeScript React Vite source supplies non-interactive create, build, test and run commands with only the app placeholder', function () {
  const result = spawnSync(process.execPath, [observer, profile], { encoding: 'utf8', timeout: 10000 });
  assert.equal(result.status, 0, `TypeScript React Vite command guidance: ${result.stdout}${result.stderr}`);
});

Then(P + 'the existing generator command check accepts the TypeScript React Vite commands and rejects an additional command with {string}', function (placeholder) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vite-generator-'));
  try {
    fs.mkdirSync(path.join(dir, 'tests/scenarios'), { recursive: true });
    fs.cpSync('menu/generators', path.join(dir, 'menu/generators'), { recursive: true });
    for (const f of ['10-generator-commands.test.js', 'helpers.js']) fs.copyFileSync(path.join('tests/scenarios', f), path.join(dir, 'tests/scenarios', f));
    fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}\n');
    const file = path.join(dir, profile);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const point = data.starting_points.find(p => Array.isArray(p.commands) && p.commands.length);
    assert.ok(point, 'TypeScript React Vite source has no command-bearing starting point');
    const run = () => spawnSync(process.execPath, ['--test', 'tests/scenarios/10-generator-commands.test.js'], { cwd: dir, encoding: 'utf8', timeout: 20000 });
    const good = run();
    assert.equal(good.status, 0, `generator check did not accept TypeScript React Vite commands: ${good.stdout}${good.stderr}`);
    point.commands.push(`echo ${placeholder}`);
    fs.writeFileSync(file, JSON.stringify(data));
    const bad = run();
    const output = `${bad.stdout}${bad.stderr}`;
    assert.notEqual(bad.status, 0, `generator check accepted ${placeholder}: ${output}`);
    assert.ok(output.includes('typescript-react-vite-browser.json') && output.includes(`unsupported placeholder ${placeholder}`), `generator check failed for another reason: ${output}`);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
