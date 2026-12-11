import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { Given, When, Then, After } = require('@cucumber/cucumber');
const P = 'stack-menu-make-check-all-steps: ';
const NPM = 'npm';
const scratchDirs = [];

const list = (text) => (text === 'none' ? [] : text.split(',').map((item) => item.trim()));

After(function () {
  while (scratchDirs.length) fs.rmSync(scratchDirs.pop(), { recursive: true, force: true });
});

Given(P + 'a scratch project with syntax errors in {string} and failing npm scripts {string}', function (badFiles, badScripts) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'make-check-all-'));
  scratchDirs.push(dir);
  const bad = list(badFiles);
  const files = ['functions/a.js', 'lib/a.js', 'public/a.js', 'public/design/a.js', 'scripts/a.mjs', 'scripts/a.py', ...bad];
  for (const file of new Set(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), '');
  }
  const bin = path.join(dir, '.stubs');
  fs.mkdirSync(bin);
  const log = path.join(dir, 'calls.log');
  const failingScripts = list(badScripts);
  const stubs = {
    node: `case "\${2##*/}" in bad*) echo "SyntaxError: $2" >&2; exit 1;; esac\nexit 0\n`,
    python3: `for a in "$@"; do case "\${a##*/}" in bad*) echo "Error compiling $a" >&2; exit 1;; esac; done\nexit 0\n`,
    [NPM]: `${failingScripts.map((name) => `if [ "$2" = "${name}" ]; then echo "script ${name} failed" >&2; exit 1; fi\n`).join('')}exit 0\n`,
  };
  const prefix = { node: 'node', python3: 'python3', [NPM]: '${STACK_MENU_CHECK_AGENT:+STACK_MENU_CHECK_AGENT=$STACK_MENU_CHECK_AGENT }' + NPM };
  for (const [name, body] of Object.entries(stubs)) {
    const file = path.join(bin, name);
    fs.writeFileSync(file, `#!/bin/sh\necho "${prefix[name]} $*" >> "${log}"\n${body}`);
    fs.chmodSync(file, 0o755);
  }
  const expectedJs = files.filter((file) => /\.m?js$/.test(file));
  const python = files.filter((file) => file.endsWith('.py'));
  this.scratch = { dir, bin, log, expectedJs: [...new Set(expectedJs)], python: [...new Set(python)].sort() };
});

When(P + 'make check runs in the scratch project', function () {
  const { dir, bin } = this.scratch;
  assert.ok(fs.existsSync('Makefile'), `${P}the repository root has no Makefile`);
  fs.copyFileSync('Makefile', path.join(dir, 'Makefile'));
  if (fs.existsSync('scripts/check.sh')) fs.copyFileSync('scripts/check.sh', path.join(dir, 'scripts', 'check.sh'));
  const env = { ...process.env, MAKEFLAGS: '', MFLAGS: '', MAKELEVEL: '', PATH: `${bin}${path.delimiter}${process.env.PATH || ''}` };
  delete env.STACK_MENU_CHECK_AGENT;
  const result = spawnSync('make', ['check'], { cwd: dir, env, encoding: 'utf8', timeout: 60000 });
  assert.ok(result.error === undefined, `${P}could not run make check: ${result.error && result.error.message}`);
  this.result = result;
});

Then(P + 'make check exited with status zero', function () {
  assert.equal(this.result.status, 0, `${P}make check exited ${this.result.status}; stdout: ${this.result.stdout}; stderr: ${this.result.stderr}`);
});

Then(P + 'make check exited non-zero', function () {
  assert.ok(this.result.status !== 0 && this.result.status !== null, `${P}make check exited ${this.result.status}; stdout: ${this.result.stdout}`);
});

Then(P + 'every JS file was syntax-checked once and then the other three steps ran in order', function () {
  const { log, expectedJs, python } = this.scratch;
  const calls = fs.existsSync(log) ? fs.readFileSync(log, 'utf8').split('\n').filter((line) => line.length > 0) : [];
  const jsCalls = calls.filter((line) => line.startsWith('node '));
  assert.deepEqual([...jsCalls].sort(), expectedJs.map((file) => `node --check ${file}`).sort(), `${P}the JS syntax step did not check every matching file exactly once; calls: ${JSON.stringify(calls)}`);
  const rest = calls.slice(jsCalls.length);
  assert.deepEqual(calls.slice(0, jsCalls.length), jsCalls, `${P}node calls were not first`);
  assert.equal(rest.length, 3, `${P}expected python3, build and check calls after the JS files; calls: ${JSON.stringify(calls)}`);
  assert.ok(rest[0].startsWith('python3 -m py_compile '), `${P}second step was not python3 -m py_compile: ${JSON.stringify(rest)}`);
  assert.deepEqual(rest[0].slice('python3 -m py_compile '.length).split(' ').sort(), python, `${P}py_compile did not receive every scripts/*.py file: ${rest[0]}`);
  assert.equal(rest[1], `${NPM} run build`, `${P}third step was not the build script call: ${JSON.stringify(rest)}`);
  assert.equal(rest[2], `STACK_MENU_CHECK_AGENT=1 ${NPM} run check`, `${P}fourth step was not the check script call with STACK_MENU_CHECK_AGENT=1: ${JSON.stringify(rest)}`);
});

Then(P + 'the output reports {string}', function (names) {
  const output = this.result.stdout;
  for (const name of list(names)) {
    assert.ok(output.includes(name), `${P}the output does not report ${name}; stdout: ${output}`);
  }
});

Then(P + 'the last line of the output is {string}', function (expected) {
  const lines = this.result.stdout.split('\n').filter((line) => line.trim().length > 0);
  assert.equal(lines[lines.length - 1], expected, `${P}the last output line differs; stdout: ${this.result.stdout}`);
});
