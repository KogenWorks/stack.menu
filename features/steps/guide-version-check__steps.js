import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

function runProcess(cmd, args, cwd) {
  try {
    const stdout = execFileSync(cmd, args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { status: 0, stdout, stderr: '' };
  } catch (err) {
    return {
      status: typeof err.status === 'number' ? err.status : 1,
      stdout: typeof err.stdout === 'string' ? err.stdout : '',
      stderr: typeof err.stderr === 'string' ? err.stderr : String(err.message || err),
    };
  }
}

Given('guide-version-check: the repository checkout', function () {
  this.repoRoot = process.cwd();
});

When('guide-version-check: I run the manifest validation command', function () {
  this.lastResult = runProcess(
    'python3',
    ['-I', 'scripts/check-guide-versions.py', '--validate'],
    this.repoRoot,
  );
});

Then('guide-version-check: the command exits with status {int}', function (expected) {
  assert.equal(
    this.lastResult.status,
    expected,
    `Expected exit ${expected}, got ${this.lastResult.status}\nstdout: ${this.lastResult.stdout}\nstderr: ${this.lastResult.stderr}`,
  );
});

Then('guide-version-check: the manifest has exact formatting, key order, and all 20 guides', function () {
  const manifestPath = join(this.repoRoot, 'menu/guide-versions.json');
  assert.ok(existsSync(manifestPath), 'menu/guide-versions.json does not exist');
  const raw = readFileSync(manifestPath, 'utf8');
  const data = JSON.parse(raw);
  assert.equal(raw, `${JSON.stringify(data, null, 2)}\n`, 'Manifest must match json.dumps(data, indent=2) plus trailing newline');
  assert.deepEqual(Object.keys(data), ['schema_version', 'guides']);
  assert.equal(data.schema_version, '1.0');
  assert.equal(data.guides.length, 20);

  const profiles = JSON.parse(readFileSync(join(this.repoRoot, 'menu/profiles.json'), 'utf8'));
  const expectedIds = [...Object.keys(profiles), 'blood', 'one', 'laravel-rust', 'laravel-go'];
  assert.deepEqual(data.guides.map((g) => g.id), expectedIds);

  const designIds = new Set(['blood', 'one', 'laravel-rust', 'laravel-go']);
  for (const guide of data.guides) {
    assert.deepEqual(Object.keys(guide), ['id', 'source_file', 'checked_on', 'tools']);
    const expectedSource = designIds.has(guide.id)
      ? `src/design/${guide.id}.html`
      : `menu/generators/${guide.id}.json`;
    assert.equal(guide.source_file, expectedSource);
    assert.ok(guide.tools.length > 0, `Guide ${guide.id} must have tools`);
    for (const tool of guide.tools) {
      assert.deepEqual(Object.keys(tool), ['name', 'version', 'parser', 'feed']);
      assert.ok(tool.feed.startsWith('https://'), `Feed must start with https://: ${tool.feed}`);
    }
  }
});

When('guide-version-check: I run the offline fixture check for up-to-date, older, prerelease, outdated, and error cases', function () {
  const workDir = mkdtempSync(join(tmpdir(), 'gvc-fixtures-'));
  try {
    const manifestPath = join(workDir, 'm.json');
    const fixturesPath = join(workDir, 'f.json');
    const a = 'https://registry.npmjs.org/acme/latest';
    const b = 'https://pypi.org/pypi/bad/json';
    const makeGuide = (id, parser, feed) => ({
      id,
      source_file: 'x',
      checked_on: '2026-01-15',
      tools: [{ name: id, version: '1.2.0', parser, feed }],
    });
    const A = makeGuide('acme', 'npm', a);
    const B = makeGuide('bad', 'pypi', b);

    const execCase = (guides, version, extraFixtures = {}) => {
      writeFileSync(manifestPath, JSON.stringify({ schema_version: '1.0', guides }));
      writeFileSync(fixturesPath, JSON.stringify({ [a]: JSON.stringify({ version }), ...extraFixtures }));
      return runProcess(
        'python3',
        ['-I', 'scripts/check-guide-versions.py', '--manifest', manifestPath, '--fixtures', fixturesPath, '--json'],
        this.repoRoot,
      );
    };

    this.fixtureCases = {
      same: execCase([A], '1.2.0'),
      older: execCase([A], '1.1.0'),
      prerelease: execCase([A], '1.3.0-rc.1'),
      outdated: execCase([A], '1.3.0'),
      outdatedAndError: execCase([A, B], '1.3.0', { [b]: 'bad' }),
      missingFixture: execCase([A, B], '1.2.0'),
    };
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
});

Then('guide-version-check: all fixture check assertions succeed', function () {
  for (const key of ['same', 'older', 'prerelease']) {
    const res = this.fixtureCases[key];
    assert.equal(res.status, 0, `${key}: expected exit 0, got ${res.status}\nstderr: ${res.stderr}`);
    const payload = JSON.parse(res.stdout);
    assert.ok(typeof payload.checked_at === 'string' && payload.checked_at.endsWith('Z'), `${key}: checked_at must end with Z`);
    assert.deepEqual(payload.outdated, [], `${key}: expected empty outdated`);
    assert.deepEqual(payload.errors, [], `${key}: expected empty errors`);
  }

  const outRes = this.fixtureCases.outdated;
  assert.equal(outRes.status, 2, `outdated: expected exit 2, got ${outRes.status}\nstderr: ${outRes.stderr}`);
  const outPayload = JSON.parse(outRes.stdout);
  assert.ok(outPayload.checked_at.endsWith('Z'));
  assert.equal(outPayload.outdated.length, 1);
  assert.equal(outPayload.outdated[0].guide_id, 'acme');
  assert.equal(outPayload.outdated[0].source_file, 'x');
  assert.equal(outPayload.outdated[0].checked_on, '2026-01-15');
  assert.deepEqual(outPayload.outdated[0].changes, [
    { name: 'acme', current: '1.2.0', latest: '1.3.0', feed: 'https://registry.npmjs.org/acme/latest' },
  ]);
  assert.deepEqual(outPayload.errors, []);

  const errRes = this.fixtureCases.outdatedAndError;
  assert.equal(errRes.status, 1, `outdatedAndError: expected exit 1, got ${errRes.status}\nstderr: ${errRes.stderr}`);
  const errPayload = JSON.parse(errRes.stdout);
  assert.equal(errPayload.outdated.length, 1);
  assert.equal(errPayload.errors.length, 1);
  assert.equal(errPayload.errors[0].guide_id, 'bad');
  assert.equal(errPayload.errors[0].tool, 'bad');
  assert.equal(errPayload.errors[0].feed, 'https://pypi.org/pypi/bad/json');
  assert.ok(typeof errPayload.errors[0].error === 'string' && errPayload.errors[0].error.length > 0);

  const missRes = this.fixtureCases.missingFixture;
  assert.equal(missRes.status, 1, `missingFixture: expected exit 1, got ${missRes.status}\nstderr: ${missRes.stderr}`);
  const missPayload = JSON.parse(missRes.stdout);
  assert.equal(missPayload.errors.length, 1);
});

When('guide-version-check: I check a manifest covering all 12 parsers with made-up offline fixtures', function () {
  const workDir = mkdtempSync(join(tmpdir(), 'gvc-parsers-'));
  try {
    const tools = [
      ['acme-npm', '1.0.0', 'npm', 'https://registry.npmjs.org/acme-npm/latest'],
      ['acme-pypi', '1.0.0', 'pypi', 'https://pypi.org/pypi/acme-pypi/json'],
      ['acme-hex', '1.0.0', 'hex', 'https://hex.pm/api/packages/acme-hex'],
      ['acme-pack', '1.0.0', 'packagist', 'https://repo.packagist.org/p2/acme/pack.json'],
      ['acme-goproxy', 'v1.0.0', 'goproxy', 'https://proxy.golang.org/example.com/acme/@latest'],
      ['acme-gh', '1.0.0', 'github', 'https://github.com/acme/kit/tags.atom'],
      ['acme-gem', '1.0.0', 'rubygems', 'https://rubygems.org/api/v1/versions/acme-gem/latest.json'],
      ['acme-go', '1.20.0', 'go', 'https://go.dev/dl/?mode=json'],
      ['acme-php', '8.3.0', 'php', 'https://www.php.net/releases/?json'],
      ['acme-rust', '1.80.0', 'rust', 'https://static.rust-lang.org/dist/channel-rust-stable.toml'],
      ['acme-gradle', '8.5.0', 'gradle', 'https://services.gradle.org/versions/current'],
      ['acme-maven', '2.0.0', 'maven', 'https://repo1.maven.org/maven2/com/acme/kit/maven-metadata.xml'],
    ];
    const manifest = {
      schema_version: '1.0',
      guides: [
        {
          id: 'acme-all',
          source_file: 'x',
          checked_on: '2026-01-15',
          tools: tools.map(([name, version, parser, feed]) => ({ name, version, parser, feed })),
        },
      ],
    };
    const fixtures = {
      [tools[0][3]]: JSON.stringify({ version: '1.1.0' }),
      [tools[1][3]]: JSON.stringify({ info: { version: '1.2.0' } }),
      [tools[2][3]]: JSON.stringify({ latest_stable_version: '1.3.0' }),
      [tools[3][3]]: JSON.stringify({ packages: { 'acme/pack': [{ version: '1.4.0-rc1' }, { version: '1.3.5' }] } }),
      [tools[4][3]]: JSON.stringify({ Version: 'v1.4.0' }),
      [tools[5][3]]: "<feed xmlns='http://www.w3.org/2005/Atom'><entry><id>tag:github.com,2008:Repository/1/v1.5.0-beta.1</id></entry><entry><id>tag:github.com,2008:Repository/1/v1.5.0</id></entry></feed>",
      [tools[6][3]]: JSON.stringify({ version: '1.6.0' }),
      [tools[7][3]]: JSON.stringify([{ version: 'go1.22.0rc1', stable: false }, { version: 'go1.21.2', stable: true }]),
      [tools[8][3]]: JSON.stringify({ 7: { version: '7.4.33' }, 8: { version: '8.4.1' } }),
      [tools[9][3]]: '[pkg.rust]\nversion = "1.81.0 (abc 2026-01-01)"\n',
      [tools[10][3]]: JSON.stringify({ version: '8.6.0' }),
      [tools[11][3]]: '<metadata><versioning><versions><version>2.1.0-alpha1</version><version>2.0.5</version></versions></versioning></metadata>',
    };
    const mpath = join(workDir, 'm.json');
    const fpath = join(workDir, 'f.json');
    writeFileSync(mpath, JSON.stringify(manifest));
    writeFileSync(fpath, JSON.stringify(fixtures));
    this.parsersResult = runProcess(
      'python3',
      ['-I', 'scripts/check-guide-versions.py', '--manifest', mpath, '--fixtures', fpath, '--json'],
      this.repoRoot,
    );
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
});

Then('guide-version-check: all 12 parsers report their expected latest stable versions', function () {
  assert.equal(
    this.parsersResult.status,
    2,
    `Expected exit 2, got ${this.parsersResult.status}\nstderr: ${this.parsersResult.stderr}`,
  );
  const payload = JSON.parse(this.parsersResult.stdout);
  assert.deepEqual(payload.errors, []);
  assert.equal(payload.outdated.length, 1);
  const got = Object.fromEntries(payload.outdated[0].changes.map((c) => [c.name, c.latest]));
  assert.deepEqual(got, {
    'acme-npm': '1.1.0',
    'acme-pypi': '1.2.0',
    'acme-hex': '1.3.0',
    'acme-pack': '1.3.5',
    'acme-goproxy': 'v1.4.0',
    'acme-gh': 'v1.5.0',
    'acme-gem': '1.6.0',
    'acme-go': 'go1.21.2',
    'acme-php': '8.4.1',
    'acme-rust': '1.81.0',
    'acme-gradle': '8.6.0',
    'acme-maven': '2.0.5',
  });
});

When('guide-version-check: I validate temporary manifests with missing version text, unknown parser, non-https feed, or duplicate id', function () {
  const manifestPath = join(this.repoRoot, 'menu/guide-versions.json');
  if (!existsSync(manifestPath)) {
    this.invalidResults = [{ caseName: 'missing-manifest', status: 0, stderr: 'menu/guide-versions.json missing' }];
    return;
  }
  const base = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const workDir = mkdtempSync(join(tmpdir(), 'gvc-invalid-'));
  try {
    const mutations = [
      ['missing-version', (m) => { m.guides[0].tools[0].version = '99.99.99'; }],
      ['unknown-parser', (m) => { m.guides[0].tools[0].parser = 'bogus'; }],
      ['non-https-feed', (m) => { m.guides[0].tools[0].feed = 'http://registry.npmjs.org/create-astro/latest'; }],
      ['duplicate-id', (m) => { m.guides.push(structuredClone(m.guides[0])); }],
    ];
    this.invalidResults = mutations.map(([caseName, mutate]) => {
      const copy = structuredClone(base);
      mutate(copy);
      const p = join(workDir, `${caseName}.json`);
      writeFileSync(p, `${JSON.stringify(copy, null, 2)}\n`);
      const res = runProcess(
        'python3',
        ['-I', 'scripts/check-guide-versions.py', '--validate', '--manifest', p, '--root', this.repoRoot],
        this.repoRoot,
      );
      return { caseName, ...res };
    });
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
});

Then('guide-version-check: validation exits with status 1 for each invalid manifest', function () {
  assert.ok(this.invalidResults.length >= 4, 'Expected at least 4 invalid manifest test cases');
  for (const item of this.invalidResults) {
    assert.equal(
      item.status,
      1,
      `Expected exit 1 for ${item.caseName}, got ${item.status}\nstdout: ${item.stdout}\nstderr: ${item.stderr}`,
    );
  }
});

When('guide-version-check: I run the guide versions scenario test', function () {
  const testFile = join(this.repoRoot, 'tests/scenarios/21-guide-versions.test.js');
  if (!existsSync(testFile)) {
    this.scenarioTestResult = { status: 1, stdout: '', stderr: 'tests/scenarios/21-guide-versions.test.js does not exist' };
    return;
  }
  this.scenarioTestResult = runProcess(
    'node',
    ['--test', '--test-reporter=spec', 'tests/scenarios/21-guide-versions.test.js'],
    this.repoRoot,
  );
});

Then('guide-version-check: the scenario test exits with status 0 and executes at least one test', function () {
  assert.equal(
    this.scenarioTestResult.status,
    0,
    `Expected exit 0, got ${this.scenarioTestResult.status}\nstdout: ${this.scenarioTestResult.stdout}\nstderr: ${this.scenarioTestResult.stderr}`,
  );
  const match = this.scenarioTestResult.stdout.match(/ℹ tests (\d+)/);
  assert.ok(match, `Could not find executed test count in output:\n${this.scenarioTestResult.stdout}`);
  assert.ok(Number(match[1]) > 0, `Expected at least 1 executed test, got ${match[1]}`);
  assert.match(this.scenarioTestResult.stdout, /ℹ fail 0/);
});
