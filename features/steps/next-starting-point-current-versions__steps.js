import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const P = 'next-starting-point-current-versions: ';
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
  P + 'the published {string} starting point {string} has second command {string} followed by {string}',
  function (profile, startingPointName, expectedUpgradeCommand, expectedBuildCommand) {
    const data = readPublishedProfile(profile);
    assert.ok(
      Array.isArray(data.starting_points) && data.starting_points.length > 0,
      `${P}${profile}: missing starting_points`
    );
    const point = data.starting_points.find((entry) => entry.name === startingPointName);
    assert.ok(point, `${P}${profile}: starting point not found: ${startingPointName}`);
    assert.ok(
      Array.isArray(point.commands) && point.commands.length >= 3,
      `${P}${profile}: expected at least 3 commands for ${startingPointName}, got ${JSON.stringify(point.commands)}`
    );
    assert.equal(
      point.commands[1],
      expectedUpgradeCommand,
      `${P}expected second command ${JSON.stringify(expectedUpgradeCommand)}, got ${JSON.stringify(point.commands[1])}`
    );
    assert.equal(
      point.commands[2],
      expectedBuildCommand,
      `${P}expected build command after upgrade ${JSON.stringify(expectedBuildCommand)}, got ${JSON.stringify(point.commands[2])}`
    );
  }
);

Then(
  P + 'the published {string} profile has reviewed_on {string} and evidence_status containing {string}',
  function (profile, expectedReviewedOn, expectedEvidenceFragment) {
    const data = readPublishedProfile(profile);
    assert.equal(
      data.reviewed_on,
      expectedReviewedOn,
      `${P}expected reviewed_on ${JSON.stringify(expectedReviewedOn)}, got ${JSON.stringify(data.reviewed_on)}`
    );
    assert.equal(
      typeof data.evidence_status,
      'string',
      `${P}expected string evidence_status, got ${typeof data.evidence_status}`
    );
    assert.ok(
      data.evidence_status.includes(expectedEvidenceFragment),
      `${P}expected evidence_status to contain ${JSON.stringify(expectedEvidenceFragment)}, got ${JSON.stringify(data.evidence_status)}`
    );
  }
);
