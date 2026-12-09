import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {root, readJson} from './helpers.js';

function validateCommands(commands, context) {
  assert.ok(Array.isArray(commands), `${context}: commands must be an array`);
  for (const command of commands) {
    assert.equal(typeof command, 'string', `${context}: commands entries must be strings`);
    for (const [placeholder] of command.matchAll(/\{\{.*?\}\}/gs))
      assert.equal(placeholder, '{{app}}', `${context}: unsupported placeholder ${placeholder}`);
  }
}

const directory = path.join(root, 'menu/generators');
for (const file of fs.readdirSync(directory).filter(file => file.endsWith('.json'))) {
  test(`generator commands: ${file}`, () => {
    const data = readJson(`menu/generators/${file}`);
    for (const [index, startingPoint] of data.starting_points.entries()) {
      if (Object.hasOwn(startingPoint, 'commands'))
        validateCommands(startingPoint.commands, `${file} starting point ${index + 1} (${startingPoint.name})`);
    }
  });
}

test('generator commands validation accepts strings and only the app placeholder', () => {
  validateCommands([], 'fixture');
  validateCommands(['mix deps.get', 'mix phx.new {{app}}', 'cd {{app}} && echo {{app}}'], 'fixture');
});

test('generator commands validation rejects non-arrays, non-strings and other placeholders', () => {
  for (const commands of ['mix deps.get', [42], ['mix phx.new {{name}}']])
    assert.throws(() => validateCommands(commands, 'fixture.json starting point 1'), /fixture\.json starting point 1/);
});
