import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const P = 'rails-starting-point-installs-rails-audit-clean: ';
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

function readFirstStartingPoint(profile) {
  const data = readPublishedProfile(profile);
  assert.ok(
    Array.isArray(data.starting_points) && data.starting_points.length > 0,
    `${P}${profile}: missing starting_points`
  );
  const point = data.starting_points[0];
  assert.ok(
    Array.isArray(point.commands) && point.commands.length > 0,
    `${P}${profile}: missing commands on first starting point`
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
  P + 'the published {string} first starting point has first command {string}',
  function (profile, expectedFirst) {
    const point = readFirstStartingPoint(profile);
    assert.equal(
      point.commands[0],
      expectedFirst,
      `${P}${profile}: expected first command ${JSON.stringify(expectedFirst)}, got ${JSON.stringify(point.commands[0])}`
    );
  }
);

Then(
  P + 'the published {string} first starting point has a command containing {string} after the {string} command',
  function (profile, expectedFragment, precedingFragment) {
    const point = readFirstStartingPoint(profile);
    const precedingIndex = point.commands.findIndex(
      (cmd) => typeof cmd === 'string' && cmd.includes(precedingFragment)
    );
    assert.ok(
      precedingIndex >= 0,
      `${P}${profile}: no command containing ${JSON.stringify(precedingFragment)} in ${JSON.stringify(point.commands)}`
    );
    const updateIndex = point.commands.findIndex(
      (cmd) => typeof cmd === 'string' && cmd.includes(expectedFragment)
    );
    assert.ok(
      updateIndex >= 0,
      `${P}${profile}: no command containing ${JSON.stringify(expectedFragment)} in ${JSON.stringify(point.commands)}`
    );
    assert.ok(
      updateIndex > precedingIndex,
      `${P}${profile}: expected command containing ${JSON.stringify(expectedFragment)} (index ${updateIndex}) after command containing ${JSON.stringify(precedingFragment)} (index ${precedingIndex})`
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
      `${P}${profile}: expected reviewed_on ${JSON.stringify(expectedReviewedOn)}, got ${JSON.stringify(data.reviewed_on)}`
    );
    assert.equal(
      typeof data.evidence_status,
      'string',
      `${P}${profile}: expected string evidence_status, got ${typeof data.evidence_status}`
    );
    assert.ok(
      data.evidence_status.includes(expectedEvidenceFragment),
      `${P}${profile}: expected evidence_status to contain ${JSON.stringify(expectedEvidenceFragment)}, got ${JSON.stringify(data.evidence_status)}`
    );
  }
);
