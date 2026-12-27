import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const LISTED_MANIFEST_UPDATES = [
  ['astro-content', 'Astro', '7.5.2'],
  ['elixir-phoenix-liveview', 'Elixir', '1.20.4'],
  ['typescript-react-vite-browser', 'create-vite', '9.4.1'],
  ['rails-hotwire-postgresql', 'Ruby', '4.0.10'],
  ['laravel-livewire-postgresql', 'Laravel', '13.48.0'],
  ['rust-service', 'Rust', '1.100.1'],
  ['python-fastapi', 'fastapi', '0.168.3'],
  ['rust-cli', 'Rust', '1.100.1'],
  ['expo-react-native', 'Expo', '58.1.4'],
  ['blood', 'Blood', 'v0.0.23'],
  ['one', 'One', '3.26.3'],
  ['laravel-rust', 'Laravel for Rust', 'v0.6.0'],
  ['laravel-go', 'Laravel for Go', 'v0.6.0'],
];

const UNLISTED_BASELINE = {
  'typescript-next-node': { checked_on: '2026-12-20', tools: { 'create-next-app': '16.5.3' } },
  'python-django': { checked_on: '2026-12-20', tools: { Django: '6.1.4', djangorestframework: '3.18.3', uv: '0.14.0' } },
  'go-service': { checked_on: '2026-12-20', tools: { Go: '1.27.5' } },
  'go-cli': { checked_on: '2026-12-20', tools: { Go: '1.27.5', 'cobra-cli': 'v1.3.0', cobra: 'v1.10.2' } },
  'python-scripts-workers': { checked_on: '2026-12-20', tools: { uv: '0.14.0', httpx: '0.29.0' } },
  'swift-swiftui-ios': { checked_on: '2026-12-20', tools: { XcodeGen: '2.49.1' } },
  'kotlin-compose-android': {
    checked_on: '2026-12-20',
    tools: { AGP: '9.5.3', Kotlin: '2.5.0', 'Compose BOM': '2026.12.00', Gradle: '9.9.4' },
  },
};

const STANDALONE_GUIDES = [
  {
    id: 'blood',
    toolName: 'Blood',
    html: 'src/design/blood.html',
    warnings: ['Pre-alpha status: do not use in production', 'Blood is pre-alpha software. Do not use it in production.'],
  },
  {
    id: 'one',
    toolName: 'One',
    html: 'src/design/one.html',
    warnings: ['One is in alpha.'],
  },
  {
    id: 'laravel-rust',
    toolName: 'Laravel for Rust',
    html: 'src/design/laravel-rust.html',
    warnings: ['Laravel for Rust is currently in beta. Releases before 1.0 may include breaking changes to APIs and configuration.'],
  },
  {
    id: 'laravel-go',
    toolName: 'Laravel for Go',
    html: 'src/design/laravel-go.html',
    warnings: ['Laravel for Go is currently in beta. Releases before 1.0 may include breaking changes to APIs and configuration.'],
  },
];

Given('weekly-guide-refresh-2026-12-27: the repository contains the menu guide-versions manifest', function () {
  const root = process.cwd();
  assert.ok(fs.existsSync(path.join(root, 'menu/guide-versions.json')), 'menu/guide-versions.json must exist');
});

When('weekly-guide-refresh-2026-12-27: I inspect the menu guide-versions manifest', function () {
  const root = process.cwd();
  this.manifest = JSON.parse(fs.readFileSync(path.join(root, 'menu/guide-versions.json'), 'utf8'));
});

