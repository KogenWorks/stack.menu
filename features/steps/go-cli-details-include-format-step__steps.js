import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const P = 'go-cli-details-include-format-step: ';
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
  assert.deepEqual(
    guideRecord.generators?.starting_points,
    generator.starting_points,
    `${P}dist/stacks/${profile}/record.json starting_points do not match dist/generators/${profile}.json`
  );

  return generator;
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
  P + 'the published {string} first starting point command_details has an entry directly after {string} with run {string}, cwd {string}, and purpose {string}',
  function (profile, afterRun, expectedRun, expectedCwd, expectedPurpose) {
    const data = readPublishedProfile(profile);
    assert.ok(
      Array.isArray(data.starting_points) && data.starting_points.length > 0,
      `${P}${profile}: missing starting_points`
    );
    const point = data.starting_points[0];
    assert.ok(
      Array.isArray(point.command_details) && point.command_details.length > 0,
      `${P}${profile}: missing command_details on first starting point`
    );
    const prevIndex = point.command_details.findIndex((entry) => entry.run === afterRun);
    assert.notEqual(
      prevIndex,
      -1,
      `${P}${profile}: entry with run ${JSON.stringify(afterRun)} not found in command_details`
    );
    const nextEntry = point.command_details[prevIndex + 1];
    assert.ok(
      nextEntry,
      `${P}${profile}: no command_details entry directly after ${JSON.stringify(afterRun)}`
    );
    assert.deepEqual(
      nextEntry,
      {
        run: expectedRun,
        cwd: expectedCwd,
        purpose: expectedPurpose,
      },
      `${P}${profile}: entry directly after ${JSON.stringify(afterRun)} did not match expected format step`
    );
  }
);
