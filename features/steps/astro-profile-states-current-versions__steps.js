import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const P = 'astro-profile-states-current-versions: ';
let built = false;

function readText(filePath) {
  assert.ok(fs.existsSync(filePath), `${P}expected published file is missing: ${filePath}`);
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
  P + 'the published {string} profile contains {string} and {string}, and contains neither {string} nor {string}',
  function (profile, expectedA, expectedB, forbiddenA, forbiddenB) {
    const { raw } = readPublishedProfile(profile);
    assert.ok(
      raw.includes(expectedA),
      `${P}${profile}: expected published profile to contain ${JSON.stringify(expectedA)}`
    );
    assert.ok(
      raw.includes(expectedB),
      `${P}${profile}: expected published profile to contain ${JSON.stringify(expectedB)}`
    );
    assert.ok(
      !raw.includes(forbiddenA),
      `${P}${profile}: expected published profile not to contain ${JSON.stringify(forbiddenA)}`
    );
    assert.ok(
      !raw.includes(forbiddenB),
      `${P}${profile}: expected published profile not to contain ${JSON.stringify(forbiddenB)}`
    );
  }
);

Then(
  P + 'the published {string} profile has reviewed_on {string} and evidence_status containing {string}',
  function (profile, expectedReviewedOn, expectedEvidenceFragment) {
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
      data.evidence_status.includes(expectedEvidenceFragment),
      `${P}expected evidence_status to contain ${JSON.stringify(expectedEvidenceFragment)}, got ${JSON.stringify(data.evidence_status)}`
    );
  }
);
