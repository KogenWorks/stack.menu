import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const { Then } = createRequire(import.meta.url)('@cucumber/cucumber');
const P = 'stack-menu-commands-swift-ios-v2: ';
const profile = 'menu/generators/swift-swiftui-ios.json';

function commandsOf(file) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const points = data.starting_points.filter(p => Array.isArray(p.commands) && p.commands.length);
  assert.ok(points.length, 'missing command strings');
  return points.flatMap(p => p.commands);
}

Then(P + 'the Swift iOS source supplies non-interactive create, build, test and run commands with only the app placeholder', function () {
  const commands = commandsOf(profile);
  assert.ok(commands.every(c => typeof c === 'string'), 'non-string command');
  assert.equal(commands.length, 4, 'expected create, build, test and run commands');
  const [create, build, test, run] = commands;
  assert.ok(create.includes('{{app}}'), 'create does not name the app directory');
  assert.ok(!/^\(?\s*cd\s/.test(create), 'create must not start inside the app directory');
  assert.match(build, /\bxcodebuild\s+build\b/, 'missing xcodebuild build');
  assert.match(test, /\bxcodebuild\s+test\b/, 'missing xcodebuild test');
  assert.ok(run !== build && run !== test && !/\bxcodebuild\b/.test(run), 'run must start the built app, not build or test it');
  const text = commands.join('\n');
  for (const [placeholder] of text.matchAll(/\{\{.*?\}\}/gs)) assert.equal(placeholder, '{{app}}', `unsupported placeholder ${placeholder}`);
  assert.ok(!/\b(?:read|select)\b/.test(text), 'interactive command');
  for (const command of commands.slice(1)) assert.match(command, /^\(cd\s+\{\{app\}\}\s+&&/, 'command does not target generated project');
});

Then(P + 'the existing generator command check accepts the Swift iOS commands and rejects an additional command with {string}', function (placeholder) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'swift-ios-generator-'));
  try {
    fs.mkdirSync(path.join(dir, 'tests/scenarios'), { recursive: true });
    fs.cpSync('menu/generators', path.join(dir, 'menu/generators'), { recursive: true });
    for (const f of ['10-generator-commands.test.js', 'helpers.js']) fs.copyFileSync(path.join('tests/scenarios', f), path.join(dir, 'tests/scenarios', f));
    fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}\n');
    const file = path.join(dir, profile);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const point = data.starting_points.find(p => Array.isArray(p.commands) && p.commands.length);
    assert.ok(point, 'Swift iOS source has no command-bearing starting point');
    const run = () => spawnSync(process.execPath, ['--test', 'tests/scenarios/10-generator-commands.test.js'], { cwd: dir, encoding: 'utf8', timeout: 20000 });
    const good = run();
    assert.equal(good.status, 0, `generator check did not accept Swift iOS commands: ${good.stdout}${good.stderr}`);
    point.commands.push(`echo ${placeholder}`);
    fs.writeFileSync(file, JSON.stringify(data));
    const bad = run();
    const output = `${bad.stdout}${bad.stderr}`;
    assert.notEqual(bad.status, 0, `generator check accepted ${placeholder}: ${output}`);
    assert.ok(output.includes('swift-swiftui-ios.json') && output.includes(`unsupported placeholder ${placeholder}`), `generator check failed for another reason: ${output}`);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
