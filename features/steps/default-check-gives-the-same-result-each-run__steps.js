import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { Given, When, Then, After, setDefaultTimeout } = require('@cucumber/cucumber');

setDefaultTimeout(115000);

const P = 'default-check-gives-the-same-result-each-run: ';
const root = process.cwd();
const skip = /(^|\/)(node_modules|dist|\.generated|\.git|\.kogen)(\/|$)/;

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const tail = (text) => String(text || '').split('\n').slice(-40).join('\n');

function buildPathWithoutClaude(basePath, tempDirs) {
  const dirs = [];
  for (const entry of (basePath || '').split(path.delimiter)) {
    if (!entry) continue;
    let hasClaude = false;
    try {
      fs.accessSync(path.join(entry, 'claude'), fs.constants.F_OK);
      hasClaude = true;
    } catch {
      hasClaude = false;
    }
    if (!hasClaude) {
      dirs.push(entry);
      continue;
    }
    const shadow = fs.mkdtempSync(path.join(os.tmpdir(), 'stack-menu-nocl-'));
    tempDirs.push(shadow);
    for (const name of fs.readdirSync(entry)) {
      if (name === 'claude') continue;
      try {
        fs.symlinkSync(path.join(entry, name), path.join(shadow, name));
      } catch {
        // Ignore transient entries that disappear while mirroring the PATH directory.
      }
    }
    dirs.push(shadow);
  }
  return dirs.join(path.delimiter);
}

function runPackageScript(name, options) {
  const cwd = options.cwd;
  const scripts = readJson(path.join(cwd, 'package.json')).scripts || {};
  if (typeof scripts[name] !== 'string') {
    return { status: 127, output: `package.json has no script ${name}` };
  }
  const env = { ...process.env, ...options.env };
  env.PATH = `${path.join(cwd, 'node_modules', '.bin')}${path.delimiter}${env.PATH || ''}`;
  const deadline = Date.now() + options.timeout;
  let output = '';
  const execute = (script) => {
    for (const segment of script.split(' && ')) {
      const delegated = segment.trim().match(/^npm\s+run\s+(\S+)$/);
      if (delegated) {
        if (typeof scripts[delegated[1]] !== 'string') {
          output += `\npackage.json has no script ${delegated[1]}\n`;
          return 127;
        }
        const status = execute(scripts[delegated[1]]);
        if (status !== 0) return status;
        continue;
      }
      const remaining = Math.max(1000, deadline - Date.now());
      const result = spawnSync('sh', ['-c', segment], {
        cwd,
        env,
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
        timeout: remaining,
      });
      output += `$ ${segment}\n${result.stdout || ''}${result.stderr || ''}`;
      if (result.error) {
        output += `\n${String(result.error)}\n`;
        return 1;
      }
      if (result.status !== 0) return result.status ?? 1;
    }
    return 0;
  };
  return { status: execute(scripts[name]), output };
}

After(function () {
  for (const dir of this.tempDirs || []) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

Given(P + 'a disposable copy of the project', function () {
  this.tempDirs = [];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stack-menu-check-'));
  this.tempDirs.push(dir);
  fs.cpSync(root, dir, {
    recursive: true,
    filter: (src) => !skip.test(path.relative(root, src).split(path.sep).join('/')),
  });
  fs.symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules'));
  this.copy = dir;
});

When(P + 'the check script runs with STACK_MENU_CHECK_AGENT=1 and no claude on PATH', function () {
  const cleanPath = buildPathWithoutClaude(process.env.PATH, this.tempDirs);
  this.checkResult = runPackageScript('check', {
    cwd: this.copy,
    timeout: 100000,
    env: {
      PATH: cleanPath,
      STACK_MENU_CHECK_AGENT: '1',
      NO_COLOR: '1',
      FORCE_COLOR: '0',
    },
  });
});

Then(P + 'the check script exits with status 0', function () {
  assert.equal(
    this.checkResult.status,
    0,
    `${P}check script exited with status ${this.checkResult.status}\n${tail(this.checkResult.output)}`,
  );
});

Then(P + 'the check output shows the site build, scenario tests and compiler validation passed', function () {
  const out = this.checkResult.output;
  assert.ok(
    fs.existsSync(path.join(this.copy, 'dist', 'index.html')) &&
      fs.existsSync(path.join(this.copy, 'dist', 'llms.txt')),
    `${P}site build did not produce dist/index.html and dist/llms.txt\n${tail(out)}`,
  );
  const passMatch = out.match(/ℹ pass (\d+)/);
  assert.ok(
    passMatch && Number(passMatch[1]) > 0 && /ℹ fail 0\b/.test(out),
    `${P}scenario test summary did not report passing tests with 0 failures\n${tail(out)}`,
  );
  assert.ok(
    out.includes('ok  real policy loads and renders'),
    `${P}compiler validation did not report success\n${tail(out)}`,
  );
});

Then(P + 'the check:agent script in package.json is {string}', function (expected) {
  const pkg = readJson(path.join(root, 'package.json'));
  assert.equal(
    pkg.scripts?.['check:agent'],
    expected,
    `${P}package.json scripts["check:agent"] was ${JSON.stringify(pkg.scripts?.['check:agent'])}`,
  );
});

Then(P + 'the check script in package.json does not contain {string}', function (forbidden) {
  const pkg = readJson(path.join(root, 'package.json'));
  assert.equal(typeof pkg.scripts?.check, 'string', `${P}package.json has no check script`);
  assert.ok(
    !pkg.scripts.check.includes(forbidden),
    `${P}package.json scripts.check still contains ${JSON.stringify(forbidden)}: ${pkg.scripts.check}`,
  );
});
