import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const { Then } = createRequire(import.meta.url)('@cucumber/cucumber');
const P = 'finish-django-generation-after-http-success: ';
const generators = 'menu/generators';
const profile = generators + '/python-django.json';
const firstThree = [
  'uv init --no-package {{app}}',
  '(cd {{app}} && uv add django && uv run django-admin startproject config . && uv run python manage.py check)',
  '(cd {{app}} && uv run python manage.py test)',
];
const profileWithoutRunCommandAndNote = '1af0fc02722b40d8a1debabd76713638e38f7afc6a31371efb6c1946750cd85f';
const runserver = 'uv run python manage.py runserver 127.0.0.1:8000';
const uvDir = path.join(os.tmpdir(), 'finish-django-generation-after-http-success-uv');
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
let scaffold = null;

function run(command, cwd, env) {
  return spawnSync('sh', ['-c', command], { cwd, env, encoding: 'utf8' });
}

function fourth() {
  const commands = readJson(profile).starting_points[0].commands;
  assert.equal(commands.length, 4, P + 'command count of ' + profile);
  return commands[3];
}

function refuseBlocking(command) {
  assert.ok(!/runserver|serve_forever/.test(command), P + 'the fourth command would never finish, not run: ' + command);
}

function ensureScaffold() {
  if (scaffold) return scaffold;
  if (!fs.existsSync(path.join(uvDir, 'uv'))) {
    const install = run('curl -LsSf https://astral.sh/uv/install.sh | sh', os.tmpdir(), { ...process.env, UV_UNMANAGED_INSTALL: uvDir });
    assert.ok(fs.existsSync(path.join(uvDir, 'uv')), P + 'uv install into ' + uvDir + ': ' + install.stdout + install.stderr);
  }
  const env = { ...process.env, PATH: uvDir + path.delimiter + process.env.PATH, NO_COLOR: '1' };
  delete env.VIRTUAL_ENV;
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'django-scaffold-'));
  const commands = readJson(profile).starting_points[0].commands.slice(0, 3);
  commands.forEach((command, index) => {
    const result = run(command.replaceAll('{{app}}', 'scaffold'), parent, env);
    assert.equal(result.status, 0, P + 'command ' + (index + 1) + ' of ' + profile + ' on the disposable scaffold: ' + command + '\n' + result.stdout + result.stderr);
  });
  process.on('exit', () => fs.rmSync(parent, { recursive: true, force: true }));
  scaffold = { parent, env, app: path.join(parent, 'scaffold') };
  return scaffold;
}

function runFourth() {
  const command = fourth();
  refuseBlocking(command);
  const s = ensureScaffold();
  return { command, result: run(command.replaceAll('{{app}}', 'scaffold'), s.parent, s.env) };
}

function withAppended(file, text, check) {
  const s = ensureScaffold();
  const target = path.join(s.app, file);
  const original = fs.readFileSync(target, 'utf8');
  const baseline = runFourth();
  assert.equal(baseline.result.status, 0, P + 'unmodified generated application: ' + baseline.command + '\n' + baseline.result.stdout + baseline.result.stderr);
  fs.writeFileSync(target, original + text);
  try { check(runFourth()); } finally { fs.writeFileSync(target, original); }
}

Then(P + 'the first three Django commands and the rest of the Django profile are unchanged apart from the run command and one added note', { timeout: -1 }, function () {
  const data = readJson(profile);
  const point = data.starting_points[0];
  assert.deepEqual(point.commands.slice(0, 3), firstThree, P + 'first three commands of ' + profile);
  assert.equal(point.commands.length, 4, P + 'command count of ' + profile);
  assert.equal(point.notes.length, 4, P + 'note count of ' + profile);
  assert.equal(data.reviewed_on, '2026-12-20', P + 'reviewed_on of ' + profile);
  assert.ok(typeof data.evidence_status === 'string' && data.evidence_status.includes('Executed 2026-12-20'), P + 'evidence_status of ' + profile);
  const sourcesJson = JSON.stringify(data.sources);
  assert.ok(sourcesJson.includes('docs.djangoproject.com/en/6.1/') && !sourcesJson.includes('docs.djangoproject.com/en/6.0/'), P + 'sources of ' + profile);
  delete data.reviewed_on;
  delete data.evidence_status;
  delete data.sources;
  point.commands = point.commands.slice(0, 3);
  point.notes = point.notes.slice(0, 3);
  const digest = crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
  assert.equal(digest, profileWithoutRunCommandAndNote, P + 'profile apart from the fourth command, fourth note, reviewed_on, evidence_status and sources changed');
});

