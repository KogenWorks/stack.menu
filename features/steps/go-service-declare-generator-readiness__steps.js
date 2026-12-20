import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const { Then } = createRequire(import.meta.url)('@cucumber/cucumber');
const P = 'go-service-declare-generator-readiness: ';
const generators = 'menu/generators';
const profile = generators + '/go-service.json';
const driver = 'features/steps/go-service-declare-generator-readiness__driver/check.cjs';
const declared = { url: 'http://127.0.0.1:8080/', body: 'ok' };
const commands = [
    "mkdir {{app}} && (cd {{app}} && go mod init example.com/project && printf 'package main\\n\\nimport (\\n\\t\"log\"\\n\\t\"net/http\"\\n)\\n\\nfunc main() {\\n\\thttp.HandleFunc(\"/\", func(w http.ResponseWriter, r *http.Request) { w.Write([]byte(\"ok\")) })\\n\\tlog.Fatal(http.ListenAndServe(\"127.0.0.1:8080\", nil))\\n}\\n' > main.go)",
    "(cd {{app}} && go build ./...)",
    "(cd {{app}} && go test ./...)",
    "(cd {{app}} && go run .)",
];
const profileWithoutDeclaration = '4eeca8c4f872c286f92f9a0f2892c6e22c04b6616fdb87cdd8f69f9cd58ffd95';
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

Then(P + 'the Go service first starting point declares run_ready with exactly the loopback URL and body ok', { timeout: -1 }, function () {
  const point = readJson(profile).starting_points[0];
  assert.deepEqual(point.run_ready, declared, P + 'starting_points[0].run_ready in ' + profile);
});

Then(P + 'the declared run_ready matches the address and response of the generated Go service', { timeout: -1 }, function () {
  const result = spawnSync(process.execPath, [driver, profile], { encoding: 'utf8' });
  assert.equal(result.status, 0, P + 'run_ready against the generated service: ' + result.stdout + result.stderr);
});

Then(P + 'the four Go service commands and the rest of the Go service profile are unchanged', { timeout: -1 }, function () {
  const data = readJson(profile);
  assert.deepEqual(data.starting_points[0].commands, commands, P + 'Go service commands');
  assert.equal(data.reviewed_on, '2026-12-20', P + 'reviewed_on of ' + profile);
  assert.ok(typeof data.evidence_status === 'string' && !data.evidence_status.includes('commands not executed'), P + 'evidence_status of ' + profile);
  delete data.starting_points[0].run_ready;
  delete data.reviewed_on;
  delete data.evidence_status;
  const digest = crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
  assert.equal(digest, profileWithoutDeclaration, P + 'Go service profile apart from run_ready, reviewed_on and evidence_status changed');
});

Then(P + 'run_ready is declared only on the first Go service starting point and the Go CLI profile has none', { timeout: -1 }, function () {
  const found = [];
  for (const file of fs.readdirSync(generators).filter(name => name.endsWith('.json')).sort())
    found.push(...declarations(readJson(path.join(generators, file)), file));
  assert.deepEqual(found, ['go-service.json.starting_points[0].run_ready'], P + 'run_ready declarations in ' + generators);
  assert.equal(declarations(readJson(generators + '/go-cli.json'), 'go-cli.json').length, 0, P + 'go-cli.json declares run_ready');
});

Then(P + 'the generator README describes run_ready as optional readiness evidence without implying published Kogen support', { timeout: -1 }, function () {
  const text = fs.readFileSync(generators + '/README.md', 'utf8');
  for (const phrase of ['run_ready', 'optional', 'supporting generator', 'HTTP 200', 'exact response body', 'published Kogen version'])
    assert.ok(text.toLowerCase().includes(phrase.toLowerCase()), P + generators + '/README.md does not mention ' + phrase);
});

Then(P + 'the site build delivers the Go service generator JSON with run_ready intact', { timeout: -1 }, function () {
  if (!built) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'go-service-ready-build-'));
    fs.cpSync('.', dir, { recursive: true, filter: src => !skip.test(path.relative('.', src).split(path.sep).join('/')) });
    fs.symlinkSync(path.resolve('node_modules'), path.join(dir, 'node_modules'));
    const script = readJson(path.join(dir, 'package.json')).scripts.build;
    const bin = path.join(dir, 'node_modules', '.bin');
    const result = spawnSync('sh', ['-c', script], { cwd: dir, encoding: 'utf8', env: { ...process.env, PATH: bin + path.delimiter + process.env.PATH, NO_COLOR: '1' } });
    assert.equal(result.status, 0, P + 'npm build script: ' + String(result.stdout).slice(-1500) + String(result.stderr).slice(-1500));
    built = dir;
  }
  const delivered = fs.readFileSync(path.join(built, 'dist/generators/go-service.json'), 'utf8');
  assert.equal(delivered, fs.readFileSync(profile, 'utf8'), P + 'dist/generators/go-service.json differs from ' + profile);
  assert.deepEqual(JSON.parse(delivered).starting_points[0].run_ready, declared, P + 'dist/generators/go-service.json run_ready');
  const index = readJson(path.join(built, 'dist/generators.json'));
  assert.deepEqual(index.profiles['go-service'].starting_points[0].run_ready, declared, P + 'dist/generators.json go-service run_ready');
});
