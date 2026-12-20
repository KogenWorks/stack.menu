import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const P = 'android-starting-point-builds-current-versions: ';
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
  assert.equal(
    guideRecord.generators?.evidence_status,
    generator.evidence_status,
    `${P}dist/stacks/${profile}/record.json evidence_status does not match dist/generators/${profile}.json`
  );
  assert.deepEqual(
    guideRecord.generators?.starting_points,
    generator.starting_points,
    `${P}dist/stacks/${profile}/record.json starting_points do not match dist/generators/${profile}.json`
  );

  return generator;
}

function findStartingPoint(profile, startingPointName) {
  const data = readPublishedProfile(profile);
  assert.ok(
    Array.isArray(data.starting_points) && data.starting_points.length > 0,
    `${P}${profile}: missing starting_points`
  );
  const point = data.starting_points.find((entry) => entry.name === startingPointName);
  assert.ok(point, `${P}${profile}: starting point not found: ${startingPointName}`);
  assert.ok(
    Array.isArray(point.commands) && point.commands.length > 0,
    `${P}${profile}: missing commands for ${startingPointName}`
  );
  return point;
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
  P + 'the published {string} starting point {string} first command starts with {string} and contains {string}, {string} and {string}',
  function (profile, startingPointName, expectedPrefix, fragment1, fragment2, fragment3) {
    const point = findStartingPoint(profile, startingPointName);
    const first = point.commands[0];
    assert.equal(typeof first, 'string', `${P}expected string first command, got ${typeof first}`);
    assert.ok(
      first.startsWith(expectedPrefix),
      `${P}expected first command to start with ${JSON.stringify(expectedPrefix)}, got ${JSON.stringify(first)}`
    );
    for (const fragment of [fragment1, fragment2, fragment3]) {
      assert.ok(
        first.includes(fragment),
        `${P}expected first command to contain ${JSON.stringify(fragment)}, got ${JSON.stringify(first)}`
      );
    }
  }
);

Then(
  P + 'the published {string} starting point {string} has {int} commands and second command {string}',
  function (profile, startingPointName, expectedCount, expectedSecond) {
    const point = findStartingPoint(profile, startingPointName);
    assert.equal(
      point.commands.length,
      expectedCount,
      `${P}expected ${expectedCount} commands for ${startingPointName}, got ${point.commands.length}: ${JSON.stringify(point.commands)}`
    );
    assert.equal(
      point.commands[1],
      expectedSecond,
      `${P}expected second command ${JSON.stringify(expectedSecond)}, got ${JSON.stringify(point.commands[1])}`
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
