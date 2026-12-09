import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');
const P = 'stack-menu-generator-commands: ';
const SOURCE_DIR = 'menu/generators';
const PHOENIX = 'elixir-phoenix-liveview';
const PHOENIX_COMMANDS = [
  'mix archive.install hex phx_new --force',
  'mix phx.new {{app}} --database postgres --install',
  'cd {{app}}',
  'yes y | mix phx.gen.auth Accounts User users',
  'mix deps.get',
];
let built = false;

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const sourceIds = () => {
  const ids = fs.readdirSync(SOURCE_DIR).filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -5)).sort();
  assert.ok(ids.length > 0, `${P}no generator files found in ${SOURCE_DIR}`);
  return ids;
};
const escapeHtml = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

// Runs a package.json script the way the package manager does, but starts each program directly:
// segments joined by && run in order through the shell with node_modules/.bin on PATH; a segment
// that delegates to another package script is expanded recursively. The first failing segment wins.
function runScript(name, options) {
  const cwd = options.cwd || process.cwd();
  const scripts = readJson(path.join(cwd, 'package.json')).scripts;
  assert.ok(scripts[name], `${P}package.json has no script ${name}`);
  const env = { ...process.env, ...options.env };
  env.PATH = `${path.join(cwd, 'node_modules', '.bin')}${path.delimiter}${env.PATH || ''}`;
  const deadline = Date.now() + options.timeout;
  let output = '';
  const execute = (script) => {
    for (const segment of script.split(' && ')) {
      const delegated = segment.trim().match(/^npm\s+run\s+(\S+)$/);
      if (delegated) {
        const status = execute(scripts[delegated[1]]);
        if (status !== 0) return status;
        continue;
      }
      const result = spawnSync('sh', ['-c', segment], { cwd, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: Math.max(1000, deadline - Date.now()) });
      output += `$ ${segment}\n${result.stdout || ''}${result.stderr || ''}`;
      if (result.status !== 0) return result.status === null ? -1 : result.status;
    }
    return 0;
  };
  return { status: execute(scripts[name]), output };
}

Given(P + 'a fresh production build', { timeout: 100000 }, function () {
  if (built) return;
  const result = runScript('build', { timeout: 90000 });
  assert.equal(result.status, 0, `${P}the production build failed (status ${result.status}):\n${result.output.slice(-4000)}`);
  built = true;
});

Then(P + 'the first starting point of {string} has exactly these commands in order:', function (profile, docString) {
  const expected = JSON.parse(docString);
  assert.deepEqual(expected, PHOENIX_COMMANDS, `${P}the feature's command list drifted`);
  const data = readJson(path.join(SOURCE_DIR, `${profile}.json`));
  assert.deepEqual(data.starting_points[0].commands, expected, `${P}${profile}.json starting_points[0].commands`);
});

Then(P + 'every generator source file is published in the build output as a generators directory file named after its profile with identical JSON', function () {
  for (const id of sourceIds()) {
    const published = path.join('dist', 'generators', `${id}.json`);
    assert.ok(fs.existsSync(published), `${P}${published} is missing from the build output`);
    assert.deepEqual(readJson(published), readJson(path.join(SOURCE_DIR, `${id}.json`)), `${P}${published} differs from ${SOURCE_DIR}/${id}.json`);
  }
});

Then(P + 'the combined generators.json lists each profile exactly as its published file', function () {
  const combined = readJson(path.join('dist', 'generators.json')).profiles;
  for (const id of sourceIds()) {
    const published = path.join('dist', 'generators', `${id}.json`);
    assert.ok(fs.existsSync(published), `${P}${published} is missing from the build output`);
    assert.deepEqual(combined[id], readJson(published), `${P}dist/generators.json profile ${id} differs from ${published}`);
  }
});

Then(P + 'each guide page still shows every command object of its generator file with its working directory and purpose', function () {
  let seen = 0;
  for (const id of sourceIds()) {
    const page = fs.readFileSync(path.join('dist', 'stacks', id, 'index.html'), 'utf8');
    const data = readJson(path.join(SOURCE_DIR, `${id}.json`));
    for (const group of [...data.starting_points, ...data.follow_up_generators]) {
      for (const value of Object.values(group)) {
        if (!Array.isArray(value)) continue;
        for (const item of value) {
          if (!item || typeof item !== 'object' || typeof item.run !== 'string') continue;
          seen += 1;
          for (const field of ['run', 'cwd', 'purpose']) {
            assert.ok(page.includes(escapeHtml(item[field])), `${P}dist/stacks/${id}/index.html lost the ${field} of command ${JSON.stringify(item.run)}`);
          }
        }
      }
    }
  }
  assert.ok(seen > 0, `${P}found no command objects to compare`);
});

function checkInScratchCopy(badEntry, label, expectedFile) {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'generator-commands-'));
  try {
    const skip = ['node_modules', 'dist', '.generated', '.git', '.kogen'].map((name) => path.join(process.cwd(), name));
    fs.cpSync(process.cwd(), scratch, { recursive: true, filter: (src) => !skip.includes(path.resolve(src)) });
    fs.symlinkSync(path.join(process.cwd(), 'node_modules'), path.join(scratch, 'node_modules'));
    const file = path.join(scratch, SOURCE_DIR, `${PHOENIX}.json`);
    const data = readJson(file);
    data.starting_points[0].commands = [...PHOENIX_COMMANDS, badEntry];
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
    const PATH = (process.env.PATH || '').split(path.delimiter).filter((dir) => !fs.existsSync(path.join(dir, 'claude'))).join(path.delimiter);
    const result = runScript('check', { cwd: scratch, timeout: 100000, env: { PATH, STACK_MENU_CHECK_AGENT: '1' } });
    assert.ok(result.status !== 0, `${P}the scenario checks with STACK_MENU_CHECK_AGENT=1 did not fail with ${label} (status ${result.status}):\n${result.output.slice(-3000)}`);
    assert.ok(result.output.includes(expectedFile), `${P}the failing check with ${label} did not name ${expectedFile}:\n${result.output.slice(-3000)}`);
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

Then(P + 'in a scratch copy a commands entry containing {string} makes the scenario checks fail and name {string}', { timeout: 110000 }, function (entry, file) {
  checkInScratchCopy(entry, `the entry ${JSON.stringify(entry)}`, file);
});

Then(P + 'in a scratch copy a commands entry that is the number 42 makes the scenario checks fail and name {string}', { timeout: 110000 }, function (file) {
  checkInScratchCopy(42, 'a numeric entry', file);
});
