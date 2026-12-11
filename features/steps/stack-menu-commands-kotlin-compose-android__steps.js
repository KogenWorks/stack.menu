import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const { Then } = createRequire(import.meta.url)('@cucumber/cucumber');
const P = 'stack-menu-commands-kotlin-compose-android: ';
const profile = 'menu/generators/kotlin-compose-android.json';

Then(P + 'the first Kotlin Android starting point supplies non-interactive create, build, test and run commands with only the app placeholder', function () {
  const point = JSON.parse(fs.readFileSync(profile, 'utf8')).starting_points[0];
  assert.ok(Array.isArray(point.commands), 'starting_points[0] has no commands array');
  const commands = point.commands;
  assert.ok(commands.every(c => typeof c === 'string'), 'non-string command');
  assert.equal(commands.length, 4, 'expected create, build, test and run commands');
  const [create, build, test, run] = commands;
  assert.match(create, /^android\s+create\b[^\n]*--name(?:=|\s+)[^\n]*\{\{app\}\}[^\n]*--output(?:=|\s+)[^\n]*\{\{app\}\}/, 'create must run the Android CLI create into {{app}}');
  assert.ok(!/--force\b/.test(create), 'create must not overwrite');
  assert.match(build, /\.\/gradlew\b[^\n]*\bassemble/, 'missing assemble build');
  assert.match(test, /\.\/gradlew\b[^\n]*\btestDebugUnitTest\b/, 'missing unit test run');
  assert.match(run, /\bandroid\s+run\b/, 'run must deploy and launch the app with the Android CLI');
  const text = commands.join('\n');
  for (const [placeholder] of text.matchAll(/\{\{.*?\}\}/gs)) assert.equal(placeholder, '{{app}}', `unsupported placeholder ${placeholder}`);
  assert.ok(!/\b(?:read|select)\b|\bgradle\s+init\b/.test(text), 'interactive command or wrong project generator');
  for (const command of commands.slice(1)) assert.match(command, /^\(cd\s+["']?\{\{app\}\}["']?\s+&&/, 'command does not target generated project');
});

Then(P + 'the existing generator command check accepts the Kotlin Android commands and rejects an additional command with {string}', function (placeholder) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kotlin-compose-android-generator-'));
  try {
    fs.mkdirSync(path.join(dir, 'tests/scenarios'), { recursive: true });
    fs.cpSync('menu/generators', path.join(dir, 'menu/generators'), { recursive: true });
    for (const f of ['10-generator-commands.test.js', 'helpers.js']) fs.copyFileSync(path.join('tests/scenarios', f), path.join(dir, 'tests/scenarios', f));
    fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}\n');
    const file = path.join(dir, profile);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const point = data.starting_points[0];
    assert.ok(Array.isArray(point.commands) && point.commands.length, 'starting_points[0] has no commands');
    const run = () => spawnSync(process.execPath, ['--test', 'tests/scenarios/10-generator-commands.test.js'], { cwd: dir, encoding: 'utf8', timeout: 20000 });
    const good = run();
    assert.equal(good.status, 0, `generator check did not accept Kotlin Android commands: ${good.stdout}${good.stderr}`);
    point.commands.push(`echo ${placeholder}`);
    fs.writeFileSync(file, JSON.stringify(data));
    const bad = run();
    const output = `${bad.stdout}${bad.stderr}`;
    assert.notEqual(bad.status, 0, `generator check accepted ${placeholder}: ${output}`);
    assert.ok(output.includes('kotlin-compose-android.json') && output.includes(`unsupported placeholder ${placeholder}`), `generator check failed for another reason: ${output}`);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
