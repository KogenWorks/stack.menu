import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const P = 'swiftui-starting-point-matches-current-template: ';
let built = false;

function readJson(filePath) {
  assert.ok(fs.existsSync(filePath), `${P}expected published file is missing: ${filePath}`);
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readPublishedProfile(profile) {
  const generator = readJson(path.join('dist', 'generators', `${profile}.json`));
  const catalog = readJson(path.join('dist', 'generators.json'));
  const guideRecord = readJson(path.join('dist', 'stacks', profile, 'record.json'));

  assert.deepEqual(
    catalog.profiles?.[profile],
    generator,
    `${P}dist/generators.json does not match dist/generators/${profile}.json`
  );
  assert.equal(
    guideRecord.generators?.reviewed_on,
    generator.reviewed_on,
    `${P}dist/stacks/${profile}/record.json reviewed_on does not match dist/generators/${profile}.json`
  );
  assert.deepEqual(
    guideRecord.generators?.starting_points,
    generator.starting_points,
    `${P}dist/stacks/${profile}/record.json starting_points do not match dist/generators/${profile}.json`
  );

  return generator;
}

function readPublishedStartingPoint(profile, startingPointName) {
  const generator = readPublishedProfile(profile);
  assert.ok(
    Array.isArray(generator.starting_points) && generator.starting_points.length > 0,
    `${P}${profile}: missing starting_points`
  );
  const point = generator.starting_points.find((entry) => entry.name === startingPointName);
  assert.ok(point, `${P}${profile}: starting point not found: ${startingPointName}`);
  return point;
}

function runCreateCommand(createCommand, appName, requiredRelativeFiles = []) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'swiftui-template-'));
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

    const appDir = path.join(tmpDir, appName);
    const projectYmlPath = path.join(appDir, 'project.yml');
    assert.ok(fs.existsSync(projectYmlPath), `${P}create command did not write ${appName}/project.yml`);

    for (const relPath of requiredRelativeFiles) {
      const fullPath = path.join(appDir, relPath);
      assert.ok(
        fs.existsSync(fullPath) && fs.statSync(fullPath).isFile(),
        `${P}create command did not write ${appName}/${relPath}`
      );
      const content = fs.readFileSync(fullPath, 'utf8');
      assert.ok(content.trim().length > 0, `${P}${appName}/${relPath} is empty`);
      if (relPath.endsWith('.json')) {
        JSON.parse(content);
      }
    }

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
  P +
    'the published {string} starting point {string} create command writes a project.yml with {string} set to {string} and {string} set to {string} in the application target base settings',
  function (profile, startingPointName, keyA, valueA, keyB, valueB) {
    const point = readPublishedStartingPoint(profile, startingPointName);
    assert.ok(Array.isArray(point.commands) && point.commands.length >= 1, `${P}missing commands array`);

    const appName = 'SampleApp';
    const doc = runCreateCommand(point.commands[0], appName);
    const appTarget = doc?.targets?.[appName];

    assert.ok(appTarget, `${P}project.yml is missing application target ${appName}`);
    assert.equal(appTarget.type, 'application', `${P}unexpected application target type`);
    assert.equal(
      appTarget?.settings?.base?.[keyA],
      valueA,
      `${P}application target ${appName} does not set ${keyA}: ${valueA}`
    );
    assert.equal(
      appTarget?.settings?.base?.[keyB],
      valueB,
      `${P}application target ${appName} does not set ${keyB}: ${valueB}`
    );
  }
);

Then(
  P +
    'the published {string} starting point {string} create command writes a project.yml with {string} set to {string} in the application target base settings and writes {string}',
  function (profile, startingPointName, settingKey, settingValue, expectedRelativePath) {
    const point = readPublishedStartingPoint(profile, startingPointName);
    assert.ok(Array.isArray(point.commands) && point.commands.length >= 1, `${P}missing commands array`);

    const appName = 'SampleApp';
    const doc = runCreateCommand(point.commands[0], appName, [expectedRelativePath]);
    const appTarget = doc?.targets?.[appName];

    assert.ok(appTarget, `${P}project.yml is missing application target ${appName}`);
    assert.equal(appTarget.type, 'application', `${P}unexpected application target type`);
    assert.equal(
      appTarget?.settings?.base?.[settingKey],
      settingValue,
      `${P}application target ${appName} does not set ${settingKey}: ${settingValue}`
    );
  }
);

Then(
  P + 'the published {string} profile has reviewed_on {string}',
  function (profile, expectedReviewedOn) {
    const data = readPublishedProfile(profile);
    assert.equal(
      data.reviewed_on,
      expectedReviewedOn,
      `${P}expected reviewed_on ${JSON.stringify(expectedReviewedOn)}, got ${JSON.stringify(data.reviewed_on)}`
    );
  }
);
