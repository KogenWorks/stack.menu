import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const P = 'swiftui-starting-point-tests-run: ';
let built = false;

function readJson(filePath) {
  assert.ok(fs.existsSync(filePath), `${P}expected published file is missing: ${filePath}`);
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readPublishedStartingPoint(profile, startingPointName) {
  const generator = readJson(path.join('dist', 'generators', `${profile}.json`));
  const catalog = readJson(path.join('dist', 'generators.json'));
  const guideRecord = readJson(path.join('dist', 'stacks', profile, 'record.json'));

  assert.ok(Array.isArray(generator.starting_points) && generator.starting_points.length > 0, `${P}${profile}: missing starting_points`);
  const point = generator.starting_points[0];
  assert.equal(point.name, startingPointName, `${P}${profile}: starting point 1 name mismatch`);

  assert.deepEqual(
    catalog.profiles?.[profile]?.starting_points?.[0],
    point,
    `${P}dist/generators.json does not match dist/generators/${profile}.json`
  );
  assert.deepEqual(
    guideRecord.generators?.starting_points?.[0],
    point,
    `${P}dist/stacks/${profile}/record.json does not match dist/generators/${profile}.json`
  );

  return point;
}

function parseProjectYaml(createCommand, appName) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'swiftui-starting-point-'));
  try {
    const binDir = path.join(tmpDir, 'bin');
    fs.mkdirSync(binDir);
    const stubPath = path.join(binDir, 'xcodegen');
    fs.writeFileSync(stubPath, '#!/bin/sh\nexit 0\n', { mode: 0o755 });

    const command = createCommand.replaceAll('{{app}}', appName);
    execFileSync('sh', ['-c', command], {
      cwd: tmpDir,
      env: { ...process.env, PATH: `${binDir}:${process.env.PATH || ''}` },
      encoding: 'utf8',
      timeout: 15000,
    });

    const projectYmlPath = path.join(tmpDir, appName, 'project.yml');
    assert.ok(fs.existsSync(projectYmlPath), `${P}create command did not write ${appName}/project.yml`);

    const parsed = execFileSync(
      'python3',
      [
        '-c',
        'import json, sys, yaml; print(json.dumps(yaml.load(open(sys.argv[1], encoding="utf-8"), Loader=yaml.BaseLoader)))',
        projectYmlPath,
      ],
      { encoding: 'utf8', timeout: 10000 }
    );
    return JSON.parse(parsed);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

Given(P + 'a fresh production build of the site', { timeout: 100000 }, function () {
  if (built) return;
  execFileSync('npm', ['run', 'build'], {
    encoding: 'utf8',
    timeout: 90000,
    maxBuffer: 64 * 1024 * 1024,
  });
  built = true;
});

Then(
  P + 'the published {string} starting point {string} create command writes a project.yml with {string} set to {string} for the application target and the unit-test target',
  function (profile, startingPointName, settingKey, settingValue) {
    const point = readPublishedStartingPoint(profile, startingPointName);
    assert.ok(Array.isArray(point.commands) && point.commands.length >= 1, `${P}missing commands array`);

    const appName = 'Halcyon';
    const doc = parseProjectYaml(point.commands[0], appName);

    const appTarget = doc?.targets?.[appName];
    const testTarget = doc?.targets?.[`${appName}Tests`];

    assert.ok(appTarget, `${P}project.yml is missing application target ${appName}`);
    assert.equal(appTarget.type, 'application', `${P}unexpected application target type`);
    assert.equal(
      appTarget?.settings?.base?.[settingKey],
      settingValue,
      `${P}application target ${appName} does not set ${settingKey}: ${settingValue}`
    );

    assert.ok(testTarget, `${P}project.yml is missing unit-test target ${appName}Tests`);
    assert.equal(testTarget.type, 'bundle.unit-test', `${P}unexpected unit-test target type`);
    assert.equal(
      testTarget?.settings?.base?.[settingKey],
      settingValue,
      `${P}unit-test target ${appName}Tests does not set ${settingKey}: ${settingValue}`
    );
  }
);

Then(
  P + 'the published {string} starting point {string} has {int} commands and keeps these build, test and launch commands in order:',
  function (profile, startingPointName, expectedCount, docString) {
    const expectedTail = JSON.parse(docString);
    const point = readPublishedStartingPoint(profile, startingPointName);
    assert.ok(Array.isArray(point.commands), `${P}commands is not an array`);
    assert.equal(point.commands.length, expectedCount, `${P}expected ${expectedCount} commands, got ${point.commands.length}`);
    assert.deepEqual(
      point.commands.slice(1),
      expectedTail,
      `${P}build, test and launch commands changed`
    );
  }
);
