import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const { Then } = createRequire(import.meta.url)('@cucumber/cucumber');
const P = 'finish-vite-generation-after-http-success: ';
const generators = 'menu/generators';
const profile = generators + '/typescript-react-vite-browser.json';
const firstThree = [
  'npm create vite@latest {{app}} -- --template react-ts --no-interactive --no-immediate',
  '(cd {{app}} && npm install && npm install --save-dev typescript@latest && npm run build)',
  '(cd {{app}} && npm run lint)',
];
const profileWithoutRunCommand = '3e46910f4ea70d8c4dbe450da12bf5b6c0106726efa70461836634d84e37e40b';
const otherGeneratorFiles = '76a602494d82690cc5201a4001ed5277350365dbdd120854b52e58379af57f5f';
const finishDeadline = 15000;
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const indexHtml = id => '<!doctype html>\n<html><body><div id="' + id + '"></div><script type="module" src="/src/main.tsx"></script></body></html>\n';
const listenObserver = [
  "const net = require('node:net'), fs = require('node:fs');",
  'const listen = net.Server.prototype.listen;',
  'net.Server.prototype.listen = function (...args) {',
  "  fs.appendFileSync(process.env.LISTEN_LOG, JSON.stringify(args.filter(arg => typeof arg !== 'function')) + '\\n');",
  '  return listen.apply(this, args);',
  '};',
  '',
].join('\n');
const middlewareConfig = body => 'export default { plugins: [{ name: "fixture", configureServer(server) { server.middlewares.use((req, res, next) => { if (req.url !== "/") return next(); ' + body + ' }); } }] };\n';
let parent = null;
let count = 0;

function fourth() {
  const commands = readJson(profile).starting_points[0].commands;
  assert.equal(commands.length, 4, P + 'command count of ' + profile);
  return commands[3];
}

function fixture(files) {
  if (!parent) {
    parent = fs.mkdtempSync(path.join(os.tmpdir(), 'vite-fixture-'));
    process.on('exit', () => fs.rmSync(parent, { recursive: true, force: true }));
    fs.writeFileSync(path.join(parent, 'observer.cjs'), listenObserver);
  }
  const app = path.join(parent, 'app' + count++);
  fs.mkdirSync(app);
  fs.writeFileSync(path.join(app, 'package.json'), '{"name":"fixture","private":true,"type":"module"}\n');
  fs.symlinkSync(path.resolve('node_modules'), path.join(app, 'node_modules'));
  for (const [name, content] of Object.entries({ 'index.html': indexHtml('root'), ...files }))
    fs.writeFileSync(path.join(app, name), content);
  return app;
}

function runFourth(app) {
  const command = fourth();
  const log = app + '.listen.log';
  fs.writeFileSync(log, '');
  const env = {
    ...process.env,
    PATH: path.dirname(process.execPath) + path.delimiter + process.env.PATH,
    NODE_OPTIONS: '--require=' + path.join(parent, 'observer.cjs'),
    LISTEN_LOG: log,
  };
  const result = spawnSync('sh', ['-c', command.replaceAll('{{app}}', app)], { encoding: 'utf8', env, timeout: finishDeadline, killSignal: 'SIGKILL' });
  assert.ok(!result.error, P + 'the fourth command did not finish within ' + finishDeadline + ' ms (' + result.error + '): ' + command + '\n' + result.stdout + result.stderr);
  const listens = fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line));
  return { command, result, listens, output: result.stdout + result.stderr };
}

function failsFor(files, check) {
  const baseline = runFourth(fixture({}));
  assert.equal(baseline.result.status, 0, P + 'unmodified fixture: ' + baseline.command + '\n' + baseline.output);
  const { command, result, output } = runFourth(fixture(files));
  assert.notEqual(result.status, 0, P + 'the fourth command accepted ' + check + ': ' + command + '\n' + output);
  return output;
}

