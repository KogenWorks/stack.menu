import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const ROOT = process.cwd();
let built = false;

const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

Given('fix-blood-bsqlite-description: the site is built', { timeout: 110_000 }, () => {
  if (built) return;
  execFileSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'pipe', encoding: 'utf8' });
  built = true;
});

Then('fix-blood-bsqlite-description: {string} contains {string}', (file, text) => {
  assert.ok(read(file).includes(text), `${file} must contain "${text}"`);
});

Then('fix-blood-bsqlite-description: {string} does not contain {string}', (file, text) => {
  assert.ok(!read(file).includes(text), `${file} must not contain "${text}"`);
});

Then(
  'fix-blood-bsqlite-description: apart from the note in parentheses after {string}, {string} still has the SHA-256 {string}',
  (anchor, file, expected) => {
    const parts = read(file).split(`${anchor} (`);
    assert.equal(parts.length, 2, `${file} must have exactly one note in parentheses after ${anchor}`);
    const [head, tail] = parts;
    const close = tail.indexOf(')');
    assert.ok(close >= 0, `the note after ${anchor} in ${file} must be closed`);
    const rest = `${head}${anchor} (${tail.slice(close)}`;
    const actual = createHash('sha256').update(rest).digest('hex');
    assert.equal(actual, expected, `${file} must not change outside the note after ${anchor}`);
  }
);
