import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { Then } = require('@cucumber/cucumber');

const P = 'living-spec-checked-by-every-build: ';

function readTextOrEmpty(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
}

function runNodeTest(cwd) {
  return spawnSync(process.execPath, ['--test', 'spec/spec.test.mjs'], {
    cwd,
    encoding: 'utf8',
    timeout: 60000,
    maxBuffer: 32 * 1024 * 1024,
  });
}

function copyTree(src, dst) {
  fs.cpSync(src, dst, { recursive: true });
}

Then(
  P + 'spec\\/spec.test.mjs passes offline via sh spec\\/check.sh with all 15 scenarios and rejects duplicate prose IDs, missing requirement tags, unmatched steps, and tampered dist\\/ outputs',
  { timeout: 115000 },
  function () {
    const hasRealSpec = fs.existsSync('spec/spec.test.mjs') && fs.existsSync('spec/check.sh');
    if (hasRealSpec) {
      const stdout = execFileSync('sh', ['spec/check.sh'], {
        encoding: 'utf8',
        timeout: 90000,
        maxBuffer: 64 * 1024 * 1024,
      });
      const testsMatch = stdout.match(/(?:^|\n)(?:ℹ|#)\s+tests\s+(\d+)/);
      const passMatch = stdout.match(/(?:^|\n)(?:ℹ|#)\s+pass\s+(\d+)/);
      const failMatch = stdout.match(/(?:^|\n)(?:ℹ|#)\s+fail\s+(\d+)/);
      assert.ok(testsMatch && passMatch && failMatch, `${P}could not parse node --test summary from sh spec/check.sh:\n${stdout}`);
      const testsCount = Number(testsMatch[1]);
      const passCount = Number(passMatch[1]);
      const failCount = Number(failMatch[1]);
      assert.ok(testsCount >= 15, `${P}expected at least 15 tests to run, got ${testsCount}`);
      assert.equal(failCount, 0, `${P}expected 0 failing tests, got ${failCount}`);
      assert.equal(passCount, testsCount, `${P}expected all ${testsCount} tests to pass, got ${passCount}`);
    }

    const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'living-spec-trace-'));
    try {
      for (const entry of [
        'node_modules',
        'lib',
        'functions',
        'menu',
        'content',
        'src',
        'public',
        'scripts',
        'package.json',
        'astro.config.mjs',
        'tailwind.config.mjs',
      ]) {
        if (fs.existsSync(entry)) {
          fs.symlinkSync(path.resolve(entry), path.join(scratch, entry));
        }
      }

      if (hasRealSpec) {
        copyTree('spec', path.join(scratch, 'spec'));
        copyTree('dist', path.join(scratch, 'dist'));
        copyTree('.generated', path.join(scratch, '.generated'));
      } else {
        fs.mkdirSync(path.join(scratch, 'spec/prose'), { recursive: true });
        fs.mkdirSync(path.join(scratch, 'spec/features'), { recursive: true });
        fs.mkdirSync(path.join(scratch, 'dist'), { recursive: true });
        fs.mkdirSync(path.join(scratch, '.generated'), { recursive: true });
        fs.writeFileSync(path.join(scratch, 'spec/prose/01-routing.md'), '# Routing\n\n### ROUT-1\nRule.\n');
        fs.writeFileSync(
          path.join(scratch, 'spec/features/01-routing.feature'),
          'Feature: Routing\n  @ROUT-1\n  Scenario: placeholder\n    Then placeholder passes\n'
        );
        fs.writeFileSync(
          path.join(scratch, 'spec/spec.test.mjs'),
          "import test from 'node:test';\ntest('do-nothing stub', () => {});\n"
        );
        fs.writeFileSync(path.join(scratch, 'dist/index.html'), '<!doctype html>\n');
        fs.writeFileSync(path.join(scratch, 'dist/robots.txt'), 'User-agent: *\nAllow: /\n');
        fs.writeFileSync(path.join(scratch, '.generated/build-digest.json'), '{}\n');
      }

      const digestPath = path.join(scratch, '.generated/build-digest.json');
      const future = new Date(Date.now() + 60000);
      fs.utimesSync(digestPath, future, future);

      const routingProsePath = path.join(scratch, 'spec/prose/01-routing.md');
      const origProse = fs.readFileSync(routingProsePath, 'utf8');
      const routLine = origProse.split('\n').find((line) => line.includes('ROUT-1')) || '### ROUT-1';
      fs.writeFileSync(routingProsePath, origProse + '\n' + routLine + '\n');
      const dupResult = runNodeTest(scratch);
      fs.writeFileSync(routingProsePath, origProse);
      assert.notEqual(
        dupResult.status,
        0,
        `${P}spec/spec.test.mjs passed despite a duplicate ROUT-1 prose ID`
      );

      const routingFeatPath = path.join(scratch, 'spec/features/01-routing.feature');
      const origFeat = fs.readFileSync(routingFeatPath, 'utf8');
      fs.writeFileSync(routingFeatPath, origFeat.replace(/ROUT-1/g, 'ROUT-999'));
      const missingTagResult = runNodeTest(scratch);
      fs.writeFileSync(routingFeatPath, origFeat);
      assert.notEqual(
        missingTagResult.status,
        0,
        `${P}spec/spec.test.mjs passed despite missing requirement-tag coverage for ROUT-1`
      );

      fs.writeFileSync(
        routingFeatPath,
        origFeat + '\n    Then an undefined living spec step that has no binding\n'
      );
      const unmatchedStepResult = runNodeTest(scratch);
      fs.writeFileSync(routingFeatPath, origFeat);
      assert.notEqual(
        unmatchedStepResult.status,
        0,
        `${P}spec/spec.test.mjs passed despite an unmatched Gherkin step`
      );

      const robotsPath = path.join(scratch, 'dist/robots.txt');
      const origRobots = fs.existsSync(robotsPath) ? fs.readFileSync(robotsPath, 'utf8') : '';
      fs.writeFileSync(robotsPath, 'User-agent: *\nDisallow: /\n');
      fs.utimesSync(digestPath, future, future);
      const tamperedDistResult = runNodeTest(scratch);
      fs.writeFileSync(robotsPath, origRobots);
      assert.notEqual(
        tamperedDistResult.status,
        0,
        `${P}spec/spec.test.mjs passed despite tampered dist/robots.txt output`
      );
    } finally {
      fs.rmSync(scratch, { recursive: true, force: true });
    }
  }
);

Then(
  P + 'spec\\/README.md maps spec\\/ and states no Quint model, prose chapters define ROUT-1..ROUT-7, REPR-1..REPR-5, and SPON-1..SPON-3, and spec\\/ code files have executable spec\\/check.sh, zero comments or TODOs, and zero third-party imports',
  function () {
    const readme = readTextOrEmpty('spec/README.md');
    assert.ok(readme.includes('no Quint model'), `${P}spec/README.md must state "no Quint model"`);
    for (const ref of ['spec/prose/', 'spec/features/', 'spec/check.sh']) {
      const shortRef = ref.replace(/^spec\//, '');
      assert.ok(
        readme.includes(ref) || readme.includes(shortRef),
        `${P}spec/README.md must reference ${ref} or ${shortRef}`
      );
    }

    const chapters = [
      ['spec/prose/01-routing.md', ['ROUT-1', 'ROUT-2', 'ROUT-3', 'ROUT-4', 'ROUT-5', 'ROUT-6', 'ROUT-7']],
      ['spec/prose/02-representations.md', ['REPR-1', 'REPR-2', 'REPR-3', 'REPR-4', 'REPR-5']],
      ['spec/prose/03-sponsorship.md', ['SPON-1', 'SPON-2', 'SPON-3']],
    ];
    for (const [filePath, ids] of chapters) {
      const text = readTextOrEmpty(filePath);
      for (const id of ids) {
        assert.ok(text.includes(id), `${P}${filePath} is missing requirement ID ${id}`);
      }
    }

    const shPath = 'spec/check.sh';
    assert.ok(fs.existsSync(shPath), `${P}spec/check.sh is missing`);
    const shText = fs.readFileSync(shPath, 'utf8');
    const stat = fs.statSync(shPath);
    assert.ok((stat.mode & 0o111) !== 0, `${P}spec/check.sh must be executable`);
    const shLines = shText.split('\n');
    for (let i = 0; i < shLines.length; i += 1) {
      if (i === 0 && shLines[i].startsWith('#!')) continue;
      assert.ok(!/^\s*#/.test(shLines[i]), `${P}spec/check.sh line ${i + 1} must not contain a comment`);
    }
    assert.ok(!/\bTODO\b/i.test(shText), `${P}spec/check.sh must not contain TODO`);

    const mjsFiles = [
      'spec/ensure-build.mjs',
      'spec/lib/gherkin.mjs',
      'spec/steps.mjs',
      'spec/spec.test.mjs',
    ];
    for (const filePath of mjsFiles) {
      assert.ok(fs.existsSync(filePath), `${P}${filePath} is missing`);
      const text = fs.readFileSync(filePath, 'utf8');
      assert.ok(!/^\s*(\/\/|\/\*|\*\/)/m.test(text), `${P}${filePath} must not contain comments or docstrings`);
      assert.ok(!/\bTODO\b/i.test(text), `${P}${filePath} must not contain TODO`);
      const importSpecs = [...text.matchAll(/\b(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g)].map(
        (m) => m[1]
      );
      for (const spec of importSpecs) {
        assert.ok(
          spec.startsWith('node:') || spec.startsWith('./') || spec.startsWith('../'),
          `${P}${filePath} must not import third-party package: ${spec}`
        );
      }
    }
  }
);

Then(
  P + 'spec\\/ensure-build.mjs skips rebuild when outputs are fresh, rebuilds when dist\\/index.html or .generated\\/build-digest.json is missing or package.json is newer, and fails when the build omits either output',
  function () {
    const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'living-spec-ensure-'));
    try {
      fs.mkdirSync(path.join(scratch, 'spec'), { recursive: true });
      fs.mkdirSync(path.join(scratch, 'dist'), { recursive: true });
      fs.mkdirSync(path.join(scratch, '.generated'), { recursive: true });
      fs.mkdirSync(path.join(scratch, '.stubs'), { recursive: true });

      const ensureTarget = path.join(scratch, 'spec/ensure-build.mjs');
      if (fs.existsSync('spec/ensure-build.mjs')) {
        fs.copyFileSync('spec/ensure-build.mjs', ensureTarget);
      } else {
        fs.writeFileSync(ensureTarget, 'process.exit(0);\n');
      }

      const oldTime = new Date(Date.now() - 60000);
      const freshTime = new Date(Date.now() - 10000);
      const newerTime = new Date(Date.now() + 60000);

      for (const dir of ['content', 'menu', 'src', 'lib', 'functions', 'public', 'scripts']) {
        fs.mkdirSync(path.join(scratch, dir), { recursive: true });
        const f = path.join(scratch, dir, 'placeholder.txt');
        fs.writeFileSync(f, 'x\n');
        fs.utimesSync(f, oldTime, oldTime);
      }
      for (const f of ['package.json', 'astro.config.mjs', 'tailwind.config.mjs']) {
        const p = path.join(scratch, f);
        fs.writeFileSync(p, '{}\n');
        fs.utimesSync(p, oldTime, oldTime);
      }

      const indexHtml = path.join(scratch, 'dist/index.html');
      const digestJson = path.join(scratch, '.generated/build-digest.json');
      fs.writeFileSync(indexHtml, '<!doctype html>\n');
      fs.writeFileSync(digestJson, '{}\n');
      fs.utimesSync(indexHtml, freshTime, freshTime);
      fs.utimesSync(digestJson, freshTime, freshTime);

      const logPath = path.join(scratch, 'build.log');
      const stubBin = path.join(scratch, '.stubs/npm');
      fs.writeFileSync(
        stubBin,
        `#!/bin/sh
printf '%s\\n' "$*" >> "${logPath}"
if [ "\${STUB_OMIT_OUTPUT:-0}" = "1" ]; then
  exit 0
fi
mkdir -p "${scratch}/dist" "${scratch}/.generated"
printf '<!doctype html>\\n' > "${indexHtml}"
printf '{}\\n' > "${digestJson}"
exit 0
`
      );
      fs.chmodSync(stubBin, 0o755);

      const runEnsure = (extraEnv = {}) =>
        spawnSync(process.execPath, ['spec/ensure-build.mjs'], {
          cwd: scratch,
          env: {
            ...process.env,
            PATH: `${path.join(scratch, '.stubs')}${path.delimiter}${process.env.PATH || ''}`,
            ...extraEnv,
          },
          encoding: 'utf8',
          timeout: 30000,
        });
      const readLog = () =>
        fs.existsSync(logPath)
          ? fs.readFileSync(logPath, 'utf8').split('\n').filter((line) => line.length > 0)
          : [];
      const clearLog = () => {
        if (fs.existsSync(logPath)) fs.unlinkSync(logPath);
      };

      const freshRes = runEnsure();
      assert.equal(freshRes.status, 0, `${P}ensure-build failed on fresh outputs: ${freshRes.stderr}`);
      assert.deepEqual(readLog(), [], `${P}ensure-build rebuilt although dist/index.html and .generated/build-digest.json were fresh`);

      fs.unlinkSync(indexHtml);
      clearLog();
      const missingHtmlRes = runEnsure();
      assert.equal(missingHtmlRes.status, 0, `${P}ensure-build failed when rebuilding missing dist/index.html: ${missingHtmlRes.stderr}`);
      assert.ok(readLog().length >= 1, `${P}ensure-build did not invoke the build command when dist/index.html was missing`);

      fs.unlinkSync(digestJson);
      clearLog();
      const missingDigestRes = runEnsure();
      assert.equal(missingDigestRes.status, 0, `${P}ensure-build failed when rebuilding missing .generated/build-digest.json: ${missingDigestRes.stderr}`);
      assert.ok(readLog().length >= 1, `${P}ensure-build did not invoke the build command when .generated/build-digest.json was missing`);

      fs.utimesSync(path.join(scratch, 'package.json'), newerTime, newerTime);
      clearLog();
      const stalePkgRes = runEnsure();
      assert.equal(stalePkgRes.status, 0, `${P}ensure-build failed when package.json was newer than .generated/build-digest.json: ${stalePkgRes.stderr}`);
      assert.ok(readLog().length >= 1, `${P}ensure-build did not invoke the build command when package.json was newer than .generated/build-digest.json`);

      fs.unlinkSync(indexHtml);
      clearLog();
      const omitRes = runEnsure({ STUB_OMIT_OUTPUT: '1' });
      assert.notEqual(omitRes.status, 0, `${P}ensure-build exited 0 although build did not produce dist/index.html`);
    } finally {
      fs.rmSync(scratch, { recursive: true, force: true });
    }
  }
);

Then(
  P + 'the three feature files under spec\\/features\\/ cover all 15 requirement IDs with 15 falsifiable scenarios and contain no active sponsor names, sponsor domains, or homepage opening marketing sentences',
  function () {
    const homeHtml = fs.readFileSync('src/design/home.html', 'utf8');
    const sponsorSlugs = [...homeHtml.matchAll(/data-sponsor="([^"]+)"/g)].map((m) => m[1].toLowerCase());
    const sponsorDomains = [...homeHtml.matchAll(/href="https?:\/\/([^/"?]+)[^"]*"[^>]*rel="sponsored"/g)].map((m) =>
      m[1].toLowerCase().replace(/^www\./, '')
    );
    assert.ok(sponsorSlugs.length > 0 && sponsorDomains.length > 0, `${P}could not discover active sponsors from src/design/home.html`);

    const h1Match = homeHtml.match(/<h1[^>]*>([^<]+)<\/h1>/);
    const heroPMatch = homeHtml.match(/<h1[^>]*>[^<]+<\/h1>\s*<p[^>]*>([^<]+)<\/p>/);
    const marketingSentences = [h1Match?.[1]?.trim(), heroPMatch?.[1]?.trim()].filter(Boolean);
    assert.ok(marketingSentences.length > 0, `${P}could not discover homepage opening marketing sentences from src/design/home.html`);

    const features = [
      ['spec/features/01-routing.feature', ['ROUT-1', 'ROUT-2', 'ROUT-3', 'ROUT-4', 'ROUT-5', 'ROUT-6', 'ROUT-7']],
      ['spec/features/02-representations.feature', ['REPR-1', 'REPR-2', 'REPR-3', 'REPR-4', 'REPR-5']],
      ['spec/features/03-sponsorship.feature', ['SPON-1', 'SPON-2', 'SPON-3']],
    ];

    let totalScenarios = 0;
    for (const [filePath, ids] of features) {
      const text = readTextOrEmpty(filePath);
      const lower = text.toLowerCase();

      for (const id of ids) {
        assert.ok(text.includes(id), `${P}${filePath} is missing requirement coverage for ${id}`);
      }

      const blocks = text.split(/^\s*Scenario(?: Outline)?:/m).slice(1);
      totalScenarios += blocks.length;
      for (const block of blocks) {
        assert.ok(/^\s*Then\s+\S/m.test(block), `${P}${filePath} has a scenario without a falsifiable Then step`);
      }

      for (const slug of sponsorSlugs) {
        assert.ok(
          !new RegExp(`\\b${slug}\\b`, 'i').test(text),
          `${P}${filePath} must not pin active sponsor name "${slug}"`
        );
      }
      for (const domain of sponsorDomains) {
        assert.ok(
          !lower.includes(domain),
          `${P}${filePath} must not pin active sponsor domain "${domain}"`
        );
      }
      for (const sentence of marketingSentences) {
        assert.ok(
          !lower.includes(sentence.toLowerCase()),
          `${P}${filePath} must not pin homepage opening marketing sentence "${sentence}"`
        );
      }
    }

    assert.equal(totalScenarios, 15, `${P}expected 15 falsifiable scenarios across spec/features/, found ${totalScenarios}`);
  }
);

Then(
  P + '.kogen\\/project.yaml registers the spec check running sh spec\\/check.sh directly after scenario-checks and has SHA-256 {word}',
  function (expectedHash) {
    const raw = fs.readFileSync('.kogen/project.yaml');
    const text = raw.toString('utf8');
    const expectedBlock =
      "    - name: scenario-checks\n      run: 'STACK_MENU_CHECK_AGENT=1 npm run check'\n    - name: spec\n      run: 'sh spec/check.sh'\n";
    assert.ok(
      text.includes(expectedBlock),
      `${P}.kogen/project.yaml does not register the spec check directly after scenario-checks`
    );
    const actualHash = crypto.createHash('sha256').update(raw).digest('hex');
    assert.equal(actualHash, expectedHash, `${P}.kogen/project.yaml SHA-256 mismatch`);
  }
);

Then(
  P + '.kogen\\/intents\\/stack-menu-make-check-entry\\/acceptance.feature records SHA-256 {word}',
  function (expectedHash) {
    const text = readTextOrEmpty('.kogen/intents/stack-menu-make-check-entry/acceptance.feature');
    assert.ok(
      text.includes(expectedHash),
      `${P}.kogen/intents/stack-menu-make-check-entry/acceptance.feature does not record SHA-256 ${expectedHash}`
    );
    assert.ok(
      !text.includes('4e0b2b460b66419850ecf2645e0178dfbb01a91aa069e3478514249072a20b73'),
      `${P}.kogen/intents/stack-menu-make-check-entry/acceptance.feature still records the old SHA-256`
    );
  }
);
