import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const P = 'starting-points-publish-commands: ';
const DATABASE_PATTERN = /--database\b|\b(postgres|postgresql|mysql|sqlite3?|mssql|tds)\b/i;
let built = false;

function readBuiltGenerator(profile) {
  const file = path.join('dist', 'generators', `${profile}.json`);
  assert.ok(fs.existsSync(file), `${P}built generator file is missing: ${file}`);
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function findStartingPoint(data, name) {
  assert.ok(Array.isArray(data.starting_points), `${P}starting_points is not an array`);
  const point = data.starting_points.find((sp) => sp.name === name);
  assert.ok(point, `${P}starting point not found: ${name}`);
  return point;
}

function tokenize(command) {
  return String(command).trim().split(/\s+/).filter(Boolean);
}

function isAppCreationCommand(command) {
  const tokens = tokenize(command);
  return (
    tokens.length >= 3 &&
    tokens[0] === 'mix' &&
    (tokens[1] === 'phx.new' || tokens[1] === 'new') &&
    !tokens[2].startsWith('-')
  );
}

function normalizeDetailCreation(command) {
  const tokens = tokenize(command);
  tokens[2] = '{{app}}';
  return tokens.join(' ');
}

function normalizeCommandCreation(command) {
  return tokenize(command).join(' ');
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
  P + 'the built generator file {string} has a starting point {string} with a non-empty commands list using {string}',
  function (profile, startingPointName, placeholder) {
    const data = readBuiltGenerator(profile);
    const point = findStartingPoint(data, startingPointName);
    assert.ok(
      Array.isArray(point.commands) && point.commands.length > 0,
      `${P}${startingPointName}: expected a non-empty commands array, got ${JSON.stringify(point.commands)}`
    );
    for (const cmd of point.commands) {
      assert.equal(typeof cmd, 'string', `${P}${startingPointName}: command must be a string: ${JSON.stringify(cmd)}`);
      assert.ok(cmd.trim().length > 0, `${P}${startingPointName}: command must not be blank`);
      for (const [found] of cmd.matchAll(/\{\{.*?\}\}/gs)) {
        assert.equal(
          found,
          placeholder,
          `${P}${startingPointName}: unexpected placeholder ${found} in ${JSON.stringify(cmd)}`
        );
      }
    }
    assert.ok(
      point.commands.some((cmd) => cmd.includes(placeholder)),
      `${P}${startingPointName}: expected at least one command to use ${placeholder}, got ${JSON.stringify(point.commands)}`
    );
  }
);

Then(
  P + 'the {string} commands create a Phoenix app without HTML and without assets and name no database',
  function (startingPointName) {
    const data = readBuiltGenerator('elixir-phoenix-liveview');
    const point = findStartingPoint(data, startingPointName);
    assert.ok(Array.isArray(point.commands), `${P}${startingPointName}: commands is not an array`);

    const phxCreate = point.commands.find((cmd) => {
      const tokens = tokenize(cmd);
      return tokens[0] === 'mix' && tokens[1] === 'phx.new' && tokens.includes('{{app}}');
    });
    assert.ok(
      phxCreate,
      `${P}${startingPointName}: expected a "mix phx.new" command using {{app}}, got ${JSON.stringify(point.commands)}`
    );

    const tokens = tokenize(phxCreate);
    assert.ok(
      tokens.includes('--no-html'),
      `${P}${startingPointName}: expected --no-html in ${JSON.stringify(phxCreate)}`
    );
    assert.ok(
      tokens.includes('--no-assets'),
      `${P}${startingPointName}: expected --no-assets in ${JSON.stringify(phxCreate)}`
    );

    for (const cmd of point.commands) {
      assert.equal(
        DATABASE_PATTERN.test(cmd),
        false,
        `${P}${startingPointName}: command must not name a database: ${JSON.stringify(cmd)}`
      );
    }
  }
);

Then(
  P + 'every starting point in the built generator file {string} has app-creation commands in command_details matching commands apart from the app name placeholder',
  function (profile) {
    const data = readBuiltGenerator(profile);
    assert.ok(
      Array.isArray(data.starting_points) && data.starting_points.length > 0,
      `${P}${profile}: expected non-empty starting_points`
    );

    for (const point of data.starting_points) {
      assert.ok(
        Array.isArray(point.commands) && point.commands.length > 0,
        `${P}${point.name}: expected non-empty commands array`
      );
      assert.ok(
        Array.isArray(point.command_details) && point.command_details.length > 0,
        `${P}${point.name}: expected non-empty command_details array`
      );

      const commandCreates = point.commands
        .filter(isAppCreationCommand)
        .map(normalizeCommandCreation);
      const detailCreates = point.command_details
        .map((entry) => entry.run)
        .filter(isAppCreationCommand)
        .map(normalizeDetailCreation);

      assert.ok(
        commandCreates.length > 0,
        `${P}${point.name}: no app-creation command found in commands: ${JSON.stringify(point.commands)}`
      );
      assert.ok(
        detailCreates.length > 0,
        `${P}${point.name}: no app-creation command found in command_details`
      );
      assert.deepEqual(
        detailCreates,
        commandCreates,
        `${P}${point.name}: command_details creation commands do not match commands`
      );
    }
  }
);

Then(
  P + 'neither {string} nor {string} fixes a database in commands or command_details',
  function (firstName, secondName) {
    const data = readBuiltGenerator('elixir-phoenix-liveview');
    for (const name of [firstName, secondName]) {
      const point = findStartingPoint(data, name);
      if (Array.isArray(point.commands)) {
        for (const cmd of point.commands) {
          assert.equal(
            DATABASE_PATTERN.test(cmd),
            false,
            `${P}${name}: commands fixes a database in ${JSON.stringify(cmd)}`
          );
        }
      }
      if (Array.isArray(point.command_details)) {
        for (const detail of point.command_details) {
          assert.equal(
            DATABASE_PATTERN.test(detail.run),
            false,
            `${P}${name}: command_details fixes a database in ${JSON.stringify(detail.run)}`
          );
        }
      }
    }
  }
);

Then(
  P + 'the built generator file {string} starting point {string} has exactly these commands in order:',
  function (profile, startingPointName, docString) {
    const expected = JSON.parse(docString);
    const data = readBuiltGenerator(profile);
    const point = findStartingPoint(data, startingPointName);
    assert.deepEqual(
      point.commands,
      expected,
      `${P}${startingPointName}: commands changed from expected list`
    );
  }
);

Then(P + 'the generator validation tests pass on the built site', { timeout: 60000 }, function () {
  execFileSync(
    process.execPath,
    ['--test', 'tests/scenarios/10-generator-commands.test.js', 'tests/scenarios/8-representations.test.js'],
    {
      encoding: 'utf8',
      timeout: 55000,
      maxBuffer: 16 * 1024 * 1024,
    }
  );
});
