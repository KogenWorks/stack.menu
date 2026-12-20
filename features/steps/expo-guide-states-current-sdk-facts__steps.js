import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const P = 'expo-guide-states-current-sdk-facts: ';
let built = false;

function readText(filePath) {
  assert.ok(fs.existsSync(filePath), `${P}expected file is missing: ${filePath}`);
  return fs.readFileSync(filePath, 'utf8');
}

function readPublishedProfile(profile) {
  const generatorRaw = readText(path.join('dist', 'generators', `${profile}.json`));
  const generator = JSON.parse(generatorRaw);
  const catalog = JSON.parse(readText(path.join('dist', 'generators.json')));
  const guideRecord = JSON.parse(readText(path.join('dist', 'stacks', profile, 'record.json')));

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

  return { raw: generatorRaw, data: generator };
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
  P + 'the published {string} generator profile does not contain {string} and contains {string}',
  function (profile, forbidden, expected) {
    const { raw } = readPublishedProfile(profile);
    assert.ok(
      !raw.includes(forbidden),
      `${P}${profile}: expected published generator profile not to contain ${JSON.stringify(forbidden)}`
    );
    assert.ok(
      raw.includes(expected),
      `${P}${profile}: expected published generator profile to contain ${JSON.stringify(expected)}`
    );
  }
);

Then(
  P + 'the published {string} generator profile has reviewed_on {string} and evidence_status starting with {string}',
  function (profile, expectedReviewedOn, expectedPrefix) {
    const { data } = readPublishedProfile(profile);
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
      data.evidence_status.startsWith(expectedPrefix),
      `${P}expected evidence_status to start with ${JSON.stringify(expectedPrefix)}, got ${JSON.stringify(data.evidence_status)}`
    );
  }
);

Then(
  P + '{string} does not contain {string} and contains {string}',
  function (filePath, forbidden, expected) {
    const raw = readText(filePath);
    JSON.parse(raw);
    assert.ok(
      !raw.includes(forbidden),
      `${P}${filePath}: expected file not to contain ${JSON.stringify(forbidden)}`
    );
    assert.ok(
      raw.includes(expected),
      `${P}${filePath}: expected file to contain ${JSON.stringify(expected)}`
    );
  }
);
