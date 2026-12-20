import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const { Then } = createRequire(import.meta.url)('@cucumber/cucumber');
const P = 'fastapi-signal-server-ready: ';
const generators = 'menu/generators';
const profile = generators + '/python-fastapi.json';
const declared = { url: 'http://127.0.0.1:8000/', body: '{"message":"Hello World"}' };
const commands = [
  'uvx fastapi-new {{app}}',
  '(cd {{app}} && uv sync --locked)',
  `(cd {{app}} && uv run python -c "from fastapi.testclient import TestClient; from main import app; response = TestClient(app).get('/'); assert response.status_code == 200")`,
  '(cd {{app}} && uv run fastapi dev --host 127.0.0.1)',
];
const profileWithoutDeclaration = '999e0bfe5fefb0f5bf405d48bcc21e670cc04145b8630a283a744e10695c25ad';
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const skip = /(^|\/)(node_modules|dist|\.generated|\.git|\.kogen)(\/|$)/;
let built = null;

function declarations(value, where, found = []) {
  if (Array.isArray(value)) value.forEach((item, index) => declarations(item, where + '[' + index + ']', found));
  else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      if (key === 'run_ready') found.push(where + '.run_ready');
      declarations(item, where + '.' + key, found);
    }
  }
  return found;
}

Then(P + 'the first FastAPI starting point declares run_ready with the loopback URL and the exact Hello World body', { timeout: -1 }, function () {
  const point = readJson(profile).starting_points[0];
  assert.deepEqual(point.run_ready, declared, P + 'starting_points[0].run_ready in ' + profile);
  assert.ok(!point.run_ready.body.endsWith('\n'), P + 'run_ready body in ' + profile + ' ends with a newline');
});

Then(P + 'the declared run_ready address is the one served by the fourth FastAPI command', { timeout: -1 }, function () {
  const point = readJson(profile).starting_points[0];
  assert.ok(point.run_ready, P + 'starting_points[0] of ' + profile + ' has no run_ready');
  const run = point.commands[3];
  assert.ok(run.includes('fastapi dev'), P + 'fourth command in ' + profile + ' is not a fastapi dev run: ' + run);
  assert.ok(!/(^|\s)(--port|-p)(\s|=)/.test(run), P + 'fourth command overrides the default port 8000: ' + run);
  const host = /--host[ =](\S+?)\)?$/.exec(run);
  assert.ok(host, P + 'fourth command has no --host: ' + run);
  const url = new URL(point.run_ready.url);
  assert.equal(url.hostname, host[1], P + 'run_ready host differs from the --host of ' + run);
  assert.equal(url.port, '8000', P + 'run_ready port differs from the FastAPI CLI default served by ' + run);
  assert.equal(url.pathname, '/', P + 'run_ready path of ' + point.run_ready.url);
});

Then(P + 'the four FastAPI commands and the rest of the FastAPI profile are unchanged', { timeout: -1 }, function () {
  const data = readJson(profile);
  const point = data.starting_points[0];
  assert.deepEqual(point.commands, commands, P + 'FastAPI commands');
  assert.equal(data.reviewed_on, '2026-12-20', P + 'reviewed_on of ' + profile);
  assert.ok(typeof data.evidence_status === 'string' && !data.evidence_status.includes('commands not executed'), P + 'evidence_status of ' + profile);
  assert.equal(point.notes.length, 3, P + 'note count of ' + profile);
  assert.ok(typeof point.notes[0] === 'string' && !point.notes[0].includes('0.0.7 release') && point.notes[0].includes('0.0.10 release'), P + 'first note of ' + profile);
  delete point.run_ready;
  delete data.reviewed_on;
  delete data.evidence_status;
  point.notes = point.notes.slice(1);
  const digest = crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
  assert.equal(digest, profileWithoutDeclaration, P + 'FastAPI profile apart from run_ready, reviewed_on, evidence_status and first note changed');
});

Then(P + 'run_ready is declared only on the first FastAPI starting point and the existing Go service declaration', { timeout: -1 }, function () {
  const found = [];
  for (const file of fs.readdirSync(generators).filter(name => name.endsWith('.json')).sort())
    found.push(...declarations(readJson(path.join(generators, file)), file));
  assert.deepEqual(found, ['go-service.json.starting_points[0].run_ready', 'python-fastapi.json.starting_points[0].run_ready'], P + 'run_ready declarations in ' + generators);
  assert.deepEqual(readJson(generators + '/go-service.json').starting_points[0].run_ready, { url: 'http://127.0.0.1:8080/', body: 'ok' }, P + 'go-service run_ready');
});

Then(P + 'the site build delivers the FastAPI generator JSON with run_ready intact', { timeout: -1 }, function () {
  if (!built) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fastapi-ready-build-'));
    fs.cpSync('.', dir, { recursive: true, filter: src => !skip.test(path.relative('.', src).split(path.sep).join('/')) });
    fs.symlinkSync(path.resolve('node_modules'), path.join(dir, 'node_modules'));
    const script = readJson(path.join(dir, 'package.json')).scripts.build;
    const bin = path.join(dir, 'node_modules', '.bin');
    const result = spawnSync('sh', ['-c', script], { cwd: dir, encoding: 'utf8', env: { ...process.env, PATH: bin + path.delimiter + process.env.PATH, NO_COLOR: '1' } });
    assert.equal(result.status, 0, P + 'npm build script: ' + String(result.stdout).slice(-1500) + String(result.stderr).slice(-1500));
    built = dir;
  }
  const delivered = fs.readFileSync(path.join(built, 'dist/generators/python-fastapi.json'), 'utf8');
  assert.equal(delivered, fs.readFileSync(profile, 'utf8'), P + 'dist/generators/python-fastapi.json differs from ' + profile);
  assert.deepEqual(JSON.parse(delivered).starting_points[0].run_ready, declared, P + 'dist/generators/python-fastapi.json run_ready');
  const index = readJson(path.join(built, 'dist/generators.json'));
  assert.deepEqual(index.profiles['python-fastapi'].starting_points[0].run_ready, declared, P + 'dist/generators.json python-fastapi run_ready');
});
