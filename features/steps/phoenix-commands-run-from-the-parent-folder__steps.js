import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const P = 'phoenix-commands-run-from-the-parent-folder: ';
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

// A recorded "(cd {{app}} && ...)" stands for any command of that form, whatever its body.
function asRecorded(commands, expected) {
  return commands.map((command, index) =>
    expected[index] === '(cd {{app}} && ...)' && command.startsWith('(cd {{app}} && ') && command.endsWith(')')
      ? expected[index]
      : command
  );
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
  P + 'no starting point of the published {string} profile has a command equal to {string}',
  function (profile, forbiddenCommand) {
    const data = readPublishedProfile(profile);
    assert.ok(
      Array.isArray(data.starting_points) && data.starting_points.length > 0,
      `${P}${profile}: missing starting_points`
    );
    for (const point of data.starting_points) {
      assert.ok(
        Array.isArray(point.commands) && point.commands.length > 0,
        `${P}${profile} (${point.name}): missing commands array`
      );
      assert.equal(
        point.commands.includes(forbiddenCommand),
        false,
        `${P}${profile} (${point.name}): commands must not include standalone ${JSON.stringify(forbiddenCommand)}`
      );
    }
  }
);

Then(
  P + 'the published {string} first starting point commands end with:',
  function (profile, docString) {
    const expected = JSON.parse(docString);
    const data = readPublishedProfile(profile);
    assert.ok(
      Array.isArray(data.starting_points) && data.starting_points.length > 0,
      `${P}${profile}: missing starting_points`
    );
    const commands = data.starting_points[0].commands;
    assert.ok(
      Array.isArray(commands) && commands.length >= expected.length,
      `${P}${profile}: first starting point has too few commands`
    );
    assert.deepEqual(
      asRecorded(commands.slice(-expected.length), expected),
      expected,
      `${P}${profile}: first starting point commands did not end with expected parent-folder commands`
    );
  }
);

Then(
  P + 'the published {string} starting point {string} has exact commands:',
  function (profile, startingPointName, docString) {
    const expected = JSON.parse(docString);
    const data = readPublishedProfile(profile);
    assert.ok(
      Array.isArray(data.starting_points) && data.starting_points.length > 0,
      `${P}${profile}: missing starting_points`
    );
    const point = data.starting_points.find((sp) => sp.name === startingPointName);
    assert.ok(point, `${P}${profile}: starting point not found: ${startingPointName}`);
    assert.deepEqual(
      asRecorded(point.commands, expected),
      expected,
      `${P}${profile} (${startingPointName}): commands did not match expected list`
    );
  }
);
