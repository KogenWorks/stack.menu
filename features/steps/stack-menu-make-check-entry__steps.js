import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

const require = createRequire(import.meta.url);
const { Given, Then, After } = require('@cucumber/cucumber');
const P = 'stack-menu-make-check-entry: ';
const scratchDirs = [];

const cleanEnv = (extra) => ({ ...process.env, MAKEFLAGS: '', MFLAGS: '', MAKELEVEL: '', ...extra });
const makeScratch = (prefix) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  scratchDirs.push(dir);
  return dir;
};
const copyMakefile = (dir) => {
  assert.ok(fs.existsSync('Makefile'), `${P}the repository root has no Makefile`);
  fs.copyFileSync('Makefile', path.join(dir, 'Makefile'));
};
const runMake = (args, cwd, env) => {
  const result = spawnSync('make', args, { cwd, env: cleanEnv(env), encoding: 'utf8', timeout: 60000 });
  assert.ok(result.error === undefined, `${P}could not run make ${args.join(' ')}: ${result.error && result.error.message}`);
  return result;
};

After(function () {
  while (scratchDirs.length) fs.rmSync(scratchDirs.pop(), { recursive: true, force: true });
});

Then(P + 'make -n check prints exactly these commands in order, also when a file named check exists:', function (docString) {
  const expected = docString.split('\n').map((line) => line.trim()).filter((line) => line.length > 0);
  assert.equal(expected.length, 4, `${P}the feature lists 4 commands`);
  const plain = runMake(['-n', 'check'], process.cwd());
  assert.equal(plain.status, 0, `${P}make -n check exited ${plain.status}: ${plain.stderr}`);
  assert.deepEqual(plain.stdout.split('\n').filter((line) => line.length > 0), expected, `${P}make -n check printed other commands or another order`);
  const dir = makeScratch('make-check-phony-');
  copyMakefile(dir);
  fs.writeFileSync(path.join(dir, 'check'), '');
  const phony = runMake(['-n', 'check'], dir);
  assert.equal(phony.status, 0, `${P}make -n check with a file named check exited ${phony.status}: ${phony.stderr}`);
  assert.deepEqual(phony.stdout.split('\n').filter((line) => line.length > 0), expected, `${P}with a file named check present, make -n check did not print the 4 commands (check is not declared .PHONY)`);
});

Given(P + 'a scratch directory with source files for every listed glob and stub programs node, python3 and npm that log each call, node failing', function () {
  const dir = makeScratch('make-check-stop-');
  for (const file of ['functions/a.js', 'lib/a.js', 'public/a.js', 'public/design/a.js', 'scripts/a.mjs', 'scripts/a.py']) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), '');
  }
  const bin = path.join(dir, '.stubs');
  fs.mkdirSync(bin);
  const log = path.join(dir, 'calls.log');
  for (const [name, status] of [['node', 1], ['python3', 0], ['npm', 0]]) {
    const file = path.join(bin, name);
    fs.writeFileSync(file, `#!/bin/sh\necho "${name} $*" >> "${log}"\nexit ${status}\n`);
    fs.chmodSync(file, 0o755);
  }
  this.scratch = { dir, bin, log };
});

Then(P + 'make check in the scratch directory exits non-zero and runs only the failing first command', function () {
  const { dir, bin, log } = this.scratch;
  copyMakefile(dir);
  const result = runMake(['check'], dir, { PATH: `${bin}${path.delimiter}${process.env.PATH || ''}` });
  const calls = fs.existsSync(log) ? fs.readFileSync(log, 'utf8').split('\n').filter((line) => line.length > 0) : [];
  assert.ok(calls.some((line) => line.startsWith('node --check')), `${P}the first command never ran node --check; calls: ${JSON.stringify(calls)}; stderr: ${result.stderr}`);
  const later = calls.filter((line) => !line.startsWith('node '));
  assert.deepEqual(later, [], `${P}a later command ran after the first failed: ${JSON.stringify(later)}`);
  assert.ok(result.status !== 0 && result.status !== null, `${P}make check exited ${result.status} although the first command failed`);
});

Then(P + 'README.md tells the reader to run `make check` before finishing a change', function () {
  const paragraphs = fs.readFileSync('README.md', 'utf8').split(/\n\s*\n/);
  const named = paragraphs.filter((paragraph) => paragraph.includes('make check'));
  assert.ok(named.length > 0, `${P}README.md does not mention make check`);
  assert.ok(named.some((paragraph) => /\bbefore\b/i.test(paragraph) && /\bfinish/i.test(paragraph)), `${P}README.md mentions make check but does not say to run it before finishing a change: ${JSON.stringify(named)}`);
});

Then(P + '.kogen\\/project.yaml has the SHA-256 {word}', function (expected) {
  const actual = crypto.createHash('sha256').update(fs.readFileSync('.kogen/project.yaml')).digest('hex');
  assert.equal(actual, expected, `${P}.kogen/project.yaml differs from the base commit`);
});
