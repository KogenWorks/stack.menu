import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const P = 'rails-api-starting-point-has-commands: ';
const PROFILE_PATH = 'menu/generators/rails-hotwire-postgresql.json';

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseNodeTestCounts(output) {
  const read = (label) => {
    const match = output.match(new RegExp(`^ℹ\\s+${label}\\s+(\\d+)$`, 'm'));
    return match ? Number(match[1]) : null;
  };
  return {
    tests: read('tests'),
    pass: read('pass'),
    fail: read('fail'),
    skipped: read('skipped'),
  };
}

function runNamedScenarioTest(cwd, testFile, testName) {
  const pattern = `^${escapeRegex(testName)}$`;
  const args = ['--test', '--test-reporter=spec', `--test-name-pattern=${pattern}`, testFile];
  const command = `node ${args.join(' ')}`;
  const result = spawnSync(process.execPath, args, {
    cwd,
    encoding: 'utf8',
    timeout: 20000,
  });
  const output = `${result.stdout || ''}${result.stderr || ''}`;
  const counts = parseNodeTestCounts(output);
  return { command, result, output, counts };
}

function assertTestExecuted(run, testName, context) {
  assert.ok(
    run.counts.tests !== null && run.counts.tests > 0,
    `${P}${context}: required test "${testName}" ran zero times or was absent (command: ${run.command}; output: ${run.output})`
  );
  assert.equal(
    run.counts.skipped,
    0,
    `${P}${context}: required test "${testName}" was skipped (command: ${run.command}; output: ${run.output})`
  );
  assert.ok(
    run.output.includes(testName),
    `${P}${context}: required test "${testName}" was absent from runner output (command: ${run.command}; output: ${run.output})`
  );
}

Given(P + 'the generator profile {string} is loaded', function (profilePath) {
  assert.ok(fs.existsSync(profilePath), `${P}generator profile is missing: ${profilePath}`);
  this.profilePath = profilePath;
  this.profileData = JSON.parse(fs.readFileSync(profilePath, 'utf8'));
});

Then(
  P + 'the starting point {string} has these exact commands in order:',
  function (startingPointName, docString) {
    const expected = JSON.parse(docString);
    assert.ok(
      this.profileData && Array.isArray(this.profileData.starting_points),
      `${P}${this.profilePath}: missing starting_points array`
    );
    const point = this.profileData.starting_points.find((sp) => sp.name === startingPointName);
    assert.ok(point, `${P}${this.profilePath}: starting point not found: ${startingPointName}`);
    assert.deepEqual(
      point.commands,
      expected,
      `${P}${startingPointName}: commands do not match expected list`
    );
  }
);

Given(P + 'the scenario test file {string} exists', function (testFile) {
  assert.ok(fs.existsSync(testFile), `${P}scenario test file is missing: ${testFile}`);
  this.scenarioTestFile = testFile;
});

Then(
  P + 'the test {string} passes on the current profile and fails when the {string} commands are absent or missing the image_processing update',
  function (testName, startingPointName) {
    const testFile = this.scenarioTestFile;
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rails-api-commands-'));
    try {
      fs.mkdirSync(path.join(dir, 'tests/scenarios'), { recursive: true });
      fs.cpSync('menu/generators', path.join(dir, 'menu/generators'), { recursive: true });
      for (const file of ['10-generator-commands.test.js', 'helpers.js']) {
        fs.copyFileSync(path.join('tests/scenarios', file), path.join(dir, 'tests/scenarios', file));
      }
      fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}\n');

      const currentRun = runNamedScenarioTest(dir, testFile, testName);
      assertTestExecuted(currentRun, testName, 'current profile');
      assert.ok(
        currentRun.result.status === 0 && currentRun.counts.pass > 0 && currentRun.counts.fail === 0,
        `${P}current profile: required test "${testName}" failed with status ${currentRun.result.status} (command: ${currentRun.command}; output: ${currentRun.output})`
      );

      const copyProfilePath = path.join(dir, PROFILE_PATH);
      const originalData = JSON.parse(fs.readFileSync(copyProfilePath, 'utf8'));

      const withoutCommands = structuredClone(originalData);
      const absentPoint = withoutCommands.starting_points.find((sp) => sp.name === startingPointName);
      assert.ok(absentPoint, `${P}${PROFILE_PATH}: starting point not found: ${startingPointName}`);
      delete absentPoint.commands;
      fs.writeFileSync(copyProfilePath, JSON.stringify(withoutCommands, null, 2) + '\n');

      const absentRun = runNamedScenarioTest(dir, testFile, testName);
      assertTestExecuted(absentRun, testName, 'absent API-only commands');
      assert.ok(
        absentRun.result.status !== 0 && absentRun.counts.fail > 0,
        `${P}absent API-only commands: required test "${testName}" passed instead of failing when "${startingPointName}" had no commands (command: ${absentRun.command}; output: ${absentRun.output})`
      );

      const missingUpdate = structuredClone(originalData);
      const mutatedPoint = missingUpdate.starting_points.find((sp) => sp.name === startingPointName);
      assert.ok(
        Array.isArray(mutatedPoint.commands) && mutatedPoint.commands.length > 0,
        `${P}${PROFILE_PATH}: "${startingPointName}" has no commands to mutate`
      );
      mutatedPoint.commands = mutatedPoint.commands.filter((cmd) => !cmd.includes('image_processing'));
      fs.writeFileSync(copyProfilePath, JSON.stringify(missingUpdate, null, 2) + '\n');

      const missingUpdateRun = runNamedScenarioTest(dir, testFile, testName);
      assertTestExecuted(missingUpdateRun, testName, 'missing image_processing update');
      assert.ok(
        missingUpdateRun.result.status !== 0 && missingUpdateRun.counts.fail > 0,
        `${P}missing image_processing update: required test "${testName}" passed instead of failing when "${startingPointName}" omitted the image_processing command (command: ${missingUpdateRun.command}; output: ${missingUpdateRun.output})`
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
);
