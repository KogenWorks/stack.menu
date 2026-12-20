import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const P = 'next-profile-names-both-agents-file-switches: ';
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
  assert.deepEqual(
    guideRecord.generators?.starting_points,
    generator.starting_points,
    `${P}dist/stacks/${profile}/record.json starting_points do not match dist/generators/${profile}.json`
  );
  assert.deepEqual(
    guideRecord.generators?.integration_steps,
    generator.integration_steps,
    `${P}dist/stacks/${profile}/record.json integration_steps do not match dist/generators/${profile}.json`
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
  P + 'the published {string} generator profile contains {string} and contains {string}',
  function (profile, firstExpected, secondExpected) {
    const { raw } = readPublishedProfile(profile);
    assert.ok(
      raw.includes(firstExpected),
      `${P}${profile}: expected published profile to contain ${JSON.stringify(firstExpected)}`
    );
    assert.ok(
      raw.includes(secondExpected),
      `${P}${profile}: expected published profile to contain ${JSON.stringify(secondExpected)}`
    );
  }
);