Then(P + 'the first three Vite commands and the rest of the Vite profile are unchanged', { timeout: -1 }, function () {
  const data = readJson(profile);
  const point = data.starting_points[0];
  assert.deepEqual(point.commands.slice(0, 3), firstThree, P + 'first three commands of ' + profile);
  assert.equal(point.commands.length, 4, P + 'command count of ' + profile);
  assert.equal(data.reviewed_on, '2026-12-20', P + 'reviewed_on of ' + profile);
  assert.ok(typeof data.evidence_status === 'string' && data.evidence_status.includes('executed 2026-12-20'), P + 'evidence_status of ' + profile);
  assert.ok(Array.isArray(data.preserve) && data.preserve.length === 2, P + 'preserve count of ' + profile);
  assert.ok(typeof data.preserve[0] === 'string' && data.preserve[0].includes('oxlint configuration') && !data.preserve[0].includes('ESLint configuration'), P + 'preserve[0] of ' + profile);
  delete data.reviewed_on;
  delete data.evidence_status;
  data.preserve = data.preserve.slice(1);
  point.commands = point.commands.slice(0, 3);
  const digest = crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
  assert.equal(digest, profileWithoutRunCommand, P + 'profile apart from the fourth command, reviewed_on, evidence_status and preserve[0] changed');
});

Then(P + 'every other generator file is unchanged', { timeout: -1 }, function () {
  const hash = crypto.createHash('sha256');
  for (const name of fs.readdirSync(generators).filter(name => path.join(generators, name) !== profile).sort())
    hash.update(name + '\0').update(fs.readFileSync(path.join(generators, name))).update('\0');
  assert.equal(hash.digest('hex'), otherGeneratorFiles, P + 'a file of ' + generators + ' other than ' + profile + ' changed');
});

Then(P + 'the fourth Vite command starts no development script, installs nothing and uses no sleep or fixed deadline', { timeout: -1 }, function () {
  const command = fourth();
  assert.ok(command.includes('vite'), P + 'fourth command does not use the installed vite package: ' + command);
  assert.ok(!/\bnpm (run|install|exec)\b|\bnpx\b|\bpnpm\b|\byarn\b/.test(command), P + 'fourth command runs a package script or installs: ' + command);
  assert.ok(!/\b(sleep|kill|pkill|killall|curl|wget|nc|timeout)\b|setTimeout|setInterval|AbortSignal/.test(command), P + 'fourth command uses a sleep, fixed deadline or unrelated process: ' + command);
});

Then(P + 'the fourth Vite command exits 0 on a local fixture after serving from a loopback listener on an ephemeral port', { timeout: -1 }, function () {
  const { command, result, listens, output } = runFourth(fixture({}));
  assert.equal(result.status, 0, P + 'fourth command on the local fixture: ' + command + '\n' + output);
  assert.ok(listens.length >= 1, P + 'the fourth command never listened: ' + command + '\n' + output);
  assert.equal(listens[0][0], 0, P + 'the fourth command did not ask the operating system for an ephemeral port: ' + JSON.stringify(listens[0]));
  const served = listens[listens.length - 1];
  assert.deepEqual(served.filter(arg => typeof arg === 'string'), ['127.0.0.1'], P + 'the listener that served the request is not loopback only: ' + JSON.stringify(served));
});

Then(P + 'the fourth Vite command exits nonzero when the page has no React mount element', { timeout: -1 }, function () {
  failsFor({ 'index.html': indexHtml('app') }, 'a page without the React mount element');
});

Then(P + 'the fourth Vite command exits nonzero when the root answers with a redirect', { timeout: -1 }, function () {
  failsFor({ 'vite.config.js': middlewareConfig('res.statusCode = 302; res.setHeader("Location", "/elsewhere"); res.end(""); ') }, 'a redirect from the root');
});

Then(P + 'the fourth Vite command exits nonzero when the root answers with a non-200 status that carries the React mount element', { timeout: -1 }, function () {
  failsFor({ 'vite.config.js': middlewareConfig('res.statusCode = 404; res.setHeader("Content-Type", "text/html"); res.end("<div id=\\"root\\"></div>"); ') }, 'a 404 response carrying the mount element');
});

Then(P + 'the fourth Vite command exits nonzero and reports the error when the Vite configuration fails to load', { timeout: -1 }, function () {
  const output = failsFor({ 'vite.config.js': 'throw new Error("broken fixture configuration");\n' }, 'a failing Vite configuration');
  assert.ok(output.includes('broken fixture configuration'), P + 'the failure did not propagate the error: ' + output);
});