Then('weekly-guide-refresh-2026-12-27: all 13 listed guides have checked_on on or after {string} and updated tool versions', function (minDate) {
  const root = process.cwd();
  const script =
    'import json,sys; d=json.load(open("menu/guide-versions.json")); g=dict((x["id"],x) for x in d["guides"]); req=json.loads(sys.argv[1]); assert all(g[i]["checked_on"]>=sys.argv[2] and next(t["version"] for t in g[i]["tools"] if t["name"]==n)!=v for i,n,v in req)';
  try {
    execFileSync('python3', ['-I', '-c', script, JSON.stringify(LISTED_MANIFEST_UPDATES), minDate], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (err) {
    const byId = new Map(this.manifest.guides.map((g) => [g.id, g]));
    const stale = [];
    for (const [id, toolName, oldVer] of LISTED_MANIFEST_UPDATES) {
      const g = byId.get(id);
      if (!g) {
        stale.push(`${id}: missing`);
        continue;
      }
      const tool = g.tools.find((t) => t.name === toolName);
      if (!tool || g.checked_on < minDate || tool.version === oldVer) {
        stale.push(`${id}/${toolName}: checked_on=${g.checked_on}, version=${tool ? tool.version : 'missing'} (old=${oldVer})`);
      }
    }
    assert.fail(`Listed guides not refreshed to >= ${minDate}:\n${stale.join('\n')}\n${err.stderr || ''}`);
  }
});

Then('weekly-guide-refresh-2026-12-27: all 7 unlisted guides in menu guide-versions remain at their baseline dates and versions', function () {
  const byId = new Map(this.manifest.guides.map((g) => [g.id, g]));
  for (const [id, expected] of Object.entries(UNLISTED_BASELINE)) {
    const guide = byId.get(id);
    assert.ok(guide, `unlisted guide ${id} missing from menu/guide-versions.json`);
    assert.equal(guide.checked_on, expected.checked_on, `unlisted guide ${id} checked_on changed to ${guide.checked_on}`);
    for (const [toolName, expectedVer] of Object.entries(expected.tools)) {
      const tool = guide.tools.find((t) => t.name === toolName);
      assert.ok(tool, `unlisted guide ${id} missing tool ${toolName}`);
      assert.equal(tool.version, expectedVer, `unlisted guide ${id}/${toolName} version changed to ${tool.version}`);
    }
  }
});

Given('weekly-guide-refresh-2026-12-27: the standalone HTML guides exist in the repository', function () {
  const root = process.cwd();
  for (const item of STANDALONE_GUIDES) {
    assert.ok(fs.existsSync(path.join(root, item.html)), `${item.html} must exist`);
  }
});

When('weekly-guide-refresh-2026-12-27: I inspect the standalone HTML guides for blood, one, laravel-rust, and laravel-go', function () {
  const root = process.cwd();
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'menu/guide-versions.json'), 'utf8'));
  const byId = new Map(manifest.guides.map((g) => [g.id, g]));
  this.standalone = STANDALONE_GUIDES.map((item) => {
    const entry = byId.get(item.id);
    const tool = entry ? entry.tools.find((t) => t.name === item.toolName) : null;
    return {
      ...item,
      manifestVersion: tool ? tool.version : null,
      htmlContent: fs.readFileSync(path.join(root, item.html), 'utf8'),
    };
  });
});

Then('weekly-guide-refresh-2026-12-27: each standalone HTML guide states a source review date on or after {string}', function (minDate) {
  for (const item of this.standalone) {
    const match = /Source review date:\s*<strong>(\d{4}-\d{2}-\d{2})<\/strong>/.exec(item.htmlContent);
    assert.ok(match, `${item.html} missing Source review date`);
    assert.ok(match[1] >= minDate, `${item.html} Source review date ${match[1]} is before ${minDate}`);
  }
});

Then('weekly-guide-refresh-2026-12-27: each standalone HTML guide contains its updated manifest version', function () {
  for (const item of this.standalone) {
    assert.ok(item.manifestVersion, `${item.id} missing tool ${item.toolName} in menu/guide-versions.json`);
    assert.ok(
      item.htmlContent.includes(item.manifestVersion),
      `${item.html} does not contain manifest version ${item.manifestVersion}`
    );
  }
});

Then('weekly-guide-refresh-2026-12-27: each standalone HTML guide preserves its maker status warning', function () {
  for (const item of this.standalone) {
    for (const warning of item.warnings) {
      assert.ok(item.htmlContent.includes(warning), `${item.html} missing maker status warning: ${warning}`);
    }
  }
});