Then(P + 'the fourth Django command serves the generated config.wsgi application once with wsgiref on loopback port 0 and releases its listener', { timeout: -1 }, function () {
  const command = fourth();
  refuseBlocking(command);
  assert.ok(command.includes('config.wsgi'), P + 'fourth command does not load the generated config.wsgi application: ' + command);
  assert.ok(command.includes('wsgiref'), P + 'fourth command does not use wsgiref: ' + command);
  assert.ok(/make_server\(\s*['"]127\.0\.0\.1['"]\s*,\s*0\s*,/.test(command), P + 'fourth command does not listen on loopback port 0: ' + command);
  assert.ok(command.includes('server_close()'), P + 'fourth command does not release its listener: ' + command);
  assert.ok(!/\b(sleep|kill|pkill|killall|curl|wget|nc)\b/.test(command), P + 'fourth command uses an unrelated process: ' + command);
});

Then(P + 'the Django profile still tells the developer to run the runserver development command outside its four commands', { timeout: -1 }, function () {
  const data = readJson(profile);
  const point = data.starting_points[0];
  assert.ok(!point.commands.some(command => command.includes('runserver')), P + 'a command of ' + profile + ' still runs runserver');
  point.commands = [];
  assert.ok(JSON.stringify(data).includes(runserver), P + profile + ' no longer mentions: ' + runserver);
});

Then(P + 'no other generator file differs from the committed tree', { timeout: -1 }, function () {
  const result = spawnSync('git', ['status', '--porcelain', '--', generators], { encoding: 'utf8' });
  assert.equal(result.status, 0, P + 'git status: ' + result.stderr);
  const changed = result.stdout.split('\n').filter(Boolean).map(line => line.slice(3));
  assert.deepEqual(changed.filter(file => file !== profile), [], P + 'generator files changed besides ' + profile);
});

Then(P + 'the four Django commands run in order on a disposable scaffold and each exits 0', { timeout: -1 }, function () {
  const { command, result } = runFourth();
  assert.equal(result.status, 0, P + 'fourth command on the disposable scaffold: ' + command + '\n' + result.stdout + result.stderr);
});

Then(P + 'the fourth Django command exits nonzero when the generated application raises while loading', { timeout: -1 }, function () {
  withAppended('config/wsgi.py', "\nraise RuntimeError('broken application')\n", ({ command, result }) => {
    assert.notEqual(result.status, 0, P + 'fourth command accepted a generated application that raises: ' + command + '\n' + result.stdout + result.stderr);
    assert.ok((result.stdout + result.stderr).includes('broken application'), P + 'fourth command failed for another reason: ' + result.stdout + result.stderr);
  });
});

Then(P + 'the fourth Django command exits nonzero when the generated application answers with a non-success status', { timeout: -1 }, function () {
  withAppended('config/settings.py', '\nDEBUG = False\n', ({ command, result }) => {
    assert.notEqual(result.status, 0, P + 'fourth command accepted a non-success response: ' + command + '\n' + result.stdout + result.stderr);
  });
});

Then(P + 'the fourth Django command exits nonzero when the generated application answers HTTP 200 with an empty body', { timeout: -1 }, function () {
  withAppended('config/urls.py', "\nfrom django.http import HttpResponse\nurlpatterns.append(path('', lambda request: HttpResponse('')))\n", ({ command, result }) => {
    assert.notEqual(result.status, 0, P + 'fourth command accepted an empty response: ' + command + '\n' + result.stdout + result.stderr);
  });
});

Then(P + 'the fourth Django command exits 0 when the generated application answers HTTP 200 with a body of two bytes', { timeout: -1 }, function () {
  withAppended('config/urls.py', "\nfrom django.http import HttpResponse\nurlpatterns.append(path('', lambda request: HttpResponse('ok')))\n", ({ command, result }) => {
    assert.equal(result.status, 0, P + 'fourth command rejected a short nonempty success response: ' + command + '\n' + result.stdout + result.stderr);
  });
});
